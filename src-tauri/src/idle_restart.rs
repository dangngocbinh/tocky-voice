//! Restarts the app in the tray after it has sat unused for a while (Linux only).
//!
//! The first web view a WebKitGTK app builds loads the graphics stack into the app's
//! own process — LLVM, the GPU driver, WebKit itself, well over a hundred megabytes —
//! and none of it is unloaded when the window is destroyed again, nor does the
//! WebKit network process go away. The system monitor counts all of it against the
//! app, so a tray app that was used once at nine in the morning looks four times its
//! size for the rest of the day. Swapping in a fresh process is the only way to give
//! that memory back; done while nothing is open or running, nobody sees it happen.

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

/// How long the app has to be completely quiet before it is swapped out.
/// `TOCKY_IDLE_RESTART_SECS` overrides it, so the swap can be checked without a wait.
fn quiet_for() -> Duration {
    std::env::var("TOCKY_IDLE_RESTART_SECS")
        .ok()
        .and_then(|v| v.parse().ok())
        .map(Duration::from_secs)
        .unwrap_or(Duration::from_secs(10 * 60))
}
const TICK: Duration = Duration::from_secs(15);

/// Passed to the replacement process so it waits for this one to be gone: until then
/// this process still holds the single-instance lock, and the new one would hand its
/// launch over to us and quit.
const RESPAWN_ARG: &str = "--respawned-after=";

/// Set once any web view was built; a process that never built one is already as
/// small as a restart would make it.
static WINDOW_BUILT: AtomicBool = AtomicBool::new(false);

pub fn note_window_built() {
    WINDOW_BUILT.store(true, Ordering::Relaxed);
}

/// Starts the watch. A no-op outside Linux: WebView2 and WKWebView give their memory
/// back when the web view is destroyed.
pub fn start(app: &AppHandle) {
    if !cfg!(target_os = "linux") {
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut quiet_since = Instant::now();
        loop {
            tokio::time::sleep(TICK).await;
            if busy(&app) {
                quiet_since = Instant::now();
                continue;
            }
            if WINDOW_BUILT.load(Ordering::Relaxed) && quiet_since.elapsed() >= quiet_for() {
                if respawn(&app) {
                    return;
                }
                // Could not start the replacement: keep running, try again later.
                quiet_since = Instant::now();
            }
        }
    });
}

/// Anything the user could notice being cut off: an open or still-cached window, a
/// take in any phase, speech being read aloud. Before setup is finished the settings
/// window opens at launch, so a restart would pop it up again; that case waits too.
fn busy(app: &AppHandle) -> bool {
    !app.webview_windows().is_empty()
        || app.state::<crate::session::Recorder>().is_recording()
        || crate::state::last_phase() != crate::state::Phase::Idle
        || crate::read::is_reading(app)
        || app.state::<crate::tts::player::Player>().is_playing()
        || !crate::state::settings_snapshot(app).onboarding_completed
}

fn respawn(app: &AppHandle) -> bool {
    let Some(exe) = own_executable() else {
        log::warn!("idle restart skipped: own executable not found");
        return false;
    };
    match std::process::Command::new(&exe)
        .arg(format!("{RESPAWN_ARG}{}", std::process::id()))
        .spawn()
    {
        Ok(_) => {
            log::info!("idle for {} s: restarting to release memory", quiet_for().as_secs());
            app.exit(0);
            true
        }
        Err(e) => {
            log::warn!("idle restart failed to spawn {}: {e}", exe.display());
            false
        }
    }
}

/// The binary on disk. After a package upgrade the running file is replaced, and the
/// kernel reports the old path with " (deleted)" appended — the new file at the same
/// path is exactly what should start.
fn own_executable() -> Option<std::path::PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let text = exe.to_string_lossy();
    let path = std::path::PathBuf::from(text.strip_suffix(" (deleted)").unwrap_or(&text));
    path.exists().then_some(path)
}

/// Called first thing at startup: if this process replaces an idle one, waits (at most
/// a few seconds) for it to exit so the single-instance lock is free.
pub fn wait_for_predecessor() {
    let Some(pid) = std::env::args().find_map(|a| a.strip_prefix(RESPAWN_ARG).map(str::to_owned)) else {
        return;
    };
    let deadline = Instant::now() + Duration::from_secs(5);
    while is_alive(&pid) && Instant::now() < deadline {
        std::thread::sleep(Duration::from_millis(50));
    }
}

/// A process that has exited but not been reaped yet still has a /proc entry, in
/// state Z; it holds nothing any more, so it counts as gone.
fn is_alive(pid: &str) -> bool {
    match std::fs::read_to_string(format!("/proc/{pid}/stat")) {
        Ok(stat) => stat
            .rsplit_once(')')
            .and_then(|(_, rest)| rest.split_whitespace().next())
            .is_some_and(|state| state != "Z"),
        Err(_) => false,
    }
}

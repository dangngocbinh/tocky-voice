//! The floating recording indicator.
//!
//! This is the window you see while dictating from another app: a small borderless
//! panel showing the level meter and live transcript. The hard requirement is that it
//! must never take keyboard focus — the whole point is that the app you were typing in
//! stays frontmost, so the paste keystroke lands there and not here.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Manager, PhysicalPosition, WebviewWindow};

pub const LABEL: &str = "overlay";

/// Gap between the visible *panel* and the bottom edge of the screen, in logical
/// pixels — scaled by the monitor's DPI factor below.
const PANEL_BOTTOM_GAP_LOGICAL: f64 = 97.0;

/// Transparent margin the window carries below the panel so the panel's shadow has
/// somewhere to fade out instead of being sliced off at the window edge. Mirrors
/// `--panel-gutter-bottom` in `styles.css`; subtracted from the gap above so growing
/// the window for the shadow's sake does not move the panel up the screen.
const SHADOW_GUTTER_BOTTOM_LOGICAL: f64 = 36.0;

/// Set while onboarding's "try it" step is on screen. That step drives a real take
/// from our own window on purpose, to show recognized text without sending anyone
/// to another app — and it already renders its own level meter and transcript from
/// the same event stream this window listens to. Showing the overlay on top of it
/// would just be the same take on screen twice.
static SUPPRESSED: AtomicBool = AtomicBool::new(false);

pub fn set_suppressed(suppressed: bool) {
    SUPPRESSED.store(suppressed, Ordering::Relaxed);
}

/// Bumped every time the panel is shown.
///
/// Whoever schedules a delayed `hide` captures this first and hides only if it still
/// matches, so a timer left over from a failure cannot blank the panel of the take the
/// user started in the meantime — the likeliest thing for them to do after being told
/// their last take was cut short.
static GENERATION: AtomicU64 = AtomicU64::new(0);

/// How long the panel stays hidden before its web view is destroyed. A web view idling
/// in the background is the single biggest part of the app's memory (a whole WebKit /
/// WebView2 process), so it is only kept for as long as another take is likely to
/// follow. Dictating again within this window reuses it; later, it is rebuilt.
const IDLE_DESTROY_AFTER: Duration = Duration::from_secs(60);

/// A fresh page cannot see events emitted before it finished loading, so the state of
/// the take in progress is replayed to it at these delays after it was built.
const REPLAY_AT: [Duration; 3] = [
    Duration::from_millis(500),
    Duration::from_millis(1500),
    Duration::from_millis(3500),
];

fn window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(LABEL)
}

/// Hides the panel only if it is still the same appearance `generation` referred to.
pub fn hide_if_unchanged(app: &AppHandle, generation: u64) {
    if GENERATION.load(Ordering::Relaxed) == generation {
        hide(app);
    }
}

/// Shows the overlay without focusing it. Deliberately never calls `set_focus`.
///
/// Returns this appearance's [`GENERATION`], for callers that want to hide it later
/// without stepping on a panel that has since been shown again.
pub fn show(app: &AppHandle) -> u64 {
    let generation = GENERATION.fetch_add(1, Ordering::Relaxed) + 1;
    if SUPPRESSED.load(Ordering::Relaxed) {
        return generation;
    }
    // The window is built on demand (see `IDLE_DESTROY_AFTER`), on a background task
    // — building a web view can take a while and must never hold up the caller, which
    // is starting audio capture and the speech connection right now.
    let freshly_built = window(app).is_none();
    crate::with_window(app, LABEL, move |window| {
        let app = window.app_handle().clone();
        // The take ended (or another began) while the window was being built.
        if GENERATION.load(Ordering::Relaxed) != generation {
            schedule_destroy(&app);
            return;
        }
        position_bottom_center(window);
        if let Err(e) = window.show() {
            log::warn!("could not show the overlay: {e}");
        }
        if freshly_built {
            replay_state(app, generation);
        }
    });
    generation
}

/// Re-sends the take's current status and error to a page that has only just loaded
/// and so missed them.
fn replay_state(app: AppHandle, generation: u64) {
    tauri::async_runtime::spawn(async move {
        for delay in REPLAY_AT {
            tokio::time::sleep(delay).await;
            if GENERATION.load(Ordering::Relaxed) != generation {
                return;
            }
            crate::state::replay_last_to(&app, LABEL);
        }
    });
}

pub fn hide(app: &AppHandle) {
    if let Some(window) = window(app) {
        if let Err(e) = window.hide() {
            log::warn!("could not hide the overlay: {e}");
        }
        schedule_destroy(app);
    }
}

/// Destroys the window if it is still hidden after [`IDLE_DESTROY_AFTER`]. Any `show`
/// in between bumps [`GENERATION`] and so cancels this.
fn schedule_destroy(app: &AppHandle) {
    let generation = GENERATION.load(Ordering::Relaxed);
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(IDLE_DESTROY_AFTER).await;
        if GENERATION.load(Ordering::Relaxed) != generation {
            return;
        }
        if let Some(window) = window(&app) {
            if let Err(e) = window.destroy() {
                log::warn!("could not destroy the idle overlay: {e}");
            }
        }
    });
}

/// Places the overlay near the bottom of whichever monitor currently holds it,
/// so it stays out of the way of the text field being dictated into.
fn position_bottom_center(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let Ok(size) = window.outer_size() else {
        return;
    };

    let scale = monitor.scale_factor();
    let area = monitor.size();
    let origin = monitor.position();

    let x = origin.x + ((area.width as i32 - size.width as i32) / 2);
    let window_margin = PANEL_BOTTOM_GAP_LOGICAL - SHADOW_GUTTER_BOTTOM_LOGICAL;
    let y = origin.y + area.height as i32 - size.height as i32 - (window_margin * scale) as i32;

    if let Err(e) = window.set_position(PhysicalPosition::new(x, y)) {
        log::debug!("could not position the overlay: {e}");
    }
}

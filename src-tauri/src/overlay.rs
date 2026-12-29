//! The floating recording indicator.
//!
//! This is the window you see while dictating from another app: a small borderless
//! panel showing the level meter and live transcript. The hard requirement is that it
//! must never take keyboard focus — the whole point is that the app you were typing in
//! stays frontmost, so the paste keystroke lands there and not here.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, LogicalSize, Manager, WebviewWindow};

use crate::screen_spot::{self, Rect, Spot};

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

/// Full panel (level meter, transcript, buttons) — matches tauri.conf.json.
const FULL_SIZE: (f64, f64) = (518.0, 250.0);
/// The slim bar: one line with the dot, a small meter, the latest words and Stop. Small
/// enough to leave the screen readable while dictating about what is on it.
const COMPACT_SIZE: (f64, f64) = (440.0, 100.0);

/// Whether the slim bar is wanted. The page remembers the choice (localStorage) and
/// re-sends it on load; kept here too so a rebuilt window opens at the right size
/// before its page has loaded.
static COMPACT: AtomicBool = AtomicBool::new(false);

/// Where the user last left the panel after dragging it. Reused on every later show so
/// it stays out of the way they moved it out of; `None` means the default spot. Ignored
/// by Wayland compositors, which place windows themselves. See [`screen_spot`] for why
/// this is not kept in physical pixels.
static LAST_POSITION: Mutex<Option<Spot>> = Mutex::new(None);

/// Set once the user has grabbed the panel. Until then its spot is not remembered, so
/// it keeps following whichever monitor the take starts on.
static DRAGGED: AtomicBool = AtomicBool::new(false);

/// The page reports a drag starting, so the spot it ends at is kept.
pub fn note_dragged() {
    DRAGGED.store(true, Ordering::Relaxed);
}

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
///
/// Was one minute, which meant nearly every take rebuilt it: on a busy Mac the page
/// then took up to eight seconds to appear, while competing with the microphone for the
/// same CPU. Half an hour covers a working session and still frees the memory after it.
const IDLE_DESTROY_AFTER: Duration = Duration::from_secs(30 * 60);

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
        // Never focusable: the panel can now be clicked and dragged, and on Linux focus
        // is not handed back before the paste keystroke, so a panel that took focus
        // would receive the user's own text.
        #[cfg(target_os = "linux")]
        let _ = window.set_focusable(false);
        apply_size(window, COMPACT.load(Ordering::Relaxed));
        place(window);
        // Follows the user to whichever Space, or full-screen app, they are typing in.
        #[cfg(target_os = "macos")]
        if let Err(e) = window.set_visible_on_all_workspaces(true) {
            log::debug!("could not make the overlay follow spaces: {e}");
        }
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
        remember_position(&window);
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

/// Puts the panel where the user left it, or at the default spot when they never moved
/// it — or when that place is no longer on any connected screen, which would leave the
/// panel "shown" where nobody can see it.
fn place(window: &WebviewWindow) {
    let compact = COMPACT.load(Ordering::Relaxed);
    let saved = *LAST_POSITION.lock().unwrap_or_else(|e| e.into_inner());
    if let Some(spot) = saved {
        let screens = screen_spot::screens(window);
        if screens.iter().any(|(rect, scale)| {
            rect.contains(centre_of(spot, screen_spot::size_on(size_of(compact), *scale)))
        }) {
            screen_spot::move_to(window, spot);
            return;
        }
        log::info!("the panel's last spot {spot:?} is off every screen; using the default");
        *LAST_POSITION.lock().unwrap_or_else(|e| e.into_inner()) = None;
        DRAGGED.store(false, Ordering::Relaxed);
    }
    if let Some((rect, scale)) = screen_spot::screen_of(window) {
        screen_spot::move_to(window, bottom_center(rect, scale, compact));
    }
}

fn centre_of(spot: Spot, size: (f64, f64)) -> Spot {
    (spot.0 + size.0 / 2.0, spot.1 + size.1 / 2.0)
}

/// Near the bottom of `screen`, so the panel stays out of the way of the text field
/// being dictated into.
fn bottom_center(screen: Rect, scale: f64, compact: bool) -> Spot {
    let (w, h) = screen_spot::size_on(size_of(compact), scale);
    let margin = LogicalSize::new(0.0, PANEL_BOTTOM_GAP_LOGICAL - SHADOW_GUTTER_BOTTOM_LOGICAL);
    let (_, margin) = screen_spot::size_on(margin, scale);
    (screen.x + (screen.w - w) / 2.0, screen.y + screen.h - h - margin)
}

fn size_of(compact: bool) -> LogicalSize<f64> {
    let (w, h) = if compact { COMPACT_SIZE } else { FULL_SIZE };
    LogicalSize::new(w, h)
}

fn apply_size(window: &WebviewWindow, compact: bool) {
    if let Err(e) = window.set_size(size_of(compact)) {
        log::debug!("could not size the overlay: {e}");
    }
}

/// Keeps the spot the user dragged the panel to, so the next take opens there.
fn remember_position(window: &WebviewWindow) {
    if !DRAGGED.load(Ordering::Relaxed) || !window.is_visible().unwrap_or(false) {
        return;
    }
    if let Some(spot) = screen_spot::spot_of(window) {
        *LAST_POSITION.lock().unwrap_or_else(|e| e.into_inner()) = Some(spot);
    }
}

/// Switches between the full panel and the slim bar, keeping the panel's bottom-centre
/// where it is so it shrinks towards the spot the user put it rather than jumping.
pub fn set_compact(app: &AppHandle, compact: bool) {
    let was = COMPACT.swap(compact, Ordering::Relaxed);
    let Some(window) = window(app) else {
        return;
    };
    let spot = screen_spot::spot_of(&window);
    apply_size(&window, compact);
    // The page re-sends its choice every time it loads; nothing moves unless it changed.
    let (Some(spot), true) = (spot, was != compact) else {
        return;
    };
    let scale = window.scale_factor().unwrap_or(1.0);
    let old = screen_spot::size_on(size_of(was), scale);
    let new = screen_spot::size_on(size_of(compact), scale);
    screen_spot::move_to(
        &window,
        (spot.0 + (old.0 - new.0) / 2.0, spot.1 + old.1 - new.1),
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_default_spot_is_on_the_screen_it_was_computed_for() {
        // A 1x monitor sitting above the laptop's own screen.
        let screen = Rect { x: -233.0, y: -1080.0, w: 1920.0, h: 1080.0 };
        for compact in [true, false] {
            let spot = bottom_center(screen, 1.0, compact);
            let size = screen_spot::size_on(size_of(compact), 1.0);
            assert!(screen.contains(centre_of(spot, size)));
            assert!(spot.1 + size.1 <= screen.y + screen.h);
        }
    }

    /// Regression: the panel's saved spot once doubled on every rebuild until it sat a
    /// million points off the desktop, still "shown".
    #[test]
    fn a_runaway_spot_is_on_no_screen() {
        let laptop = Rect { x: 0.0, y: 0.0, w: 1440.0, h: 900.0 };
        assert!(laptop.contains(centre_of((326.0, 264.0), COMPACT_SIZE)));
        assert!(!laptop.contains(centre_of((2608.0, 2112.0), COMPACT_SIZE)));
    }
}

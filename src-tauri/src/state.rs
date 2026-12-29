//! Shared application state and the event names the frontend subscribes to.

use crate::settings::AppSettings;
use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

pub struct AppState {
    pub settings: Mutex<AppSettings>,
}

impl AppState {
    pub fn new(settings: AppSettings) -> Self {
        Self {
            settings: Mutex::new(settings),
        }
    }
}

/// Snapshot of the settings, cloned so callers never hold the lock across an await.
pub fn settings_snapshot(app: &AppHandle) -> AppSettings {
    app.state::<AppState>()
        .settings
        .lock()
        .expect("settings lock poisoned")
        .clone()
}

pub mod events {
    pub const STATUS: &str = "fvt://status";
    pub const PARTIAL: &str = "fvt://partial";
    pub const TRANSCRIPT: &str = "fvt://transcript";
    /// A take's finished text, after its filter — see [`super::TakeResult`].
    pub const RESULT: &str = "fvt://result";
    pub const LEVEL: &str = "fvt://level";
    pub const HISTORY_CHANGED: &str = "fvt://history-changed";
    pub const SETTINGS_CHANGED: &str = "fvt://settings-changed";
    pub const ERROR: &str = "fvt://error";
    /// Read-aloud session state, consumed by the mini player window.
    pub const READ_STATUS: &str = "fvt://read-status";
    /// A hotkey arrived while the settings screen was testing one. Carries the action
    /// it was bound to, and nothing runs — see `hotkeys::set_probe`.
    pub const HOTKEY_FIRED: &str = "fvt://hotkey-fired";
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Phase {
    Idle,
    /// The key was pressed; the microphone is still opening and hears nothing yet.
    Starting,
    Recording,
    Transcribing,
    Refining,
    Pasting,
}

/// What a take came to. The transcript events only ever carry the words as recognised,
/// so without this the app's own window kept showing those and a filter that had worked
/// looked as if it had done nothing.
#[derive(Debug, Clone, Serialize)]
pub struct TakeResult {
    pub mode_id: String,
    /// The words as recognised.
    pub raw: String,
    /// The words after the filter; same as `raw` when no AI ran.
    pub text: String,
    /// Whether the AI actually rewrote it (false when it failed and `raw` was used).
    pub ai: bool,
    /// Whether the text was typed into the focused app, as opposed to only copied.
    pub pasted: bool,
    /// Asked for by a text box of ours (`Intent::Note`), not a dictation.
    pub note: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct StatusPayload {
    pub phase: Phase,
    pub mode_id: String,
    pub mode_name: String,
}

/// The latest status and error sent to the UI, kept so a window built after they were
/// emitted (the overlay is created on demand) can be brought up to date.
static LAST: std::sync::Mutex<(Option<StatusPayload>, Option<crate::errors::ErrorPayload>)> =
    std::sync::Mutex::new((None, None));

/// Phase of the latest status sent; `Idle` before any take.
pub fn last_phase() -> Phase {
    LAST.lock()
        .ok()
        .and_then(|l| l.0.as_ref().map(|s| s.phase))
        .unwrap_or(Phase::Idle)
}

/// Re-sends the latest status and error to the window under `label` only.
pub fn replay_last_to(app: &AppHandle, label: &str) {
    let Ok(last) = LAST.lock().map(|l| l.clone()) else {
        return;
    };
    if let Some(status) = last.0 {
        let _ = app.emit_to(label, events::STATUS, status);
    }
    if let Some(error) = last.1 {
        let _ = app.emit_to(label, events::ERROR, error);
    }
}

pub fn emit_status(app: &AppHandle, phase: Phase, mode_id: &str) {
    let settings = settings_snapshot(app);
    let mode_name = settings
        .mode(mode_id)
        .map(|m| m.name.clone())
        .unwrap_or_else(|| mode_id.to_string());
    let payload = StatusPayload {
        phase,
        mode_id: mode_id.to_string(),
        mode_name,
    };
    if let Ok(mut last) = LAST.lock() {
        last.0 = Some(payload.clone());
        // A new take starts clean; an error belongs to the take that raised it.
        if matches!(phase, Phase::Starting | Phase::Recording) {
            last.1 = None;
        }
    }
    let _ = app.emit(events::STATUS, payload);
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ReadPhase {
    /// Selection captured, first chunk still synthesizing — no audio yet.
    Preparing,
    Speaking,
    Paused,
    Done,
    Failed,
}

#[derive(Debug, Clone, Serialize)]
pub struct ReadStatusPayload {
    pub phase: ReadPhase,
    pub mode_name: String,
    pub provider: String,
    pub speed: f32,
    /// The active provider's accepted speed range, so the player's slider cannot offer
    /// a value the vendor would reject (Soniox 0.7–1.3, Vbee up to 1.9).
    pub speed_min: f32,
    pub speed_max: f32,
    pub played_ms: u64,
    pub total_ms: u64,
    /// Set only on `ReadPhase::Failed`, translated client-side like every other error.
    pub error: Option<crate::errors::ErrorPayload>,
    /// The opening of the clipboard text the player is offering to read in place of a
    /// selection it could not capture — `Some` exactly when that offer is standing.
    /// Some apps, terminals above all, never service a synthesized copy, and this is
    /// the one route out of that dead end: the user copies by hand, presses the read
    /// key, and takes the offer.
    ///
    /// A preview rather than a bare flag because the clipboard is where passwords and
    /// private messages live, and this text is about to be sent to a speech vendor and
    /// said out loud. Seeing the first line of it is what makes the button an informed
    /// yes instead of a blind one.
    pub clipboard_preview: Option<String>,
}

pub fn emit_read_status(app: &AppHandle, payload: ReadStatusPayload) {
    let _ = app.emit(events::READ_STATUS, payload);
}

/// Sends a failure to the UI as a kind the frontend can translate.
///
/// The log keeps the English name plus the raw cause, so a bug report is readable no
/// matter which language the person was running the app in.
pub fn emit_error(app: &AppHandle, payload: crate::errors::ErrorPayload) {
    match &payload.detail {
        Some(detail) => log::error!("{:?}: {detail}", payload.kind),
        None => log::error!("{:?}", payload.kind),
    }
    if let Ok(mut last) = LAST.lock() {
        last.1 = Some(payload.clone());
    }
    let _ = app.emit(events::ERROR, payload);
}

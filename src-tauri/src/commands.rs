//! The IPC surface exposed to the frontend.
//!
//! Commands return `Result<_, String>` because Tauri needs a serializable error;
//! anyhow's chain is flattened with `{:#}` so the UI can show the root cause.

use crate::audio::{capture, mic_test};
use crate::history::{self, HistoryEntry};
use crate::settings::{self, defaults, secrets, AppSettings};
use crate::state::{events, AppState};
use crate::{hotkeys, inject, read, session, tts};
use serde::Serialize;
use std::collections::HashMap;
use tauri::{AppHandle, Emitter, Manager};

fn to_err(e: anyhow::Error) -> String {
    format!("{e:#}")
}

#[tauri::command]
pub fn get_settings(state: tauri::State<AppState>) -> AppSettings {
    state.settings.lock().expect("settings lock").clone()
}

/// Persists settings and re-applies anything derived from them (hotkeys, autostart)
/// so a save takes effect immediately without a restart.
#[tauri::command]
// Async: re-applying shortcuts writes GNOME's keybindings through `gsettings`, and on
// the window's own thread every toggle in the settings screen stalled the UI.
pub async fn save_settings(
    app: AppHandle,
    state: tauri::State<'_, AppState>,
    settings: AppSettings,
) -> Result<(), String> {
    // Move any stored keys before the new preference takes effect, otherwise flipping
    // the backend looks like every key disappeared.
    let accounts = settings::all_secret_accounts();
    if let Err(e) = secrets::migrate_to(settings.use_os_keychain, &accounts) {
        log::warn!("credential migration failed: {e:#}");
    }

    settings::save(&app, &settings).map_err(to_err)?;
    crate::proxy::configure(&settings.proxy);
    apply_autostart(&app, settings.autostart);
    *state.settings.lock().expect("settings lock") = settings.clone();
    hotkeys::apply(&app, &settings);
    crate::tray::apply_language(&app, &settings);
    let _ = app.emit(events::SETTINGS_CHANGED, ());
    Ok(())
}

#[tauri::command]
pub fn reset_settings(app: AppHandle, state: tauri::State<AppState>) -> Result<AppSettings, String> {
    let fresh = defaults::default_settings();
    settings::save(&app, &fresh).map_err(to_err)?;
    crate::proxy::configure(&fresh.proxy);
    *state.settings.lock().expect("settings lock") = fresh.clone();
    hotkeys::apply(&app, &fresh);
    let _ = app.emit(events::SETTINGS_CHANGED, ());
    Ok(fresh)
}

#[derive(Serialize)]
pub struct PresetDto {
    pub id: &'static str,
    pub label: &'static str,
    pub default_model: &'static str,
    pub models: &'static [&'static str],
    pub secret_key: &'static str,
    pub needs_key: bool,
    pub base_url: &'static str,
    pub signup_url: &'static str,
}

#[tauri::command]
pub fn list_llm_presets() -> Vec<PresetDto> {
    defaults::llm_presets()
        .iter()
        .map(|p| PresetDto {
            id: p.id,
            label: p.label,
            default_model: p.default_model,
            models: p.models,
            secret_key: p.secret_key,
            needs_key: p.needs_key,
            base_url: p.base_url,
            signup_url: p.signup_url,
        })
        .collect()
}

#[tauri::command]
pub fn list_input_devices() -> Vec<String> {
    capture::list_input_devices()
}

/// Opens a microphone and streams its level to the UI, without a speech provider or a
/// session behind it. This is how the setup wizard proves the chosen input actually
/// carries sound before the user gets as far as needing an API key.
#[tauri::command]
pub fn start_mic_test(app: AppHandle, device: Option<String>) -> Result<(), String> {
    if app.state::<session::Recorder>().is_recording() {
        return Err("a dictation is already running".into());
    }
    mic_test::start(&app, device).map_err(to_err)
}

#[tauri::command]
pub fn stop_mic_test(app: AppHandle) {
    mic_test::stop(&app);
}

/// Writes a credential to the OS keychain. There is deliberately no "read key"
/// command — the UI only ever learns whether a key exists, via [`key_status`].
#[tauri::command]
pub fn set_api_key(account: String, value: String) -> Result<(), String> {
    secrets::set_key(&account, &value).map_err(to_err)
}

#[tauri::command]
pub fn delete_api_key(account: String) -> Result<(), String> {
    secrets::delete_key(&account).map_err(to_err)
}

/// Map of credential name → configured, for every provider the UI can show.
#[tauri::command]
pub fn key_status(app: AppHandle, state: tauri::State<AppState>) -> HashMap<String, bool> {
    let mut status = HashMap::new();
    // "Configured" for on-device recognition means its model is on disk.
    let language = state.settings.lock().expect("settings lock").stt.language.clone();
    status.insert(
        "local".to_string(),
        crate::stt::local::store::dir(&app)
            .is_ok_and(|dir| crate::stt::local::store::is_installed(&dir, &language)),
    );
    // Sourced from the migration list rather than a second hand-written array: the two
    // drifted apart once already and a provider missing here reports "no key" forever,
    // however many times its key is actually saved.
    for account in settings::all_secret_accounts() {
        status.insert(account.to_string(), secrets::has_key(account));
    }
    for preset in defaults::llm_presets() {
        status.insert(
            preset.secret_key.to_string(),
            !preset.needs_key || secrets::has_key(preset.secret_key),
        );
    }
    status
}

#[tauri::command]
pub fn start_recording(app: AppHandle, mode_id: Option<String>) {
    session::start(&app, mode_id);
}

/// Records for a text box in our own window; the words come back as a `RESULT` event.
#[tauri::command]
pub fn start_note_recording(app: AppHandle) {
    session::start_with_intent(&app, None, session::Intent::Note);
}

#[tauri::command]
pub fn stop_recording(app: AppHandle) {
    session::stop(&app);
}

#[tauri::command]
pub fn cancel_recording(app: AppHandle) {
    session::cancel(&app);
}

/// Onboarding's "try it" step calls this while it is on screen, so a take started
/// there — by its own button or by the real hotkey — renders in that step's own
/// preview instead of popping the floating overlay on top of it.
#[tauri::command]
pub fn set_overlay_suppressed(suppressed: bool) {
    crate::overlay::set_suppressed(suppressed);
}

#[tauri::command]
pub fn toggle_recording(app: AppHandle) {
    session::toggle(&app);
}

#[tauri::command]
pub fn set_active_mode(app: AppHandle, mode_id: String) {
    session::set_active_mode(&app, &mode_id);
}

#[tauri::command]
pub fn get_history(app: AppHandle) -> Vec<HistoryEntry> {
    history::load(&app)
}

#[tauri::command]
pub fn delete_history_entry(app: AppHandle, id: String) -> Result<(), String> {
    history::delete(&app, &id).map_err(to_err)?;
    let _ = app.emit(events::HISTORY_CHANGED, ());
    Ok(())
}

#[tauri::command]
pub fn clear_history(app: AppHandle) -> Result<(), String> {
    history::clear(&app).map_err(to_err)?;
    let _ = app.emit(events::HISTORY_CHANGED, ());
    Ok(())
}

/// Switches the recording panel between the full view and the slim bar.
#[tauri::command]
pub fn set_overlay_compact(app: AppHandle, compact: bool) {
    crate::overlay::set_compact(&app, compact);
}

/// The recording panel is being dragged; remember where it ends up.
#[tauri::command]
pub fn overlay_dragged() {
    crate::overlay::note_dragged();
}

#[tauri::command]
pub fn copy_text(app: AppHandle, text: String) -> Result<(), String> {
    inject::copy(&app, &text).map_err(to_err)
}

#[derive(Serialize)]
pub struct PermissionStatus {
    /// Needed for the paste keystroke.
    pub accessibility: bool,
}

#[tauri::command]
pub fn permission_status() -> PermissionStatus {
    PermissionStatus {
        accessibility: inject::can_synthesize_input(),
    }
}

/// Whether the updater may replace this app in place, or has to send the user to the
/// download page instead. See [`crate::code_signature`] for why macOS gets a say.
/// `async` on purpose: this shells out to `codesign`, and a synchronous command runs on
/// the main thread, where that spawn would stall the window it is being asked from.
#[tauri::command]
pub async fn can_self_install() -> bool {
    crate::code_signature::can_self_install()
}

/// Opens an external link in the default browser — provider signup pages, the author's
/// site. Restricted to https so a compromised webview cannot hand the OS a `file://`
/// or a custom scheme to launch.
#[tauri::command]
pub fn open_url(app: AppHandle, url: String) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    if !url.starts_with("https://") {
        return Err(format!("refusing to open a non-https link: {url}"));
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| e.to_string())
}

/// Opens the OS pane where the user grants Accessibility access.
#[tauri::command]
pub fn open_accessibility_settings(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        use tauri_plugin_opener::OpenerExt;
        app.opener()
            .open_url(
                "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
                None::<&str>,
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app;
        Ok(())
    }
}

/// Round-trips a short prompt through the configured LLM so key and model problems
/// surface in Settings rather than mid-dictation.
#[tauri::command]
pub async fn test_llm(app: AppHandle) -> Result<String, String> {
    let settings = crate::state::settings_snapshot(&app);
    let llm = settings.llm.clone();
    let api_key = defaults::preset(&llm.preset)
        .filter(|p| p.needs_key)
        .and_then(|p| secrets::get_key(p.secret_key));

    crate::refine::refine(crate::refine::RefineRequest {
        system_prompt: "Reply with exactly: OK".into(),
        transcript: "ping".into(),
        llm,
        api_key,
    })
    .await
    .map_err(to_err)
}

/// Turns a spoken or typed request into a filter (name + prompt) using the global LLM.
/// Does not save anything; the frontend decides whether to keep the result.
#[tauri::command]
pub async fn generate_filter(
    app: AppHandle,
    request: String,
    ui_language: String,
) -> Result<crate::refine::filter_builder::GeneratedFilter, String> {
    use crate::refine::filter_builder;
    if request.trim().is_empty() {
        return Err("request is empty".into());
    }
    let llm = crate::state::settings_snapshot(&app).llm.clone();
    let raw = crate::refine::apply_prompt(llm, &filter_builder::system_prompt(&ui_language), &request)
        .await
        .map_err(filter_err)?;
    filter_builder::parse_filter(&raw).map_err(to_err)
}

/// `no_ai_key` is matched by the UI, which answers it with a button instead of a message.
fn filter_err(e: crate::refine::ApplyError) -> String {
    match e {
        crate::refine::ApplyError::NoKey => "no_ai_key".into(),
        crate::refine::ApplyError::Failed(e) => to_err(e),
    }
}

/// Runs a sample through a filter's instructions, saved or not, so its effect can be
/// seen before it is trusted with a real dictation.
#[tauri::command]
pub async fn preview_filter(app: AppHandle, prompt: String, text: String) -> Result<String, String> {
    let llm = crate::state::settings_snapshot(&app).llm.clone();
    crate::refine::apply_prompt(llm, &prompt, &text)
        .await
        .map_err(filter_err)
}

/// Copy-paste meta-prompt for building a filter in ChatGPT/Claude on the web.
#[tauri::command]
pub fn filter_builder_prompt(ui_language: String) -> String {
    crate::refine::filter_builder::copy_paste_prompt(&ui_language)
}

/// Checks the saved speech credential against the provider, the way [`test_llm`] does
/// for the AI side. Opens a real stream so a rejected key, an unknown model or an empty
/// balance is reported here rather than as a dictation that quietly produces nothing.
///
/// Takes the speech settings from the caller rather than the saved snapshot: the
/// settings UI writes through a debounce, so a provider the user picked a moment ago
/// has not reached disk yet and reading the snapshot would test the previous one.
#[tauri::command]
pub async fn test_stt_key(stt: settings::SttSettings) -> Result<(), String> {
    if stt.provider == settings::SttProviderKind::Local {
        return Ok(());
    }
    let account = secrets::stt_account(&stt.provider);
    let Some(api_key) = secrets::get_key(account) else {
        return Err(format!("no key saved for {account}"));
    };
    crate::stt::probe(&stt, api_key).await.map_err(to_err)
}

#[derive(Serialize)]
pub struct LocalModelStatus {
    pub installed: bool,
    /// Download size of everything the language needs; 0 when it is not covered.
    pub size_bytes: u64,
    pub languages: Vec<&'static str>,
}

/// Whether on-device recognition is ready for `language`, and what it can cover.
#[tauri::command]
pub fn local_model_status(app: AppHandle, language: String) -> Result<LocalModelStatus, String> {
    use crate::stt::local::{catalogue, store};
    let dir = store::dir(&app).map_err(to_err)?;
    Ok(LocalModelStatus {
        installed: store::is_installed(&dir, &language),
        size_bytes: store::files_for(&language)
            .map(|files| files.iter().map(|f| f.bytes).sum())
            .unwrap_or(0),
        languages: catalogue::LANGUAGES.iter().map(|(code, _)| *code).collect(),
    })
}

/// Downloads the model for `language`, emitting `local-model-progress` in percent.
#[tauri::command]
pub async fn download_local_model(app: AppHandle, language: String) -> Result<(), String> {
    use crate::stt::local::store;
    // Two writers on one part file would corrupt it.
    static BUSY: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
    let _busy = BUSY.lock().await;

    let dir = store::dir(&app).map_err(to_err)?;
    let last = std::sync::atomic::AtomicU64::new(u64::MAX);
    store::download(&dir, &language, |done, total| {
        let percent = done * 100 / total.max(1);
        if last.swap(percent, std::sync::atomic::Ordering::Relaxed) != percent {
            let _ = app.emit("local-model-progress", percent);
        }
    })
    .await
    .map_err(|e| format!("{e:#}"))
}

/// Live list of realtime speech models the selected provider offers right now.
///
/// Takes `stt` from the caller rather than the saved snapshot for the same reason
/// [`test_stt_key`] does: settings save on a debounce, so a provider picked a moment
/// ago has not reached disk yet.
#[tauri::command]
pub async fn list_stt_models(stt: settings::SttSettings) -> Result<Vec<String>, String> {
    let account = secrets::stt_account(&stt.provider);
    let Some(api_key) = secrets::get_key(account) else {
        return Err(format!("no key saved for {account}"));
    };
    crate::stt::models::catalog(&stt, &api_key).await.map_err(to_err)
}

/// Releases the global hotkeys so the settings UI can capture a key combination
/// without the app reacting to it.
#[tauri::command]
pub fn suspend_hotkeys(app: AppHandle) {
    hotkeys::suspend(&app);
}

/// Re-binds the hotkeys from the current settings once recording is over.
#[tauri::command]
pub fn resume_hotkeys(app: AppHandle, state: tauri::State<AppState>) {
    let settings = state.settings.lock().expect("settings lock").clone();
    hotkeys::apply(&app, &settings);
}

/// How the shortcuts on this desktop actually reach the app.
///
/// The settings screen needs this because the honest answer differs per session: a
/// Wayland desktop never delivers a key the app grabbed for itself, so on GNOME the
/// shortcuts are installed into the desktop instead, and on any other Wayland
/// compositor the user has to bind them by hand — with the command lines this returns.
// Async, as are the two below: on GNOME they shell out to `gsettings` dozens of times,
// and a synchronous command runs on the thread that also draws the window — the whole
// settings screen froze for the length of the check.
#[tauri::command]
pub async fn hotkey_delivery(app: AppHandle) -> hotkeys::Delivery {
    let settings = crate::state::settings_snapshot(&app);
    hotkeys::delivery(&settings)
}

/// Whether one combination is usable on this machine, and what holds it if not.
///
/// Called as soon as the recorder captures a key, because the moment to say "GNOME
/// already uses that one" is before the shortcut is saved — afterwards the only symptom
/// is a key that does nothing, which is indistinguishable from the app being broken.
/// `current` is the key the field being edited holds right now, if any: without it,
/// re-recording a shortcut as the value it already has reports a clash with itself.
#[tauri::command]
pub async fn hotkey_check(
    app: AppHandle,
    accelerator: String,
    current: Option<String>,
) -> hotkeys::HotkeyCheck {
    let settings = crate::state::settings_snapshot(&app);
    hotkeys::check_for_field(&settings, &accelerator, current.as_deref())
}

/// Combinations that are free on this machine right now, for the user who cannot think
/// of one that is not already taken.
#[tauri::command]
pub async fn hotkey_suggestions(app: AppHandle) -> Vec<String> {
    let settings = crate::state::settings_snapshot(&app);
    hotkeys::suggestions(&settings, None, 5)
}

/// Starts and stops "press your shortcut and see whether it arrives" mode.
///
/// While it is on, a hotkey emits [`events::HOTKEY_FIRED`] and runs nothing — testing a
/// dictation shortcut otherwise means starting a recording, which is why the honest
/// answer to "is my hotkey working?" used to be "try it and find out".
#[tauri::command]
pub fn start_hotkey_probe() {
    hotkeys::set_probe(true);
}

#[tauri::command]
pub fn stop_hotkey_probe() {
    hotkeys::set_probe(false);
}

/// Fetches the provider's current model list. Falls back to the preset's built-in list
/// on the frontend when this fails (no key yet, offline, provider without the endpoint).
#[tauri::command]
pub async fn list_models(app: AppHandle) -> Result<Vec<String>, String> {
    let settings = crate::state::settings_snapshot(&app);
    let llm = settings.llm.clone();
    let api_key = defaults::preset(&llm.preset)
        .filter(|p| p.needs_key)
        .and_then(|p| secrets::get_key(p.secret_key));

    crate::refine::list_models(&llm, api_key).await.map_err(to_err)
}

#[tauri::command]
pub fn show_main_window(app: AppHandle) {
    crate::show_settings_window(&app);
}

// ---------------------------------------------------------------- read-aloud

#[tauri::command]
pub fn start_reading(app: AppHandle, mode_id: Option<String>) {
    read::start(&app, mode_id);
}

#[tauri::command]
pub fn toggle_reading(app: AppHandle) {
    read::toggle(&app, None);
}

/// Reads what was already on the clipboard, after a capture that came back empty
/// offered it — the player's "read the clipboard instead?" button. Does nothing unless
/// that offer is still standing.
#[tauri::command]
pub fn read_from_clipboard(app: AppHandle) {
    read::start_from_clipboard(&app);
}

#[tauri::command]
pub fn pause_reading(app: AppHandle) {
    read::pause(&app);
}

#[tauri::command]
pub fn resume_reading(app: AppHandle) {
    read::resume(&app);
}

#[tauri::command]
pub fn stop_reading(app: AppHandle) {
    read::stop(&app);
}

/// Current read status, for the player window to pull as it mounts — its webview
/// subscribes to the event stream only after booting, so on the first read it misses
/// the `Preparing` event that was emitted to open it.
#[tauri::command]
pub fn get_read_status(app: AppHandle) -> Option<crate::state::ReadStatusPayload> {
    read::last_status(&app)
}

/// Changes the reading speed mid-session. Takes effect from the next chunk — speed is
/// a synthesis parameter, not a playback one (see `analysis §3.3`), so what is already
/// rendered keeps its original pace.
#[tauri::command]
pub fn set_read_speed(app: AppHandle, state: tauri::State<AppState>, speed: f32) -> Result<(), String> {
    let updated = {
        let mut settings = state.settings.lock().expect("settings lock");
        settings.tts.speed = speed;
        settings.clone()
    };
    settings::save(&app, &updated).map_err(to_err)?;
    let _ = app.emit(events::SETTINGS_CHANGED, ());
    Ok(())
}

/// Switches read mode from the player and restarts the read with the new one, so
/// picking "Tóm tắt" mid-article does the obvious thing rather than only applying to
/// some future read.
#[tauri::command]
pub fn set_read_mode(app: AppHandle, mode_id: String) {
    read::switch_mode(&app, mode_id);
}

#[tauri::command]
pub fn save_player_position(app: AppHandle, state: tauri::State<AppState>, x: f64, y: f64) -> Result<(), String> {
    let updated = {
        let mut settings = state.settings.lock().expect("settings lock");
        settings.tts.player_drag_position = Some((x, y));
        settings.clone()
    };
    settings::save(&app, &updated).map_err(to_err)
}

/// Takes the TTS settings from the caller rather than the saved snapshot — same reason
/// `test_stt_key` does: the settings UI writes through a debounce, so a provider the
/// user picked a moment ago has not reached the backend snapshot yet, and reading it
/// would list voices for the *previous* provider (confirmed live: switching to OpenAI
/// showed Soniox's model names because the snapshot still said `provider: soniox`).
#[tauri::command]
pub async fn list_tts_voices(tts: settings::TtsSettings) -> Result<Vec<tts::TtsModel>, String> {
    let Some(api_key) = secrets::get_key(tts::secret_account(tts.provider)) else {
        return Err("no key saved for this provider".into());
    };
    tts::catalog(&tts, &api_key).await.map_err(to_err)
}

/// A câu mẫu cố định, không phải văn bản do frontend gửi lên — nếu nhận text tuỳ ý thì
/// nút "Nghe thử" sẽ biến thành một đường tiêu tiền không giới hạn qua TTS API.
const VOICE_PREVIEW_TEXT: &str = "Xin chào, đây là giọng đọc mẫu.";

/// Synthesizes and plays the fixed preview sentence in the currently-selected voice.
/// Uses its own throwaway output stream (same shape as `audio/feedback.rs`) rather than
/// the shared read-aloud `Player`, so trying a voice in Settings can never interrupt or
/// be interrupted by an actual read session running elsewhere.
///
/// Takes `tts` from the caller for the same reason [`list_tts_voices`] does — the
/// backend's saved snapshot lags the settings UI by up to the save debounce.
#[tauri::command]
pub async fn preview_voice(tts: settings::TtsSettings) -> Result<(), String> {
    let Some(api_key) = secrets::get_key(tts::secret_account(tts.provider)) else {
        return Err("no key saved for this provider".into());
    };
    let engine = tts::build_engine(&tts, api_key);
    let req = tts::SpeechRequest {
        text: VOICE_PREVIEW_TEXT.to_string(),
        voice: tts.voice.clone(),
        speed: tts.speed,
    };
    let audio = tts::synthesize(&engine, &req).await.map_err(to_err)?;
    std::thread::spawn(move || {
        if let Err(e) = play_preview(audio) {
            log::warn!("voice preview playback failed: {e:#}");
        }
    });
    Ok(())
}

fn play_preview(audio: tts::Audio) -> anyhow::Result<()> {
    let (_stream, handle) = rodio::OutputStream::try_default()?;
    let sink = rodio::Sink::try_new(&handle)?;
    sink.append(rodio::buffer::SamplesBuffer::new(1, audio.sample_rate, audio.pcm));
    sink.sleep_until_end();
    Ok(())
}

fn apply_autostart(app: &AppHandle, enabled: bool) {
    use tauri_plugin_autostart::ManagerExt;
    let manager = app.autolaunch();

    // Skip the no-op. Settings are saved on a debounce, so this runs on nearly every
    // keystroke in the UI, and on Windows `disable()` on an entry that was never
    // created fails with "the system cannot find the file specified" — a warning per
    // save, about nothing, drowning out the lines worth reading.
    if manager.is_enabled().map(|now| now == enabled).unwrap_or(false) {
        return;
    }

    let result = if enabled {
        manager.enable()
    } else {
        manager.disable()
    };
    if let Err(e) = result {
        log::warn!("could not update the launch-at-login setting: {e}");
    }
}

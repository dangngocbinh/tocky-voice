//! Tocky Voice — realtime speech to text with an optional AI cleanup pass,
//! pasted straight into whatever app has focus.

// `audio`, `settings`, `stt` and `refine` are public so the integration tests in
// `tests/` can drive the provider protocols directly against the live APIs.
pub mod audio;
pub mod refine;
pub mod settings;
pub mod stt;

mod code_signature;
mod commands;
mod errors;
mod focus;
mod history;
mod hotkeys;
mod idle_restart;
mod inject;
#[cfg(target_os = "macos")]
mod macos_accessibility;
mod overlay;
mod player_window;
mod private_file;
pub mod proxy;
mod read;
mod screen_spot;
mod selection;
mod session;
mod tray;
mod state;
pub mod tts;

use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info")).init();
    // Before the single-instance plugin below claims its lock.
    idle_restart::wait_for_predecessor();

    tauri::Builder::default()
        // First, as the plugin requires: it has to claim the single-instance lock
        // before anything else in the builder can run.
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            // A second launch is how a desktop keybinding reaches us on Wayland.
            match hotkeys::action_from_args(argv) {
                Some(action) => {
                    log::debug!("relayed from a second launch: {action:?}");
                    hotkeys::dispatch(app, action);
                }
                // Someone opened the app again while it was already running, which on a
                // tray app reads as "show me the window".
                None => commands::show_main_window(app.clone()),
            }
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        // In-app update check + install. Windows/Linux install and relaunch through this;
        // macOS only ever calls `check()` here — the unsigned bundle can't safely replace
        // itself (see src/lib/update-policy.ts), so `process:allow-restart` backs the
        // Windows/Linux relaunch only.
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    hotkeys::on_shortcut(app, shortcut, event.state());
                })
                .build(),
        )
        .manage(session::Recorder::default())
        .manage(hotkeys::HotkeyRegistry::default())
        .manage(audio::mic_test::MicTest::default())
        .manage(read::ReadState::default())
        .manage(tts::player::Player::default())
        .setup(|app| {
            let handle = app.handle().clone();

            // Menu-bar app: this is what keeps the overlay from stealing focus from the
            // app being dictated into, which would send the paste keystroke to us instead.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let settings = settings::load(&handle);
            if let Ok(dir) = handle.path().app_data_dir() {
                settings::secrets::configure(dir, settings.use_os_keychain);
                proxy::configure(&settings.proxy);
            }
            log::info!(
                "starting: stt={:?} llm={}/{} mode={} accessibility={}",
                settings.stt.provider,
                settings.llm.preset,
                settings.llm.model,
                settings.active_mode_id,
                inject::can_synthesize_input(),
            );
            // Written on every launch because "that microphone does not work" cannot be
            // answered without it: the format, rate and channel count all come from the
            // driver and differ per device, and the machine with the problem is rarely
            // the machine with the debugger.
            //
            // Off the setup thread, though. Asking every endpoint for its full config
            // list means one driver query per device, and a machine with several
            // endpoints plus a Bluetooth headset takes seconds — seconds spent before
            // the event loop starts, with no window on screen to explain the wait.
            //
            // Later still: at login the machine is busiest, and the driver queries
            // compete with everything else starting at the same moment. Nothing needs
            // this list in a hurry — it is only ever read from the log afterwards.
            std::thread::spawn(|| {
                std::thread::sleep(std::time::Duration::from_secs(20));
                for line in audio::capture::describe_input_devices() {
                    log::info!("input: {line}");
                }
            });
            // The TLS settings for the speech provider's socket, built now in the
            // background so the first press of the dictation key does not wait for the
            // system certificate store to be read — see `stt::tls_connector`.
            std::thread::spawn(stt::warm_up);
            log::info!(
                "credential store: {}",
                if settings.use_os_keychain {
                    "OS keychain"
                } else {
                    "local vault (0600)"
                }
            );
            app.manage(state::AppState::new(settings.clone()));
            hotkeys::apply(&handle, &settings);
            tray::build(&handle, &settings)?;
            idle_restart::start(&handle);

            // The windows are declared in tauri.conf.json with `"create": false` and
            // built here instead, because Tauri creates config windows *before* this
            // hook runs. Their pages then raced the lines above: the first thing the
            // main window does is `get_settings`, and a webview that got there before
            // `manage` was answered "state not managed for field `state` on command
            // `get_settings`" — a rejected promise the UI swallowed, so the window sat
            // on "Loading" for the rest of the session with nothing on screen saying
            // why. The race was invisible for years and then reliable on WebView2
            // Runtime 152, which starts the page sooner. Nothing below this line may
            // move above it without re-opening that hole.
            //
            // No window is built up front. Each one is a whole web view — its own
            // browser processes, over a hundred megabytes together — so the settings
            // window, the recording overlay and the read-aloud player are all built the
            // first time they are asked for (see `ensure_window`), and the latter two
            // are destroyed again after sitting hidden for a while.

            // The app starts in the tray: no window, just the icon. Someone who has not
            // finished setting up is the exception — with no key and no hotkey they
            // would have no idea the app had started at all.
            if !settings.onboarding_completed {
                show_settings_window(&handle);
            }

            // Ask for Accessibility up front. Without it the paste fails silently, and
            // the system prompt with its "Open System Settings" button is far better
            // than a log line nobody reads.
            #[cfg(target_os = "macos")]
            if !macos_accessibility::prompt_for_accessibility_permission() {
                log::warn!("Accessibility permission is not granted yet");
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the settings window leaves the app running in the tray. The window
            // is destroyed rather than hidden, so its web view stops holding memory
            // while nobody is looking at it; the next "Settings…" builds it again.
            if let tauri::WindowEvent::Destroyed = event {
                if window.label() == MAIN_WINDOW {
                    settings_window_closed(window.app_handle());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::save_settings,
            commands::reset_settings,
            commands::list_llm_presets,
            commands::list_input_devices,
            commands::start_mic_test,
            commands::stop_mic_test,
            commands::set_api_key,
            commands::delete_api_key,
            commands::key_status,
            commands::start_recording,
            commands::start_note_recording,
            commands::stop_recording,
            commands::cancel_recording,
            commands::set_overlay_suppressed,
            commands::toggle_recording,
            commands::set_active_mode,
            commands::get_history,
            commands::delete_history_entry,
            commands::clear_history,
            commands::copy_text,
            commands::set_overlay_compact,
            commands::overlay_dragged,
            commands::permission_status,
            commands::can_self_install,
            commands::open_accessibility_settings,
            commands::open_url,
            commands::test_llm,
            commands::generate_filter,
            commands::preview_filter,
            commands::filter_builder_prompt,
            commands::test_stt_key,
            commands::list_stt_models,
            commands::local_model_status,
            commands::download_local_model,
            commands::list_models,
            commands::show_main_window,
            commands::suspend_hotkeys,
            commands::resume_hotkeys,
            commands::hotkey_delivery,
            commands::hotkey_check,
            commands::hotkey_suggestions,
            commands::start_hotkey_probe,
            commands::stop_hotkey_probe,
            commands::start_reading,
            commands::toggle_reading,
            commands::read_from_clipboard,
            commands::pause_reading,
            commands::resume_reading,
            commands::stop_reading,
            commands::save_player_position,
            commands::list_tts_voices,
            commands::preview_voice,
            commands::get_read_status,
            commands::set_read_speed,
            commands::set_read_mode,
        ])
        .build(tauri::generate_context!())
        .expect("error while starting Tocky Voice")
        .run(|_app, _event| {
            // Closing the last visible window must not end a tray app. Only an exit we
            // asked for ourselves — "Quit" in the tray menu, an updater relaunch —
            // carries a code; one with no code is the runtime noticing the windows
            // are gone.
            if let tauri::RunEvent::ExitRequested { code: None, api, .. } = &_event {
                api.prevent_exit();
            }

            // Clicking the app again in Finder or the Dock sends Reopen rather than
            // launching a second copy. A menu-bar app has to answer it itself, or the
            // relaunch looks like the app silently refused to open.
            //
            // `RunEvent::Reopen` only exists in the macOS build of Tauri — there is no
            // equivalent event on Windows or Linux, so referring to it unconditionally
            // fails to compile there.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show_settings_window(_app);
            }
        });
}

/// Label of the settings window in tauri.conf.json.
pub const MAIN_WINDOW: &str = "main";

/// Builds the window declared under `label` in tauri.conf.json.
fn build_window(app: &tauri::AppHandle, label: &str) -> tauri::Result<tauri::WebviewWindow> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|w| w.label == label)
        .cloned()
        .ok_or_else(|| tauri::Error::WindowNotFound)?;
    idle_restart::note_window_built();
    tauri::WebviewWindowBuilder::from_config(app, &config)?.build()
}

/// The window under `label`, building it first if it has not been built yet or was
/// closed since.
///
/// Must not be called on the main thread: on Windows, building a web view from the
/// thread that runs the event loop deadlocks, because WebView2 needs that loop to
/// answer before the build returns. Menu handlers, hotkey handlers and synchronous
/// commands all run there, so they go through [`with_window`] instead.
pub fn ensure_window(app: &tauri::AppHandle, label: &str) -> Option<tauri::WebviewWindow> {
    if let Some(window) = app.get_webview_window(label) {
        return Some(window);
    }
    match build_window(app, label) {
        Ok(window) => Some(window),
        // Two requests can race to build the same window; the loser finds it here.
        Err(e) => app.get_webview_window(label).or_else(|| {
            log::error!("could not open the {label} window: {e}");
            None
        }),
    }
}

/// Runs `f` with the window under `label` — straight away if it already exists, or
/// once it has been built on a background task if it does not.
pub fn with_window(
    app: &tauri::AppHandle,
    label: &'static str,
    f: impl FnOnce(&tauri::WebviewWindow) + Send + 'static,
) {
    if let Some(window) = app.get_webview_window(label) {
        f(&window);
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Some(window) = ensure_window(&app, label) {
            f(&window);
        }
    });
}

/// Brings the settings window to the front, building it if it is not open. The app
/// runs as a menu-bar accessory, so it never activates on its own — without this the
/// window opens behind everything, or a relaunch from Finder appears to do nothing.
///
/// Deliberately does *not* switch the activation policy: flipping to `Regular` and
/// back makes the window vanish when the policy reverts.
pub fn show_settings_window(app: &tauri::AppHandle) {
    // Un-hides the whole app on macOS; a no-op elsewhere.
    #[cfg(target_os = "macos")]
    let _ = app.show();

    with_window(app, MAIN_WINDOW, |window| {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    });
}

/// Puts back what the settings page holds while it is open, now that it is gone.
///
/// The page stops these itself when the user moves on, but closing the window takes
/// the page down without giving it the chance — and a microphone left open, or
/// hotkeys left switched off, would outlive the window by the rest of the session.
fn settings_window_closed(app: &tauri::AppHandle) {
    audio::mic_test::stop(app);
    hotkeys::set_probe(false);
    overlay::set_suppressed(false);
    if let Some(state) = app.try_state::<state::AppState>() {
        let settings = state.settings.lock().map(|s| s.clone());
        if let Ok(settings) = settings {
            hotkeys::resume_if_suspended(app, &settings);
        }
    }
}


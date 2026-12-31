//! Dictation session lifecycle: start → capture + stream → stop → transcript → paste.
//!
//! Every entry point here is callable from a hotkey handler or a UI command and is
//! safe to invoke redundantly (starting while recording, stopping while idle) — the
//! guards live here so callers don't have to track state themselves.

mod pipeline;

use crate::audio::{capture, feedback, mic_test, resample};
use crate::focus;
use crate::overlay;
use crate::settings::{secrets, SttProviderKind, SttSettings};
use crate::errors::{ErrorKind, ErrorPayload};
use crate::state::{self, emit_error, events, Phase};
use crate::stt;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{mpsc, oneshot};

/// What a take's transcript is *for*. Every take before read-aloud existed was a
/// dictation, and that remains the default and the only variant most of this file
/// ever sees — `ReadInstruction` is read by exactly one place, `pipeline::finish`.
#[derive(Clone)]
pub enum Intent {
    /// Paste the (optionally AI-cleaned) transcript into the focused app — unchanged
    /// behaviour from before read-aloud existed.
    Dictate,
    /// Flow C: the spoken words are an instruction about `selection`, not content to
    /// paste. `pipeline::finish` hands both to the LLM and reads the result aloud
    /// instead of pasting anything.
    ReadInstruction { selection: String },
    /// A text box in our own window asked for the words. They go back to it as an event,
    /// unfiltered, and nothing is pasted, copied or written to history.
    Note,
}

/// A recording in flight.
struct ActiveTake {
    capture: capture::CaptureHandle,
    /// Dropping this closes the audio channel, which is how the STT stream is told
    /// that no more audio is coming.
    audio_tx: Option<mpsc::UnboundedSender<Vec<u8>>>,
    /// Set when the user aborts, so the pipeline knows to throw the result away.
    cancelled: Arc<AtomicBool>,
    /// Set the first time a chunk arrives above [`AUDIBLE_PEAK`]. An empty transcript
    /// means something very different depending on this flag: either nothing was said,
    /// or the selected input never produced a sound in the first place.
    heard_audio: Arc<AtomicBool>,
    pcm: Arc<Mutex<Vec<i16>>>,
    /// Every final segment the provider committed, kept here as it arrives.
    ///
    /// The stream task owns the authoritative transcript and hands it back when it
    /// finishes — but a task that is aborted or that returns an error hands back
    /// nothing, and that used to erase words the user had already watched appear on
    /// the overlay. This copy outlives the task, so a dead connection or a provider
    /// that stops answering costs the tail of a sentence rather than the whole take.
    salvage: Arc<Mutex<String>>,
    /// The task that copies stream events into `salvage`. Held so a take that gives up
    /// on the provider can wait for it to finish draining before reading the result —
    /// see [`drain_forwarder`].
    forwarder: tauri::async_runtime::JoinHandle<()>,
    mode_id: String,
    intent: Intent,
    /// The app that was frontmost when recording began — the one the text belongs in,
    /// even if the user clicks the overlay before stopping.
    target_app: focus::TargetApp,
    stt_task: tauri::async_runtime::JoinHandle<anyhow::Result<stt::StreamOutcome>>,
    finalize_timeout: Duration,
}

/// What will turn this take's audio into text, resolved before the microphone opens.
enum Engine {
    Cloud(Box<dyn stt::WsProtocol>),
    Local { dir: PathBuf, language: String },
}

impl Engine {
    fn pick(app: &AppHandle, settings: &SttSettings) -> Result<Self, ErrorPayload> {
        if settings.provider == SttProviderKind::Local {
            let language = settings.language.clone();
            return match stt::local::store::dir(app) {
                Ok(dir) if stt::local::store::is_installed(&dir, &language) => {
                    Ok(Engine::Local { dir, language })
                }
                _ => Err(ErrorPayload::new(ErrorKind::NoLocalModel)),
            };
        }
        let key = secrets::get_key(secrets::stt_account(&settings.provider)).ok_or_else(|| {
            ErrorPayload::with_detail(ErrorKind::NoSttKey, format!("{:?}", settings.provider))
        })?;
        Ok(Engine::Cloud(stt::build_protocol(settings, key)))
    }

    fn finalize_timeout(&self) -> Duration {
        match self {
            Engine::Cloud(_) => FINALIZE_TIMEOUT,
            Engine::Local { .. } => LOCAL_FINALIZE_TIMEOUT,
        }
    }
}

/// Peak amplitude (0..1) a chunk has to reach to count as "the microphone is live".
/// A muted or disconnected Windows input hands back exact zeros or near-zeros; even a
/// quiet room on a low-gain mic sits above this.
const AUDIBLE_PEAK: f32 = 0.01;

/// How long a stopped take gets to come back with a transcript.
///
/// The stream has its own, shorter drain window, but that one only starts once the
/// finalize frame has been written. A connection that half-dies mid-take — sleeping
/// laptop, dropped wifi, roaming VPN — never gets that far: the socket neither errors
/// nor answers, and without an outer bound the panel sits on "transcribing" until the
/// app is restarted. Generous enough that a merely slow provider still lands.
const FINALIZE_TIMEOUT: Duration = Duration::from_secs(20);

/// On-device recognition on a slow machine can still be working through queued
/// audio after the key is released, and it cannot half-die the way a socket can.
const LOCAL_FINALIZE_TIMEOUT: Duration = Duration::from_secs(120);

/// Where the one take there can be currently stands.
#[derive(Default)]
enum Slot {
    #[default]
    Empty,
    /// The key was pressed and the microphone is being opened on a background thread.
    /// The number identifies the attempt, so one that was cancelled — and possibly
    /// already replaced by another — can tell that its microphone is no longer wanted.
    Opening { attempt: u64, mode_id: String },
    Recording(ActiveTake),
}

static ATTEMPT: AtomicU64 = AtomicU64::new(0);

#[derive(Default)]
pub struct Recorder {
    active: Mutex<Slot>,
    /// Present while a stopped take is still waiting on the provider. Sending on it
    /// abandons that wait — the escape hatch from a socket that never answers.
    finalizing: Mutex<Option<oneshot::Sender<()>>>,
}

impl Recorder {
    /// Whether a take is running, or about to: the microphone may still be opening.
    pub fn is_recording(&self) -> bool {
        self.active
            .lock()
            .map(|slot| !matches!(*slot, Slot::Empty))
            .unwrap_or(false)
    }

    /// Takes whatever is in the slot, leaving it free for the next take.
    fn take(&self) -> Slot {
        self.active
            .lock()
            .map(|mut slot| std::mem::take(&mut *slot))
            .unwrap_or_default()
    }

    /// The filter of the take in progress, which need not be the selected one.
    fn current_mode(&self) -> Option<String> {
        match &*self.active.lock().ok()? {
            Slot::Empty => None,
            Slot::Opening { mode_id, .. } => Some(mode_id.clone()),
            Slot::Recording(take) => Some(take.mode_id.clone()),
        }
    }

    /// Points the take in progress at another filter. False when there is none.
    fn retarget(&self, new_mode: &str) -> bool {
        let Ok(mut slot) = self.active.lock() else {
            return false;
        };
        match &mut *slot {
            Slot::Empty => false,
            Slot::Opening { mode_id, .. } => {
                *mode_id = new_mode.to_owned();
                true
            }
            Slot::Recording(take) => {
                take.mode_id = new_mode.to_owned();
                true
            }
        }
    }

    /// Frees the slot if it still belongs to `attempt`; false if it was cancelled.
    fn release(&self, attempt: u64) -> bool {
        let Ok(mut slot) = self.active.lock() else {
            return false;
        };
        let ours = matches!(*slot, Slot::Opening { attempt: a, .. } if a == attempt);
        if ours {
            *slot = Slot::Empty;
        }
        ours
    }
}

pub fn toggle(app: &AppHandle) {
    if app.state::<Recorder>().is_recording() {
        stop(app);
    } else {
        start(app, None);
    }
}

/// Begins recording. `mode_id` is the mode for this take only and leaves the selected
/// one as it was, so the main key goes on meaning what it did; `None` uses the selected.
/// A no-op if a take is already running, so a repeated key press is harmless.
pub fn start(app: &AppHandle, mode_id: Option<String>) {
    start_with_intent(app, mode_id, Intent::Dictate);
}

/// Begins recording for a given [`Intent`]. Flow C (`crate::read::start_voice_command`)
/// is the only caller that passes anything but [`Intent::Dictate`].
pub fn start_with_intent(app: &AppHandle, mode_id: Option<String>, intent: Intent) {
    let pressed_at = Instant::now();
    let recorder = app.state::<Recorder>();
    if recorder.is_recording() {
        return;
    }

    // Mic and speaker must never run at once — the mic would pick up whatever the
    // player is speaking. This is the one direction that matters: read-aloud already
    // stops itself before opening a take that starts a read session (see
    // `read::start`), but a *dictation* key pressed while reading is in progress has
    // to cut the audio off here, unconditionally, before the capture device opens.
    crate::read::stop(app);

    // The setup wizard's level meter holds the device open. Some Windows drivers give
    // exclusive access, so a preview left running would make the real take fail to open
    // the very microphone it just proved was working.
    mic_test::stop(app);

    let settings = state::settings_snapshot(app);
    let mode_id = settings.mode_for_take(mode_id.as_deref()).id.clone();

    // Capture the target before anything of ours can take focus.
    let target_app = focus::capture();

    let engine = match Engine::pick(app, &settings.stt) {
        Ok(engine) => engine,
        Err(payload) => {
            emit_error(app, payload);
            feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
            return;
        }
    };

    let attempt = ATTEMPT.fetch_add(1, Ordering::Relaxed) + 1;
    if let Ok(mut slot) = recorder.active.lock() {
        *slot = Slot::Opening {
            attempt,
            mode_id: mode_id.clone(),
        };
    }

    // Opening a microphone takes anywhere from a fifth of a second to several seconds
    // on a loaded machine, and this is the thread that draws the windows. So it is
    // opened elsewhere, and the panel goes up now, saying so — a key press that is
    // answered by nothing at all reads as a key press that was lost.
    //
    // Before the thread starts, not after: one that fails at once shows its error on
    // this same panel and times its closing, and a later `show` would cancel that.
    state::emit_status(app, Phase::Starting, &mode_id);
    let _ = app.emit(events::PARTIAL, String::new());
    // A note is shown in the box that asked for it.
    if !matches!(intent, Intent::Note) {
        overlay::show(app);
    }

    let opener = app.clone();
    let opening_mode = mode_id.clone();
    let spawned = std::thread::Builder::new()
        .name("fvt-take-start".into())
        .spawn(move || {
            open_take(
                &opener,
                Opening {
                    attempt,
                    pressed_at,
                    mode_id: opening_mode,
                    intent,
                    target_app,
                    settings,
                    engine,
                },
            )
        });
    if let Err(e) = spawned {
        if recorder.release(attempt) {
            pipeline::fail(
                app,
                &mode_id,
                ErrorPayload::with_detail(ErrorKind::MicUnavailable, format!("{e}")),
            );
        }
    }
}

/// Everything [`open_take`] needs from the moment the key was pressed.
struct Opening {
    attempt: u64,
    pressed_at: Instant,
    mode_id: String,
    intent: Intent,
    target_app: focus::TargetApp,
    settings: crate::settings::AppSettings,
    engine: Engine,
}

/// The slow half of starting a take. Runs on its own thread; ends with the take live
/// and the start cue played, or with the reason it could not be.
fn open_take(app: &AppHandle, opening: Opening) {
    let Opening {
        attempt,
        pressed_at,
        mode_id,
        intent,
        target_app,
        settings,
        engine,
    } = opening;
    let recorder = app.state::<Recorder>();

    let (audio_tx, audio_rx) = mpsc::unbounded_channel::<Vec<u8>>();
    let (event_tx, mut event_rx) = mpsc::unbounded_channel::<stt::SttEvent>();
    let pcm = Arc::new(Mutex::new(Vec::<i16>::new()));
    let heard_audio = Arc::new(AtomicBool::new(false));

    let pump_pcm = pcm.clone();
    let pump_heard = heard_audio.clone();
    let pump_audio_tx = audio_tx.clone();

    let salvage = Arc::new(Mutex::new(String::new()));

    // Live transcript preview, and the safety net behind it: what the overlay shows is
    // exactly what `salvage` holds, so anything the user saw can still be recovered.
    let forwarder = {
        let app = app.clone();
        let salvage = salvage.clone();
        tauri::async_runtime::spawn(async move {
            while let Some(event) = event_rx.recv().await {
                match event {
                    stt::SttEvent::Partial(text) => {
                        let _ = app.emit(events::PARTIAL, text);
                    }
                    stt::SttEvent::Final(text) => {
                        if let Ok(mut kept) = salvage.lock() {
                            stt::append_segment(&mut kept, &text);
                        }
                        let _ = app.emit(events::TRANSCRIPT, text);
                    }
                }
            }
        })
    };

    let finalize_timeout = engine.finalize_timeout();
    let stt_task = match engine {
        Engine::Cloud(protocol) => {
            tauri::async_runtime::spawn(stt::run_stream(protocol, audio_rx, event_tx))
        }
        Engine::Local { dir, language } => {
            tauri::async_runtime::spawn(stt::local::run_stream(dir, language, audio_rx, event_tx))
        }
    };

    let (chunk_tx, mut chunk_rx) = mpsc::unbounded_channel::<capture::CaptureChunk>();
    let capture = match capture::start(settings.audio.input_device.clone(), chunk_tx) {
        Ok(handle) => handle,
        Err(e) => {
            stt_task.abort();
            // Silent if it was cancelled meanwhile: nobody is waiting for this one.
            if recorder.release(attempt) {
                pipeline::fail(
                    app,
                    &mode_id,
                    ErrorPayload::with_detail(ErrorKind::MicUnavailable, format!("{e:#}")),
                );
            }
            return;
        }
    };

    {
        let Ok(mut slot) = recorder.active.lock() else {
            stt_task.abort();
            return;
        };
        // Read back from the slot: the filter may have been changed while opening.
        let mode_id = match &*slot {
            Slot::Opening { attempt: a, mode_id } if *a == attempt => mode_id.clone(),
            _ => {
                // Cancelled while opening. Dropping `capture` closes the device again.
                stt_task.abort();
                return;
            }
        };
        *slot = Slot::Recording(ActiveTake {
            capture,
            audio_tx: Some(audio_tx),
            cancelled: Arc::new(AtomicBool::new(false)),
            heard_audio,
            pcm,
            salvage,
            forwarder,
            mode_id: mode_id.clone(),
            intent,
            target_app,
            stt_task,
            finalize_timeout,
        });
        // Still under the lock, so a stop or cancel arriving now reports after this.
        state::emit_status(app, Phase::Recording, &mode_id);
    }
    // Only now is anything being recorded, so only now does the cue invite speech.
    feedback::play(feedback::Cue::Start, settings.audio.feedback_volume);
    log::info!("listening {} ms after the key press", pressed_at.elapsed().as_millis());

    // Pump: capture thread → PCM archive + level meter → provider socket.
    //
    // Spawned only once the take is recorded above, so that if the provider stream dies
    // immediately there is a take for `stop` to end.
    {
        let app = app.clone();
        tauri::async_runtime::spawn(async move {
            let mut since_last_level = 0u8;
            while let Some(chunk) = chunk_rx.recv().await {
                if let Ok(mut buffer) = pump_pcm.lock() {
                    buffer.extend_from_slice(&chunk.pcm16);
                }
                if chunk.peak >= AUDIBLE_PEAK {
                    pump_heard.store(true, Ordering::Relaxed);
                }
                if pump_audio_tx
                    .send(resample::i16_to_le_bytes(&chunk.pcm16))
                    .is_err()
                {
                    // The only way this fails is the provider stream having returned.
                    // Left alone the overlay keeps its timer running over a frozen
                    // meter and the user finds out minutes later, so end the take now
                    // and let `stop` report why the stream actually died.
                    log::warn!("speech stream ended mid-take; stopping");
                    stop(&app);
                    return;
                }
                // Roughly 10 updates/sec is plenty for a meter and keeps IPC quiet.
                since_last_level += 1;
                if since_last_level >= 3 {
                    since_last_level = 0;
                    let _ = app.emit(events::LEVEL, chunk.peak);
                }
            }
        });
    }
}

/// Ends the take and hands the result to the transcript → refine → paste pipeline.
pub fn stop(app: &AppHandle) {
    let mut take = match app.state::<Recorder>().take() {
        Slot::Empty => return,
        // Stopped before the microphone opened: nothing was heard, so there is nothing
        // to transcribe.
        Slot::Opening { mode_id, .. } => {
            abandon(app, &mode_id);
            return;
        }
        Slot::Recording(take) => take,
    };

    take.capture.stop();
    // Closing the channel is the signal that finalizes the provider stream.
    take.audio_tx.take();

    let settings = state::settings_snapshot(app);
    feedback::play(feedback::Cue::Stop, settings.audio.feedback_volume);
    state::emit_status(app, Phase::Transcribing, &take.mode_id);

    // Registered before the task is spawned, so cancelling during transcription can
    // never race a handle that has not been stored yet.
    let (abort_tx, abort_rx) = oneshot::channel();
    if let Ok(mut slot) = app.state::<Recorder>().finalizing.lock() {
        *slot = Some(abort_tx);
    }

    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        // Only an actual send counts as a cancel. The sender is also dropped when a
        // later take replaces it in the slot, and treating that as a cancel would
        // throw away the transcript of a take that was finishing perfectly well.
        let cancelled = async {
            if abort_rx.await.is_err() {
                std::future::pending::<()>().await;
            }
        };
        tokio::pin!(cancelled);

        let streamed = tokio::select! {
            _ = &mut cancelled => {
                take.stt_task.abort();
                log::info!("take abandoned while waiting on the speech provider");
                abandon(&app, &take.mode_id);
                return;
            }
            result = tokio::time::timeout(take.finalize_timeout, &mut take.stt_task) => result,
        };

        // Three ways this can go wrong, and one rule for all of them: if any words were
        // recognised, they get delivered and written to history, with the failure shown
        // afterwards as a warning rather than instead of the text.
        let (transcript, notice) = match streamed {
            Ok(Ok(Ok(outcome))) => (
                outcome.transcript,
                outcome.incomplete.map(|reason| {
                    ErrorPayload::with_detail(ErrorKind::TranscriptionIncomplete, reason)
                }),
            ),
            Ok(Ok(Err(e))) => match drain_then_salvage(&mut take).await {
                Some(text) => (
                    text,
                    Some(ErrorPayload::with_detail(
                        ErrorKind::TranscriptionIncomplete,
                        format!("{e:#}"),
                    )),
                ),
                None => {
                    pipeline::fail(
                        &app,
                        &take.mode_id,
                        ErrorPayload::with_detail(ErrorKind::TranscriptionFailed, format!("{e:#}")),
                    );
                    return;
                }
            },
            Ok(Err(e)) => match drain_then_salvage(&mut take).await {
                Some(text) => (
                    text,
                    Some(ErrorPayload::with_detail(
                        ErrorKind::TranscriptionIncomplete,
                        format!("{e}"),
                    )),
                ),
                None => {
                    pipeline::fail(
                        &app,
                        &take.mode_id,
                        ErrorPayload::with_detail(ErrorKind::TranscriptionFailed, format!("{e}")),
                    );
                    return;
                }
            },
            Err(_elapsed) => {
                take.stt_task.abort();
                let stalled = format!(
                    "the speech provider stopped responding after {}s",
                    take.finalize_timeout.as_secs()
                );
                match drain_then_salvage(&mut take).await {
                    Some(text) => (
                        text,
                        Some(ErrorPayload::with_detail(
                            ErrorKind::TranscriptionIncomplete,
                            stalled,
                        )),
                    ),
                    None => {
                        pipeline::fail(
                            &app,
                            &take.mode_id,
                            ErrorPayload::with_detail(ErrorKind::TranscriptionFailed, stalled),
                        );
                        return;
                    }
                }
            }
        };

        if take.cancelled.load(Ordering::Relaxed) {
            state::emit_status(&app, Phase::Idle, &take.mode_id);
            return;
        }

        let pcm = take
            .pcm
            .lock()
            .map(|buffer| buffer.clone())
            .unwrap_or_default();
        pipeline::finish(
            &app,
            &take.mode_id,
            transcript,
            pcm,
            take.target_app,
            take.heard_audio.load(Ordering::Relaxed),
            take.intent.clone(),
            notice,
        )
        .await;
    });
}

/// How long to let the event forwarder finish before giving up on it. It is draining a
/// channel whose sender has already been dropped, so this is a guard against a hang,
/// not a wait anyone should ever notice.
const SALVAGE_DRAIN: Duration = Duration::from_millis(500);

/// The words a failed take still owes the user, once everything the provider sent has
/// actually been recorded.
///
/// `salvage` is written by the forwarder task, not by the stream task, so reading it the
/// moment the stream ends can miss segments still sitting in the channel — precisely the
/// last ones, which are the ones a cut-short take can least afford to lose. The stream
/// task is gone by the time this is called, so its sender is dropped and the forwarder
/// finishes on its own.
async fn drain_then_salvage(take: &mut ActiveTake) -> Option<String> {
    let _ = tokio::time::timeout(SALVAGE_DRAIN, &mut take.forwarder).await;
    salvaged(take)
}

/// The words a failed take still owes the user, or `None` if it never produced any.
fn salvaged(take: &ActiveTake) -> Option<String> {
    let text = take
        .salvage
        .lock()
        .map(|kept| kept.trim().to_string())
        .unwrap_or_default();
    (!text.is_empty()).then_some(text)
}

/// Aborts the take in flight and discards its audio.
///
/// Works in both halves of a take: while recording, and afterwards while the provider
/// is still being waited on. The second half matters — that is where a dead connection
/// strands the panel, and until this existed the only way out was restarting the app.
pub fn cancel(app: &AppHandle) {
    let recorder = app.state::<Recorder>();

    match recorder.take() {
        Slot::Recording(mut take) => {
            take.cancelled.store(true, Ordering::Relaxed);
            take.capture.stop();
            take.audio_tx.take();
            take.stt_task.abort();
            abandon(app, &take.mode_id);
            return;
        }
        Slot::Opening { mode_id, .. } => {
            abandon(app, &mode_id);
            return;
        }
        Slot::Empty => {}
    }

    // Nothing recording: there may still be a stopped take waiting on the provider.
    // The finalize task owns the state, so it is told to give up and does the rest.
    if let Some(abort) = recorder.finalizing.lock().ok().and_then(|mut s| s.take()) {
        let _ = abort.send(());
    }
}

/// The shared ending of an abandoned take: no text, no error, back to idle.
fn abandon(app: &AppHandle, mode_id: &str) {
    let settings = state::settings_snapshot(app);
    overlay::hide(app);
    feedback::play(feedback::Cue::Cancel, settings.audio.feedback_volume);
    let _ = app.emit(events::PARTIAL, String::new());
    state::emit_status(app, Phase::Idle, mode_id);
}

/// Cycles to the next mode without recording — handy for a "switch mode" hotkey.
pub fn next_mode(app: &AppHandle) {
    let settings = state::settings_snapshot(app);
    if settings.modes.len() < 2 {
        return;
    }
    // Next after the one on screen, which mid-take is the take's own.
    let shown = app
        .state::<Recorder>()
        .current_mode()
        .unwrap_or_else(|| settings.active_mode_id.clone());
    let current = settings
        .modes
        .iter()
        .position(|m| m.id == shown)
        .unwrap_or(0);
    let next = &settings.modes[(current + 1) % settings.modes.len()];
    set_active_mode(app, &next.id.clone());
}

pub fn set_active_mode(app: &AppHandle, mode_id: &str) {
    let state = app.state::<crate::state::AppState>();
    let updated = {
        let Ok(mut settings) = state.settings.lock() else {
            return;
        };
        if settings.mode(mode_id).is_none() {
            return;
        }
        settings.active_mode_id = mode_id.to_string();
        settings.clone()
    };
    if let Err(e) = crate::settings::save(app, &updated) {
        log::warn!("could not persist active mode: {e:#}");
    }
    let _ = app.emit(events::SETTINGS_CHANGED, ());
    // Picking a filter while speaking means "use this one for what I am saying". It used
    // to apply only to the next take, and to announce "idle" in the middle of this one.
    let phase = state::last_phase();
    if phase == Phase::Idle || app.state::<Recorder>().retarget(mode_id) {
        state::emit_status(app, phase, mode_id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn opening(attempt: u64) -> Recorder {
        Recorder {
            active: Mutex::new(Slot::Opening {
                attempt,
                mode_id: "m".into(),
            }),
            ..Default::default()
        }
    }

    /// A second key press while the microphone opens has to count as "stop", not start
    /// a second take on top of the first.
    #[test]
    fn a_take_whose_microphone_is_still_opening_counts_as_recording() {
        let recorder = opening(1);
        assert!(recorder.is_recording());
        assert!(matches!(recorder.take(), Slot::Opening { .. }));
        assert!(!recorder.is_recording());
    }

    #[test]
    fn a_filter_picked_mid_take_applies_to_that_take() {
        let recorder = opening(1);
        assert!(recorder.retarget("other"));
        assert_eq!(recorder.current_mode().as_deref(), Some("other"));
        assert!(matches!(recorder.take(), Slot::Opening { mode_id, .. } if mode_id == "other"));
        assert!(!recorder.retarget("other"));
    }

    #[test]
    fn a_cancelled_attempt_cannot_free_the_take_that_replaced_it() {
        let recorder = opening(2);
        assert!(!recorder.release(1));
        assert!(recorder.is_recording());
        assert!(recorder.release(2));
        assert!(!recorder.is_recording());
    }
}

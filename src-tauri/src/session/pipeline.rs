//! What happens after the microphone stops: optional AI cleanup, delivery into the
//! focused app, and the history record.
//!
//! The guiding rule is that a failure here must never cost the user their words —
//! if cleanup fails we paste the raw transcript, and the history entry is written
//! even when delivery fails, so nothing is ever lost silently.

use crate::audio::feedback;
use crate::history::{self, HistoryEntry};
use crate::overlay;
use crate::refine::{self, RefineRequest};
use crate::settings::{secrets, defaults, OutputAction};
use crate::errors::{ErrorKind, ErrorPayload};
use crate::state::{self, emit_error, events, Phase, TakeResult};
use crate::{audio, inject};
use chrono::Utc;
use tauri::{AppHandle, Emitter};

/// How long a failure stays on screen.
///
/// The overlay is hidden *before* delivery so the paste lands in the app the user was
/// typing in rather than in us — which means anything that goes wrong afterwards would
/// otherwise be announced into an invisible window. The symptom is nasty: an error cue
/// with no message, and then a flash of the stale text at the start of the next take,
/// gone before it can be read.
const ERROR_VISIBLE: std::time::Duration = std::time::Duration::from_secs(6);

/// How long a failure that left words on the panel stays on screen.
///
/// Long enough to read the notice and then reach for the copy button — the panel is
/// the only place those words are visible, and once it goes the only way back to them
/// is the History tab.
const RECOVERED_VISIBLE: std::time::Duration = std::time::Duration::from_secs(15);

/// Surfaces a failure where it can actually be read.
fn show_error(app: &AppHandle, payload: ErrorPayload) {
    let visible = match payload.kind {
        ErrorKind::TranscriptionIncomplete => RECOVERED_VISIBLE,
        _ => ERROR_VISIBLE,
    };
    emit_error(app, payload);
    let shown = overlay::show(app);

    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(visible).await;
        // Only if the panel on screen is still this one. Checking `is_recording` was
        // not enough: a take that has been stopped and is transcribing is not
        // "recording", so a stale timer could blank a live panel mid-take — and the
        // 15s window this now runs for is long enough to cover a whole retry.
        overlay::hide_if_unchanged(&app, shown);
    });
}

/// System prompt for flow C: the spoken words are an instruction about the selected
/// text, not content to type up. Told explicitly that the result is heard, not read —
/// the same "no markdown, no bullet points" rule the read-mode prompts in
/// `settings/defaults.rs` follow, for the same reason.
const FLOW_C_SYSTEM_PROMPT: &str = "Làm theo yêu cầu của người dùng với đoạn văn bản cho sẵn. \
Kết quả sẽ được ĐỌC LÊN — viết thành lời nói tự nhiên, không markdown, không gạch đầu dòng, \
không mở đầu kiểu \"Đây là bản tóm tắt\". Chỉ trả nội dung.";

/// Delivers a finished take.
///
/// `notice` is set when the transcript came back from a stream that broke — the words
/// are still pasted and still written to history, and the warning is shown afterwards
/// so the user knows the tail of what they said may be missing.
pub async fn finish(
    app: &AppHandle,
    mode_id: &str,
    transcript: String,
    pcm: Vec<i16>,
    target_app: crate::focus::TargetApp,
    heard_audio: bool,
    intent: super::Intent,
    notice: Option<ErrorPayload>,
) {
    if let super::Intent::ReadInstruction { selection } = intent {
        finish_read_instruction(app, mode_id, transcript, target_app, selection, notice).await;
        return;
    }
    if let super::Intent::Note = intent {
        finish_note(app, mode_id, transcript, heard_audio, notice);
        return;
    }

    let settings = state::settings_snapshot(app);
    let mode = match settings.mode(mode_id) {
        Some(m) => m.clone(),
        None => settings.active_mode().clone(),
    };

    if transcript.trim().is_empty() {
        if heard_audio {
            // Someone pressed the key and said nothing, or the take was too short to
            // land a word. A quiet no-op, not an error toast.
            overlay::hide(app);
            state::emit_status(app, Phase::Idle, mode_id);
        } else {
            // The microphone opened but never produced a sound: it is muted, the OS
            // privacy switch is off, or the chosen device is not the one being spoken
            // into. Silently closing the panel here is what made this look like the
            // app "just stops after two seconds".
            fail(app, mode_id, ErrorPayload::new(ErrorKind::NoAudioCaptured));
        }
        return;
    }

    let (final_text, ai_failure) = if mode.ai_cleanup {
        state::emit_status(app, Phase::Refining, mode_id);
        match run_filter(&settings, &mode, &transcript).await {
            Ok(text) => (text, None),
            // A filter that fails should degrade the output, never discard it.
            Err(failure) => (transcript.clone(), Some(failure)),
        }
    } else {
        (transcript.clone(), None)
    };

    // Hide the overlay before pasting: it must not be frontmost when the keystroke
    // lands, or the text goes to us instead of the app the user was typing in.
    overlay::hide(app);
    state::emit_status(app, Phase::Pasting, mode_id);

    // Without Accessibility permission the paste keystroke is swallowed by the OS with
    // no error at all, so check first: copying and saying why beats appearing to work
    // while nothing arrives in the target app.
    let wants_paste = matches!(mode.output, OutputAction::Paste);
    let can_paste = inject::can_synthesize_input();
    // A take that began while one of our own windows was frontmost has nowhere to send
    // the text: pressing the paste shortcut would deliver it into ourselves, which from
    // the outside is indistinguishable from the paste silently failing. Copy and say so.
    let has_target = target_app.can_receive_paste();

    let delivered = if wants_paste && can_paste && has_target {
        // Hand focus back to where the text belongs. Needed whenever anything of ours
        // took focus during the take — most obviously the overlay's Stop button.
        crate::focus::restore_and_settle(target_app);
        inject::paste(app, &final_text)
    } else {
        inject::copy(app, &final_text)
    };

    let _ = app.emit(
        events::RESULT,
        TakeResult {
            mode_id: mode_id.to_string(),
            raw: transcript.clone(),
            text: final_text.clone(),
            ai: mode.ai_cleanup && ai_failure.is_none(),
            pasted: delivered.is_ok() && wants_paste && can_paste && has_target,
            note: false,
        },
    );

    // A broken stream outranks the delivery result: the text landed, but it is the
    // "there may be more you said" warning the user needs to see — on a panel that
    // still has the recovered words on it, next to the button that copies them.
    if let Some(notice) = notice {
        record_history(app, &settings, &mode, &transcript, &final_text, &pcm);
        // Idle before the notice, for the same reason `fail` does it in that order.
        state::emit_status(app, Phase::Idle, mode_id);
        match delivered {
            // Two things went wrong at once. Being told the take was cut short is no
            // use to someone who did not receive any of it, so the delivery failure is
            // the one that gets the screen.
            Err(e) => show_error(
                app,
                ErrorPayload::with_detail(ErrorKind::DeliveryFailed, format!("{e:#}")),
            ),
            Ok(()) => show_error(app, notice),
        }
        feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
        return;
    }

    match delivered {
        Ok(()) if wants_paste && !can_paste => {
            show_error(app, ErrorPayload::new(ErrorKind::NeedsAccessibility));
            feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
        }
        // Our own window is in front and shows the result itself, so this is a take that
        // worked: no warning over the top of it, no error cue.
        Ok(()) if wants_paste && !has_target && ai_failure.is_none() => {
            feedback::play(feedback::Cue::Done, settings.audio.feedback_volume);
        }
        // The words arrived, but not the way they were asked for. Said on the panel, and
        // after the paste: reported any earlier it went up on a panel about to be hidden,
        // and a filter with a dead key looked like one that was simply ignored.
        Ok(()) if ai_failure.is_some() => {
            if let Some(failure) = ai_failure {
                show_error(app, failure);
            }
            feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
        }
        Ok(()) => feedback::play(feedback::Cue::Done, settings.audio.feedback_volume),
        Err(e) => {
            show_error(
                app,
                ErrorPayload::with_detail(ErrorKind::DeliveryFailed, format!("{e:#}")),
            );
            feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
        }
    }

    record_history(app, &settings, &mode, &transcript, &final_text, &pcm);
    state::emit_status(app, Phase::Idle, mode_id);
}

/// Flow C: the spoken words (`instruction`) are a request about `selection`, captured
/// before the take started. The overlay closes like any other take — the result goes
/// to the read-aloud player, never to a paste.
async fn finish_read_instruction(
    app: &AppHandle,
    mode_id: &str,
    instruction: String,
    target_app: crate::focus::TargetApp,
    selection: String,
    notice: Option<ErrorPayload>,
) {
    overlay::hide(app);
    state::emit_status(app, Phase::Idle, mode_id);

    // A dictation that lost its tail can be pasted and fixed by hand. This cannot: the
    // words are an instruction that is about to be carried out and read aloud, so half
    // of "dịch sang tiếng Anh rồi tóm tắt lại" is a different request — one the user
    // never made, answered confidently, out loud. Stop and say why, for the same reason
    // the failed-cleanup path below stops instead of reading the whole selection.
    if let Some(notice) = notice {
        crate::read::fail(app, target_app, notice);
        return;
    }

    // Pressed the key, said nothing, pressed it again: treated as "just read the
    // selection", not an error — see plan.md's flow-C spec.
    if instruction.trim().is_empty() {
        crate::read::speak_from_flow_c(app, selection, target_app);
        return;
    }

    let settings = state::settings_snapshot(app);
    let llm = settings.llm.clone();
    let api_key = defaults::preset(&llm.preset)
        .filter(|p| p.needs_key)
        .and_then(|p| secrets::get_key(p.secret_key));

    if defaults::preset(&llm.preset).map(|p| p.needs_key).unwrap_or(true) && api_key.is_none() {
        crate::read::fail(
            app,
            target_app,
            ErrorPayload::with_detail(ErrorKind::NoLlmKey, llm.preset.clone()),
        );
        return;
    }

    let request = RefineRequest {
        system_prompt: FLOW_C_SYSTEM_PROMPT.into(),
        transcript: build_flow_c_prompt(&instruction, &selection),
        llm,
        api_key,
    };

    // Unlike dictation's cleanup pass, a failure here stops instead of falling back —
    // reading the whole 10-minute selection verbatim when the user asked for a summary
    // is worse than a clear error. See plan.md phase-07 §"Điểm mấu chốt".
    match refine::refine(request).await {
        Ok(text) if !text.trim().is_empty() => crate::read::speak_from_flow_c(app, text, target_app),
        Ok(_) => crate::read::fail(app, target_app, ErrorPayload::new(ErrorKind::CleanupFailed)),
        Err(e) => crate::read::fail(
            app,
            target_app,
            ErrorPayload::with_detail(ErrorKind::CleanupFailed, format!("{e:#}")),
        ),
    }
}

/// Hands a note's words back to the text box that asked for them.
fn finish_note(
    app: &AppHandle,
    mode_id: &str,
    transcript: String,
    heard_audio: bool,
    notice: Option<ErrorPayload>,
) {
    if transcript.trim().is_empty() && !heard_audio {
        fail(app, mode_id, ErrorPayload::new(ErrorKind::NoAudioCaptured));
        return;
    }
    let _ = app.emit(
        events::RESULT,
        TakeResult {
            mode_id: mode_id.to_string(),
            raw: transcript.clone(),
            text: transcript,
            ai: false,
            pasted: false,
            note: true,
        },
    );
    state::emit_status(app, Phase::Idle, mode_id);
    if let Some(notice) = notice {
        show_error(app, notice);
    }
}

/// Runs the take through its filter, or says why it could not be.
async fn run_filter(
    settings: &crate::settings::AppSettings,
    mode: &crate::settings::Mode,
    transcript: &str,
) -> Result<String, ErrorPayload> {
    let llm = settings.llm_for(mode);
    let preset = llm.preset.clone();
    match refine::apply_prompt(llm, &mode.prompt, transcript).await {
        Ok(text) => Ok(text),
        Err(refine::ApplyError::NoKey) => {
            Err(ErrorPayload::with_detail(ErrorKind::NoLlmKey, preset))
        }
        Err(refine::ApplyError::Failed(e)) => Err(ErrorPayload::with_detail(
            ErrorKind::CleanupFailed,
            format!("{e:#}"),
        )),
    }
}

fn record_history(
    app: &AppHandle,
    settings: &crate::settings::AppSettings,
    mode: &crate::settings::Mode,
    raw_text: &str,
    final_text: &str,
    pcm: &[i16],
) {
    if !settings.history.enabled {
        return;
    }

    let id = uuid::Uuid::new_v4().to_string();
    let audio_path = if settings.history.keep_audio && !pcm.is_empty() {
        history::audio_dir(app)
            .map(|dir| dir.join(format!("{id}.wav")))
            .and_then(|path| audio::write_wav(&path, pcm).map(|()| path))
            .map_err(|e| log::warn!("could not save recording: {e:#}"))
            .ok()
            .map(|path| path.to_string_lossy().to_string())
    } else {
        None
    };

    let entry = HistoryEntry {
        id,
        created_at: Utc::now(),
        mode_id: mode.id.clone(),
        mode_name: mode.name.clone(),
        raw_text: raw_text.to_string(),
        final_text: final_text.to_string(),
        duration_secs: audio::duration_secs(pcm),
        stt_provider: format!("{:?}", settings.stt.provider),
        audio_path,
    };

    match history::append(app, entry, &settings.history) {
        Ok(()) => {
            let _ = app.emit(events::HISTORY_CHANGED, ());
        }
        Err(e) => log::warn!("could not write history: {e:#}"),
    }
}

/// Shared failure path: surface the message, play the error cue, return to idle.
pub fn fail(app: &AppHandle, mode_id: &str, payload: ErrorPayload) {
    let settings = state::settings_snapshot(app);
    // Idle first: the overlay renders the error only once it is no longer showing a
    // take in progress, and `show_error` is what decides when the panel goes away.
    state::emit_status(app, Phase::Idle, mode_id);
    show_error(app, payload);
    feedback::play(feedback::Cue::Error, settings.audio.feedback_volume);
}

/// Builds flow C's user message: the spoken instruction plus the text it applies to,
/// pulled out as a pure function so getting this wrong (and the LLM answering the
/// wrong question with no one noticing) is caught by a test rather than by ear.
fn build_flow_c_prompt(instruction: &str, selection: &str) -> String {
    format!("YÊU CẦU: {instruction}\n---\nVĂN BẢN: {selection}")
}

#[cfg(test)]
mod flow_c_tests {
    use super::build_flow_c_prompt;

    #[test]
    fn puts_the_instruction_before_the_source_text_with_clear_labels() {
        let prompt = build_flow_c_prompt("tóm tắt rồi đọc cho tôi nghe", "nội dung dài ở đây");
        assert!(prompt.starts_with("YÊU CẦU: tóm tắt rồi đọc cho tôi nghe"));
        assert!(prompt.contains("VĂN BẢN: nội dung dài ở đây"));
        // The instruction has to come first, or "VĂN BẢN" could itself contain the
        // literal string "YÊU CẦU:" and be mistaken for the start of one.
        assert!(prompt.find("YÊU CẦU").unwrap() < prompt.find("VĂN BẢN").unwrap());
    }
}

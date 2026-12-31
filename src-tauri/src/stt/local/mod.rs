//! On-device recognition with TinyASR (Dmytro Karaush, Apache-2.0,
//! <https://github.com/dkaraush/tinyasr>). No key, and audio never leaves the machine.

pub mod catalogue;
pub mod store;

use super::{append_segment, SttEvent, StreamOutcome};
use anyhow::{anyhow, Context, Result};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tinyasr::{Event, Files, Models, Options, Session, Word};
use tokio::sync::mpsc::{UnboundedReceiver, UnboundedSender};

/// How long an idle model stays in memory (about 150 MB) before it is released.
const KEEP_LOADED: Duration = Duration::from_secs(300);
/// More threads than this buys little and takes the machine away from the user.
const MAX_THREADS: usize = 4;

/// The one loaded model, keyed by its file name.
static LOADED: Mutex<Option<(&'static str, Arc<Models>)>> = Mutex::new(None);
/// Bumped on every use, so an older unload timer knows it has been overtaken.
static USES: AtomicU64 = AtomicU64::new(0);

fn cores() -> usize {
    std::thread::available_parallelism().map_or(1, |n| n.get())
}

fn load(dir: &Path, language: &str) -> Result<Arc<Models>> {
    USES.fetch_add(1, Ordering::Relaxed);
    let [model, vad] = store::files_for(language)?;
    let mut slot = LOADED.lock().map_err(|_| anyhow!("model cache poisoned"))?;
    if let Some((name, models)) = slot.as_ref() {
        if *name == model.name {
            return Ok(models.clone());
        }
    }
    // Release the previous language first: two models at once doubles the memory.
    *slot = None;
    let asr = store::read_verified(dir, model)?;
    let vad = store::read_verified(dir, vad)?;
    let mut models = Models::load(Files { asr: &asr, vad: &vad })
        .map_err(|e| anyhow!(e))
        .context("loading the on-device model")?;
    models.set_threads(cores().min(MAX_THREADS));
    let models = Arc::new(models);
    *slot = Some((model.name, models.clone()));
    Ok(models)
}

fn unload_later() {
    let used = USES.load(Ordering::Relaxed);
    std::thread::spawn(move || {
        std::thread::sleep(KEEP_LOADED);
        if USES.load(Ordering::Relaxed) == used {
            if let Ok(mut slot) = LOADED.lock() {
                *slot = None;
            }
        }
    });
}

fn join(words: &[Word]) -> String {
    let mut text = String::new();
    for word in words {
        if !text.is_empty() && !word.join {
            text.push(' ');
        }
        text.push_str(&word.text);
    }
    text
}

fn forward(found: Vec<Event>, transcript: &mut String, events: &UnboundedSender<SttEvent>) {
    for event in found {
        match event {
            Event::Commit(words) => {
                let text = join(&words);
                if !text.is_empty() {
                    append_segment(transcript, &text);
                    let _ = events.send(SttEvent::Final(text));
                }
            }
            Event::Partial { mut open, tail } => {
                open.extend(tail);
                let _ = events.send(SttEvent::Partial(join(&open)));
            }
            // Only sent when a paragraph model is bound, which it is not here.
            Event::Replace(_) | Event::Eou { .. } => {}
        }
    }
}

/// Sets the flag when the awaiting side goes away, since a blocking thread cannot
/// be aborted from outside.
struct StopOnDrop(Arc<AtomicBool>);

impl Drop for StopOnDrop {
    fn drop(&mut self) {
        self.0.store(true, Ordering::Relaxed);
    }
}

/// The on-device counterpart of [`super::run_stream`]: 16 kHz mono PCM16 in,
/// transcript events out, resolving once the sender is dropped.
pub async fn run_stream(
    dir: PathBuf,
    language: String,
    mut audio_rx: UnboundedReceiver<Vec<u8>>,
    events: UnboundedSender<SttEvent>,
) -> Result<StreamOutcome> {
    let abandoned = Arc::new(AtomicBool::new(false));
    let _guard = StopOnDrop(abandoned.clone());

    tokio::task::spawn_blocking(move || {
        // Audio queues in the channel while the model loads, so nothing is lost.
        let models = load(&dir, &language)?;
        let options = Options {
            low_cpu: cores() <= MAX_THREADS,
            ..Options::default()
        };
        let code = language.split(['-', '_']).next().unwrap_or_default();
        let mut session = Session::new(&models, code, options).map_err(|e| anyhow!(e))?;

        let mut transcript = String::new();
        while let Some(bytes) = audio_rx.blocking_recv() {
            if abandoned.load(Ordering::Relaxed) {
                break;
            }
            let samples: Vec<f32> = bytes
                .chunks_exact(2)
                .map(|b| f32::from(i16::from_le_bytes([b[0], b[1]])) / 32768.0)
                .collect();
            forward(session.push(&samples), &mut transcript, &events);
        }
        if !abandoned.load(Ordering::Relaxed) {
            forward(session.finish(), &mut transcript, &events);
        }
        unload_later();
        Ok(StreamOutcome {
            transcript,
            incomplete: None,
        })
    })
    .await
    .context("on-device recognition stopped unexpectedly")?
}

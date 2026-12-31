//! On-device recognition end to end: downloads the pinned Vietnamese model, then
//! dictates a recording at microphone speed. Needs the network, so it is ignored
//! by default:
//!
//! ```sh
//! TOCKY_TEST_WAVS=a.wav,b.wav TOCKY_TEST_MODELS=/tmp/models \
//!     cargo test --test local_recognition -- --ignored --nocapture
//! ```
//!
//! The recordings must be 16 kHz mono PCM16.

use std::path::PathBuf;
use std::time::{Duration, Instant};
use tockyvoice_lib::stt::local::{run_stream, store};
use tokio::sync::mpsc;

#[tokio::test]
#[ignore = "downloads a 39 MB model and needs recordings"]
async fn dictates_recordings_on_device() {
    let dir = PathBuf::from(std::env::var("TOCKY_TEST_MODELS").expect("TOCKY_TEST_MODELS"));
    let wavs = std::env::var("TOCKY_TEST_WAVS").expect("TOCKY_TEST_WAVS");
    std::fs::create_dir_all(&dir).expect("model dir");
    store::download(&dir, "vi", |_, _| {}).await.expect("download");
    assert!(store::is_installed(&dir, "vi"));

    for wav in wavs.split(',') {
        let mut reader = hound::WavReader::open(wav).expect("wav");
        assert_eq!(reader.spec().sample_rate, 16_000);
        let pcm: Vec<i16> = reader.samples().collect::<Result<_, _>>().expect("samples");

        let (audio_tx, audio_rx) = mpsc::unbounded_channel();
        let (event_tx, _events) = mpsc::unbounded_channel();
        let take = tokio::spawn(run_stream(dir.clone(), "vi".into(), audio_rx, event_tx));
        for chunk in pcm.chunks(1600) {
            let bytes = chunk.iter().flat_map(|s| s.to_le_bytes()).collect();
            audio_tx.send(bytes).expect("recognizer gave up");
            tokio::time::sleep(Duration::from_millis(100)).await;
        }
        let released = Instant::now();
        drop(audio_tx);
        let outcome = take.await.expect("join").expect("recognition");
        println!(
            "{wav}: {:.1}s audio, {:.1}s after release: {}",
            pcm.len() as f32 / 16_000.0,
            released.elapsed().as_secs_f32(),
            outcome.transcript
        );
        assert!(!outcome.transcript.is_empty());
    }
}

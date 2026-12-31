//! Model files on disk: downloaded once, checked against their pinned SHA-256 both
//! when they arrive and every time they are loaded.

use super::catalogue::{self, ModelFile};
use anyhow::{anyhow, Context, Result};
use sha2::{Digest, Sha256};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Manager};

const BASE_URL: &str = "https://huggingface.co/TelegramMessenger/TinyASR/resolve";
const CONNECT_TIMEOUT: Duration = Duration::from_secs(20);
/// Longest silence tolerated mid-download. A total timeout would punish slow links.
const STALL_TIMEOUT: Duration = Duration::from_secs(60);

pub fn dir(app: &AppHandle) -> Result<PathBuf> {
    let dir = app
        .path()
        .app_data_dir()
        .context("no app data directory")?
        .join("models")
        .join("tinyasr")
        .join(&catalogue::REVISION[..8]);
    std::fs::create_dir_all(&dir).context("creating the model directory")?;
    Ok(dir)
}

/// The files a language needs: its recognizer and the voice detector.
pub fn files_for(language: &str) -> Result<[&'static ModelFile; 2]> {
    let model = catalogue::model_for(language)
        .ok_or_else(|| anyhow!("on-device recognition has no model for \"{language}\""))?;
    Ok([model, &catalogue::VAD])
}

/// Cheap presence check for the UI. The hash is verified at load time.
pub fn is_installed(dir: &Path, language: &str) -> bool {
    files_for(language).is_ok_and(|files| files.iter().all(|f| has_file(dir, f)))
}

fn has_file(dir: &Path, file: &ModelFile) -> bool {
    std::fs::metadata(dir.join(file.name)).is_ok_and(|m| m.len() == file.bytes)
}

fn hex(digest: &[u8]) -> String {
    digest.iter().map(|b| format!("{b:02x}")).collect()
}

/// Reads a model file, refuses it unless the hash matches, and unpacks it.
pub fn read_verified(dir: &Path, file: &ModelFile) -> Result<Vec<u8>> {
    let path = dir.join(file.name);
    let packed = std::fs::read(&path).with_context(|| format!("reading {}", file.name))?;
    if hex(&Sha256::digest(&packed)) != file.sha256 {
        // Removed so the settings screen offers the download again.
        let _ = std::fs::remove_file(&path);
        return Err(anyhow!("{} is damaged; download the model again", file.name));
    }
    let mut unpacked = Vec::new();
    flate2::read::GzDecoder::new(packed.as_slice())
        .read_to_end(&mut unpacked)
        .with_context(|| format!("unpacking {}", file.name))?;
    Ok(unpacked)
}

/// Downloads whatever the language is missing, reporting `(done, total)` bytes.
pub async fn download(dir: &Path, language: &str, progress: impl Fn(u64, u64)) -> Result<()> {
    let missing: Vec<_> = files_for(language)?
        .into_iter()
        .filter(|f| !has_file(dir, f))
        .collect();
    let total = missing.iter().map(|f| f.bytes).sum();
    let client = reqwest::Client::builder()
        .connect_timeout(CONNECT_TIMEOUT)
        .build()
        .context("building http client")?;

    let mut done = 0u64;
    for file in missing {
        // Written beside the target and renamed only once verified, so an
        // interrupted download can never be mistaken for a model.
        let part = dir.join(format!("{}.part", file.name));
        let url = format!("{BASE_URL}/{}/models/{}", catalogue::REVISION, file.name);
        let mut response = client
            .get(url)
            .send()
            .await
            .and_then(|r| r.error_for_status())
            .with_context(|| format!("downloading {}", file.name))?;
        let mut out = std::fs::File::create(&part).context("creating the model file")?;
        let mut hasher = Sha256::new();
        while let Some(chunk) = tokio::time::timeout(STALL_TIMEOUT, response.chunk())
            .await
            .map_err(|_| anyhow!("the download stalled"))?
            .context("downloading the model")?
        {
            hasher.update(&chunk);
            out.write_all(&chunk).context("saving the model")?;
            done += chunk.len() as u64;
            progress(done.min(total), total);
        }
        drop(out);
        if hex(&hasher.finalize()) != file.sha256 {
            let _ = std::fs::remove_file(&part);
            return Err(anyhow!("{} did not match its expected SHA-256", file.name));
        }
        std::fs::rename(&part, dir.join(file.name)).context("saving the model")?;
    }
    Ok(())
}

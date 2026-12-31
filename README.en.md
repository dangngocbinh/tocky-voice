# Tocky Voice · High-accuracy voice typing

**English** · [Tiếng Việt](README.md)

### Don't type. Just talk.

Press one key anywhere on your computer, talk, press it again, and the text lands in
whatever app you were typing in — transcribed by a realtime speech API and optionally
cleaned up by an LLM first.

Free and open source. You bring your own API keys, so there is no subscription and no
middleman: your audio goes from your machine straight to the provider you chose.

Built with Tauri v2 (Rust core + React UI). Interface in **English and Tiếng Việt**.

<p align="center">
  <img src="brand/screenshots/overlay.png" width="640" alt="The overlay showing a live level meter and text being transcribed">
</p>

<p align="center"><em>The overlay while you talk. White text is committed, grey is the interim guess.</em></p>


---

## Install

### Option 1 — Download and run (no tools needed)

Go to the **[download page](https://dangngocbinh.github.io/tocky-voice/)** — it detects
your OS and points straight at the right file. To pick between versions yourself, use
the [Releases page](../../releases/latest):

| System | File | Then |
| --- | --- | --- |
| macOS, Apple Silicon (M1–M4) | `..._aarch64.dmg` | Open the .dmg, drag the app to Applications |
| macOS, Intel | `..._x64.dmg` | Same |
| Windows 10/11 | `..._x64-setup.exe` or `..._x64_en-US.msi` | Run it |
| Linux | `..._amd64.AppImage` | `chmod +x` the file, then run it |
| Linux (Debian/Ubuntu) | `..._amd64.deb` | `sudo dpkg -i <file>.deb` |

The Releases page also carries `latest.json`, `.app.tar.gz`, `.nsis.zip`, `.AppImage.tar.gz`
and `.sig` files — those feed the in-app updater (see [Updates](#updates) below), not
something you download yourself. Ignore them.

**The app is not signed with a paid developer certificate**, so each OS will warn you the
first time. That is expected for open-source software, and here is how to get past it:

- **macOS** — right-click the app → **Open** → **Open**. (Double-clicking will just refuse.)
- **Windows** — SmartScreen shows a blue box → **More info** → **Run anyway**.

> **macOS says "Tocky Voice is damaged and can't be opened, move to Trash"?** It's not
> actually damaged — recent macOS versions apply a stricter quarantine flag to unsigned
> apps downloaded through a browser, so right-click → Open isn't enough. Open **Terminal**,
> type `xattr -cr "` (trailing quote, since the app name has a space in it), drag the app
> from Finder into the Terminal window to fill in the path, type `"` to close the quote,
> then press Enter:
> ```sh
> xattr -cr "/Applications/Tocky Voice.app"
> ```
> Then open the app normally.

### Option 2 — Let a coding agent install it

Paste this into Claude Code, Cursor, Codex, or any agent with shell access:

```
Clone https://github.com/dangngocbinh/tocky-voice and build it for my machine.

  git clone https://github.com/dangngocbinh/tocky-voice
  cd tocky-voice
  pnpm install
  pnpm tauri build

Prerequisites: Node 20+, pnpm, and the Rust toolchain (https://rustup.rs).
On Ubuntu/Debian also:
  sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev \
                   libasound2-dev patchelf build-essential libxdo-dev libssl-dev

The installer lands in src-tauri/target/release/bundle/. Install it, launch the app,
and follow the 4-step setup it shows on first run.
```

> Replace `dangngocbinh` with the actual GitHub owner if you forked or renamed the repo.

### Option 3 — Build it yourself

```sh
pnpm install
pnpm tauri build          # installers in src-tauri/target/release/bundle/
```

---

## First run

The app walks you through setup in four steps, and you can re-run it any time from
**Settings → Run setup again**:

1. **Language** — English or Tiếng Việt (or follow your system).
2. **Speech service** — pick one and paste a free API key. The app does nothing without this.
3. **Permission** (macOS only) — see below.
4. **Try it** — say a sentence and watch the words appear, then go use it for real.

### On-device or Soniox?

- **On-device (default):** free, offline once the model is downloaded, audio stays on your
  machine. Good for short sentences. Uses [TinyASR](https://github.com/dkaraush/tinyasr) by
  Dmytro Karaush (Apache 2.0), about 150 MB of memory while dictating.
- **Soniox (recommended when accuracy matters):** long meetings, many English words and
  proper names. Also lighter on your computer, since recognition runs on Soniox's servers.

### Getting a speech key

| Provider | Free credit | Streaming price | Pick it when |
| --- | --- | --- | --- |
| **Deepgram** — *start here* | **$200, no card** (~690 hours) | ~$0.29/hour | You want to be up and running without spending anything |
| **Soniox** — *best for Vietnamese* | None | **$0.12/hour — cheapest** | You mix Vietnamese and English in one sentence |
| AssemblyAI | $50, no card | $0.15/hour | You mostly speak English (no Vietnamese in streaming yet) |

Soniox is the most accurate but bills from the first minute — and is the cheapest per
hour in exchange. Deepgram's $200 makes it the sensible place to start; switch to Soniox
once mixed Vietnamese-English sentences start coming out wrong. Changing provider takes
seconds in Settings.

Sign-up links are built into the app, next to the empty key field.

### macOS: Accessibility permission

macOS blocks one app from typing into another unless you allow it. Without this
permission your words reach the clipboard but never land in the app you are writing in.

**System Settings → Privacy & Security → Accessibility** → switch on *Tocky Voice*.

> **Already switched on but the app still says it is missing?** macOS ties the permission
> to the exact copy of the app it was granted to, so a rebuilt or updated app needs it
> again — and the old switch keeps showing as *on*, which is misleading. Select the row,
> click **−**, then **+** and add the app back. Toggling it off and on does not work.

---

## Using it

Press the hotkey in any app, talk, press it again. The text is pasted where your cursor is.

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Start / stop | `⌘/` | `Control+Alt+D` |
| Cancel the take | `Control+Alt+X` | `Control+Shift+X` |
| Next mode | `Control+Alt+M` | `Control+Shift+M` |

There is one way in: press once to record, press again to paste. No hold-to-talk mode.

All of these are configurable in **Settings → Shortcuts**.

### Modes

A mode is a prompt plus a delivery rule, so the same voice input can become different
things. Four ship by default, and you can add your own with a dedicated hotkey each:

- **Raw** — no AI, paste the transcript immediately (fastest, ~0 extra latency). This is
  the default: a fresh install works straight away, with no AI key at all.
- **Clean** — fix spelling, punctuation and filler words; keep English technical terms intact
- **Prompt** — rewrite into a structured request for a coding agent
- **Email** — rewrite as a formal message

### AI cleanup (optional)

Anthropic Claude, OpenAI, Google Gemini, DeepSeek, Qwen, Moonshot Kimi, Zhipu GLM,
MiniMax, Groq, xAI, OpenRouter, local Ollama, or any OpenAI-compatible endpoint. The model
list is fetched live from whichever provider you pick, so a model released today is
selectable today.

Measured on the *Clean* mode, Vietnamese with English terms:

| Provider / model | Time |
| --- | --- |
| DeepSeek `deepseek-v4-flash` | ~1.1 s |
| OpenAI `gpt-4.1-mini` | ~1.7 s |

If a provider is slow, check whether the model is a *reasoning* model: those spend seconds
producing hidden reasoning nobody reads before answering. DeepSeek V4 went from 10.8 s to
1.9 s once that was switched off, which the app now does for you.

---

## Read selected text aloud

The other direction: instead of speaking to get text, highlight text to hear it. Off by
default — turn it on from the **Read aloud** tab in Settings; until then no hotkey is
claimed and no window is created.

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Read the highlighted text | `⌘⇧/` | `Control+Shift+R` |
| Give a spoken instruction | `⌘⇧.` | `Control+Shift+K` |

Four built-in read modes — **verbatim**, **summary**, **plain-language explanation**,
**translate to Vietnamese** — each can have its own hotkey, the same way dictation modes
work. **Spoken instructions** work differently: highlight text, press `⌘⇧.`, say what you
want out loud ("summarize this and read it to me"), press again — the AI follows that
exact instruction and reads the result back.

| Provider | Price / 2000-word article | Needs a new key? |
| --- | --- | --- |
| **Soniox** (default) | ~$0.017 | No — reuses your speech-recognition key |
| Google Gemini | ~$0.02–0.04 | No — reuses your AI-cleanup key |
| OpenAI | ~$0.03 | No — reuses your AI-cleanup key |
| ElevenLabs | ~$0.30–0.60 (best voice quality) | Yes |

A small floating bar appears on screen while reading — pause, stop, drag it anywhere,
it remembers where you left it. Pressing a dictation key while reading is in progress
**stops the read session first, then starts recording** — the two never run at once.

**Where the data goes:** highlighted text is sent to the AI provider (if a mode with an
AI pass is selected) and to whichever text-to-speech provider is chosen above — nowhere
else. No read-aloud history is kept.

---

## The app

| | |
| --- | --- |
| <img src="brand/screenshots/providers.png" alt="Choosing a speech provider"> | <img src="brand/screenshots/modes.png" alt="Editing modes"> |
| **Providers** — badges say which is best for Vietnamese and which is free to start on | **Modes** — each one is a prompt for the AI plus its own hotkey |
| <img src="brand/screenshots/about.png" alt="The About tab"> | |
| **About** — sign-up links straight to each provider | |

---

## Updates

The running version shows in the **About** tab. Tocky Voice checks GitHub for a newer
release once per launch (turn it off in **Settings → Check for updates automatically**), and
you can check by hand any time with **Check for updates** in About.

- **Windows, Linux (AppImage build)** — click **Update and restart** and it downloads,
  installs, and relaunches on its own.
- **macOS** — the button reads **Download the update ↗** and opens the Releases page instead.
  The app isn't code-signed, so replacing the `.app` in place would break the Accessibility
  permission while the switch keeps showing it as granted — the same root cause as the note
  under [Accessibility permission](#macos-accessibility-permission) above — so macOS gets the
  safer, manual path.

`v0.1.0` (before this feature existed) can't auto-update — download it by hand once; every
release after that can update from the one before it.

---

## Platform support

The app is developed and used daily on macOS. CI compiles and tests all three platforms on
every push, but **Windows and Linux have not been through hands-on testing yet** — treat
them as beta and please report what breaks.

| | macOS | Windows | Linux |
| --- | --- | --- | --- |
| Dictate → paste | ✅ | ✅ built, untested | ⚠️ runs; clipboard caveat below |
| Global hotkeys | ✅ | ✅ built, untested | ✅ on GNOME; see the Wayland note |
| Return focus to the exact app you started from | ✅ | not implemented — hiding the overlay restores focus in practice | same |
| Key file permissions | `0600` | inherits the per-user AppData ACL | `0600` |

**Linux — hotkeys on Wayland.** Wayland lets no application grab a global key, and the
registration call succeeds anyway: it really does succeed, and the key never arrives. That
is the trap — every log line says the hotkey is bound, and pressing it does nothing.

So on **GNOME Wayland** the app stops grabbing keys and **writes its shortcuts into GNOME's
own keyboard settings** (`Settings → Keyboard → Custom Shortcuts`) instead, each one calling
this same binary with a flag (`tockyvoice --toggle`); that second launch is relayed to the
running app. The app's own settings screen stays the only place you edit shortcuts — GNOME
is merely where they are kept. On a Wayland desktop that is **not** GNOME (KDE, Sway…) the
app does not know where to write them, so the settings screen prints the exact command line
for each shortcut to bind by hand in your desktop's keyboard settings.

Three things the settings screen now answers, because "the shortcut does nothing and says
nothing" is the hardest failure to diagnose:

- **Conflicts** — the app reads every shortcut GNOME currently holds. Press a combination
  the desktop already uses and it says so, and names the owner, instead of letting you save
  a key that would never once fire.
- **A test button** — press "Test a shortcut", then press your combination: the app reports
  whether the key reached it, and records or reads nothing while testing.
- **Suggestions** — the "Suggest" button offers combinations verified to be free on this
  very machine.

**Linux — the "Allow Remote Interaction" dialog on every paste.** Since GNOME 45 Xwayland
runs with `-enable-ei-portal`, so an X11 client synthesizing input through XTEST makes
Xwayland request permission from the portal on its behalf. Xwayland requests **without
`persist_mode`**, which leaves the desktop nothing it is allowed to remember — so the
dialog comes back on every single paste.

The app therefore stops pasting through XTEST. It opens its own **Remote Desktop portal**
session with `persist_mode`, takes the *restore token* the portal hands back, and stores it
at `<config dir>/portal-restore-token` with `0600` permissions. The dialog appears **once**
after install — switch on "Allow Remote Interaction", press Share — and never again, across
restarts included. If the portal fails or the request is declined, the app falls back to
XTEST so the text still lands.

`Ctrl+V` is sent as a **keysym** rather than a physical keycode, so a non-QWERTY layout
pastes correctly. And without XTEST in the path, the paste reaches native Wayland windows
too — XTEST only ever reached X11/XWayland ones. The clipboard itself still falls back to
X11, because the compositor does not implement `wlr-data-control`.

---

## Where your API keys are kept

By default in `credentials.json` — mode `0600`, inside a `0700` data directory, so no other
account on the machine can read it. Never in `settings.json`, and the UI can only ask
*whether* a key exists; there is no command that reads one back.

**Settings → Providers** can switch this to the OS keychain (Keychain / Credential Manager /
Secret Service), which is stronger because the OS then authorises this exact binary. Turn it
on **once you are running a code-signed build**. On an unsigned macOS build the keychain
re-prompts for your *login password* on every read — a tool that keeps asking for your
account password is training you for a phishing attack, which is why it is not the default.
Switching either way migrates existing keys automatically.

## Data on disk

macOS: `~/Library/Application Support/pro.mecode.tockyvoice/`
Windows: `%APPDATA%\pro.mecode.tockyvoice\`
Linux: `~/.config/pro.mecode.tockyvoice/`

- `settings.json` — everything except credentials
- `credentials.json` — API keys, owner-only
- `history.json` — raw transcript + polished text per dictation
- `recordings/` — the WAV for each take, pruned by the retention setting

Nothing is sent anywhere except the speech provider and the LLM provider you configured.
There is no telemetry.

---

## How it works

```
hotkey ─▶ mic capture (cpal, 16 kHz mono) ─▶ WebSocket to STT provider ─▶ transcript
                     │                                                       │
                     └─▶ floating overlay: level meter + live text           ▼
                                                              AI cleanup (per-mode prompt)
                                                                             │
                                                                             ▼
                                                        clipboard + ⌘V into the focused app
```

The overlay never takes keyboard focus. That is the whole trick: the app you were typing in
stays frontmost, so the synthesized paste keystroke goes there and not to us.

## Development

```sh
pnpm install
pnpm tauri dev                             # hot reload
pnpm tauri build --debug --bundles app     # a .app you can grant permissions to
```

Permissions are tied to the binary's path and signature, so use the bundled app for
anything involving the microphone or pasting — a bare `cargo run` binary will be denied.

> Running the app **from a terminal on macOS gives a misleading result**: a process started
> from a terminal inherits the terminal's Accessibility trust, so it reports the permission
> as granted when the same bundle opened from the Dock does not. Always verify from the Dock.

## Tests

```sh
cd src-tauri
cargo test --lib                           # unit tests, no network
```

Live round-trip tests hit the real APIs, so they are `#[ignore]`d. `--test-threads=1` is not
optional: free tiers cap concurrent streaming sessions, and parallel runs fail for reasons
that have nothing to do with the code.

```sh
cd src-tauri
FVT_TEST_WAV=/path/to/16k-mono.wav \
SONIOX_API_KEY=... DEEPGRAM_API_KEY=... ASSEMBLYAI_API_KEY=... \
cargo test --test stt_provider_round_trip -- --ignored --nocapture --test-threads=1

FVT_LLM_PRESET=deepseek FVT_LLM_MODEL=deepseek-v4-flash FVT_LLM_KEY=sk-... \
FVT_SETTINGS="$HOME/Library/Application Support/pro.mecode.tockyvoice/settings.json" \
cargo test --test mode_round_trip -- --ignored --nocapture --test-threads=1
```

Making a Vietnamese fixture on macOS:

```sh
say -v Linh -o sample.aiff "Xin chào, hôm nay tôi sẽ deploy cái API này lên server."
afconvert -f WAVE -d LEI16@16000 -c 1 sample.aiff sample-vi.wav
```

## Releasing

Push a tag and CI builds every platform and opens a draft release:

```sh
git tag v0.1.0 && git push origin v0.1.0
```

---

## Support the author

Tocky Voice is free and always will be. If it is useful to you, you can chip in so the
next thing gets built too:

<p align="center">
  <img src="brand/donate-qr.png" width="260" alt="VietQR code for a bank transfer to Dang Ngoc Binh, MB Bank">
</p>

Scan it with any Vietnamese banking app.

🎓 The author also teaches AI automation, VibeCode and AI agents —
**[courses at ME Code](https://mecode.pro/khoa-hoc)** (in Vietnamese).

---

## License

[MIT](LICENSE) — use it, change it, ship it, sell it. The one condition is that the
copyright line stays in any copy or substantial portion of the code, so the work keeps
pointing back to where it came from.

Forks and student projects are welcome and need no permission.

The app bundles two typefaces (Be Vietnam Pro and JetBrains Mono), both under the SIL
Open Font License 1.1 — their licences and copyright notices are in
**[`licenses/`](licenses/)**. Every code dependency was audited too: no GPL/AGPL is
linked, so shipping an MIT binary carries no copyleft obligation.


### About the name and the logo

The MIT licence covers the **code**. It does not grant rights to the names *Tocky Voice*
or *Tốc Ký*, the *ME Code* name, or their logos — those are handled by trademark, not by a
copyright licence, and they are not part of the grant above.

In practice: build whatever you like on this, but give your version its own name and its
own icon rather than shipping something that looks like it came from us. Saying "based on
Tocky Voice by ME Code" is fine and appreciated.

## Feedback

Report bugs or suggest features in [GitHub Issues](https://github.com/dangngocbinh/tocky-voice/issues),
or message the author on Zalo: [0965095174](https://zalo.me/0965095174).

## Credits

Built by [ME Code](https://mecode.pro) — AI Automation Academy & Product Lab.

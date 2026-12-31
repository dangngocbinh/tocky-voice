/**
 * Interface language.
 *
 * `en` is the source of truth and `vi` is typed against it, so a missing translation
 * is a compile error rather than a string that silently falls back to English.
 *
 * Components read a whole typed dictionary (`t.dictate.title`) instead of calling a
 * lookup with a string path — no runtime key errors, and renaming a key is a refactor
 * the compiler can follow.
 */

import { createContext, useContext } from "react";

export type UiLanguage = "system" | "en" | "vi";

/** Resolve `system` against the OS locale the webview reports. */
export function resolveLanguage(preference: UiLanguage): "en" | "vi" {
  if (preference !== "system") return preference;
  const locales = navigator.languages?.length
    ? navigator.languages
    : [navigator.language ?? "en"];
  // Anything not clearly Vietnamese falls back to English, per the brief.
  return locales.some((l) => l.toLowerCase().startsWith("vi")) ? "vi" : "en";
}

const en = {
  flow: {
    ready: "Ready",
    mic: "Microphone",
    micConfig: "Microphone settings",
    service: "Speech-to-text service",
    serviceConfig: "settings",
    addService: "Set up another service",
    filters: "AI filters",
    filtersAi: "AI used by filters",
    noFilter: "No filter",
    noFilterHint: "Pasted exactly as recognised",
    aiRewrite: "AI rewrites it first",
    mainKey: "Press to talk, using the selected filter",
    addFilter: "Add AI filter",
    dragHint: "Drag to reorder — the top two show large.",
    dragHintAll: "Drag to reorder.",
    output: "Text",
    outputEmpty: "What you say appears here.",
    tryIt: "Try it",
    stop: "Stop",
    copy: "Copy",
    history: "History",
    readAloud: "Read aloud",
    settings: "Settings",
    close: "Close",
    tryFilter: "Try this filter",
    deleteFilter: "Delete filter",
    filterInUse: "Filter:",
    filteredBy: "Filtered:",
    showRaw: "Original",
    showFiltered: "AI version",
    addAiKey: "Add AI key",
    builderTitle: "Add AI filter",
    builderQuestion: "What should the AI do with what you say?",
    builderPlaceholder: "Example: fix spelling, drop filler words, break it into short paragraphs.",
    builderSpeak: "Say it",
    builderSpeakStop: "Done talking",
    builderListening: "Listening…",
    builderIdeas: "Or start from an example",
    builderGenerate: "Create filter",
    builderGenerating: "Creating the filter…",
    builderNoKey: "Filters need an AI key. Add one, then come back here.",
    builderOther: "Other ways to add one",
    builderManual: "Write the AI instructions myself",
    builderCopyPrompt: "Ask ChatGPT to write them",
    builderCopied: "The question is copied. Paste it into ChatGPT, then put its answer in “Write the AI instructions myself”.",
    builderBack: "Change the request",
    builderSave: "Save and use now",
    builderInstructions: "Instructions for the AI",
    builderFailed: "Could not create the filter.",
    previewTitle: "See what it does",
    previewYou: "You say",
    previewAi: "AI rewrites it as",
    previewRun: "Try it",
    previewFailed: "The AI could not rewrite this.",
    previewSample:
      "um so tomorrow, tomorrow morning at nine we meet the client, uh no, nine thirty, remember to bring the contract and, um, tell Nam to print two more copies",
    tabGeneral: "General",
    filterClean: "Tidy up",
    filterEnglish: "To English",
    about: "About",
    shortcuts: "Shortcuts",
    readEnable: "Read selected text aloud",
    readOffHint: "Select text in any app and press the read key to hear it.",
    readBasic: "Basics",
    general: "General settings",
  },
  nav: {
    dictate: "Dictate",
    modes: "Modes",
    providers: "Providers",
    // The tab holds language, sounds, history and startup as well as hotkeys —
    // naming it after just one of those hides the rest.
    hotkeys: "Settings",
    history: "History",
    read: "Read aloud",
    about: "About",
    idle: "idle",
    loading: "Loading",
    loadFailed: "Could not read your settings",
    retry: "Try again",
  },

  phase: {
    idle: "Ready",
    starting: "Opening mic",
    recording: "Listening",
    transcribing: "Transcribing",
    refining: "AI is rewriting",
    pasting: "Pasting",
  },

  common: {
    advanced: "More settings",
    copy: "Copy",
    copied: "Copied",
    delete: "Delete",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    remove: "Remove",
    clear: "Clear",
    list: "List",
    other: "Other — type an id…",
    fetch: "Fetch",
    systemDefault: "System default",
    openSettings: "Open Settings",
  },

  dictate: {
    title: "Dictate",
    lede:
      "Press your dictation key in any app and talk; press it again and the text is transcribed, optionally rewritten by the active mode, then pasted where your cursor was.",
    accessibilityTitle: "Accessibility permission needed.",
    accessibilityBody:
      "Without it macOS blocks the paste keystroke, so text reaches your clipboard but never the app you are typing in.",
    start: "Start dictation",
    stop: "Stop & paste",
    working: "Working…",
    copyText: "Copy text",
    empty: "Nothing yet. Start talking and the words appear here as they are recognised.",
    // The verb, not just the key: a bare key name says nothing about whether it starts
    // a take or ends one.
    pressHint: "press once to start, press again to paste",
    cancelHint: "said the wrong thing? press to cancel and start over",
    inputSection: "Input",
    microphone: "Microphone",
    microphoneHint: "Switch inputs without leaving this screen.",
    mode: "Mode",
    modeHint: "Decides what the AI does with the transcript before it is pasted.",
    raw: "verbatim",
  },

  modes: {
    title: "Modes",
    lede:
      "Each mode is a set of instructions for the AI pass. Give one a hotkey to record a take with it in a single press.",
    add: "+ Add mode",
    active: "active",
    bound: "bound",
    name: "Name",
    hotkey: "Hotkey",
    hotkeyHint: "Records one take with this filter. The selected filter stays as it is.",
    notSet: "Not set",
    aiCleanup: "Run AI cleanup",
    aiCleanupHint: "Off is the fastest path — the raw transcript is pasted immediately.",
    output: "After processing",
    outputPaste: "Paste into the focused app",
    outputCopy: "Copy to clipboard only",
    prompt: "Instructions",
    promptHint: "Sent as the system prompt with the raw transcript as the message.",
    deleteMode: "Delete mode",
    lastMode: "The last mode cannot be deleted.",
    newModeName: "New mode",
    newModePrompt: "Fix spelling and punctuation. Return only the corrected text.",
  },

  providers: {
    advanced: "Advanced: proxy, AI rewrite, key storage",
    title: "Providers",
    lede:
      "Speech recognition runs over a streaming connection; the AI pass is a single request afterwards. Both use your own accounts.",
    speechSection: "Speech recognition",
    keySet: "key set",
    noKey: "no key",
    getKey: "Get a key ↗",
    language: "Language",
    languageHint: "Deepgram takes exactly one language.",
    hints: "Language hints",
    hintsHint:
      "Soniox accepts several at once — this is what makes a sentence that mixes Vietnamese and English work. Click to toggle; the number shows priority.",
    aiSection: "AI cleanup",
    provider: "Provider",
    providerHint: "Anything OpenAI-compatible works, including a local Ollama.",
    model: "Model",
    modelHint: "Reasoning models produce better text but add seconds before the paste.",
    baseUrl: "Base URL",
    baseUrlHint: "Must be https, unless it is on localhost.",
    apiKey: "API key",
    apiKeyHint: "Saved to the credential store, never to settings.",
    getKeyFrom: "Get one from",
    keyPlaceholder: "Paste API key",
    keySaved: "Saved — paste a new key to replace",
    proxySection: "Connection",
    proxyEnable: "Send speech through a proxy",
    proxyHint:
      "Only the speech connection. Turn this on when dictation is slow or loses the end of a sentence — that is a lossy route to the provider, not a slow computer.",
    proxyAddress: "Proxy address",
    proxyAddressHint: "host:port, for example 10.0.0.1:3128.",
    proxyCredentials: "Username & password",
    proxyCredentialsHint:
      "Format username:password. Leave empty for a proxy that needs no login. Saved to the credential store, never to settings.",
    proxyCredentialsPlaceholder: "username:password",
    proxyTestHint: "Use Test connection above to check it — that call takes the same route.",
    sttTestSection: "Speech key check",
    sttModelHint:
      "Fetched from the provider, so a newly released model appears here without an app update.",
    sttTestHint: "Opens a real stream for a moment, so a rejected key shows up here.",
    sttTest: "Test key",
    sttTestOk: "OK — the provider accepted the key.",
    sttTestFailed: "Failed:",
    testSection: "Connection check",
    test: "Test model",
    testing: "Testing…",
    storageSection: "Credential storage",
    useKeychain: "Use the OS keychain",
    useKeychainHint:
      "Off by default: keys live in a file only your account can read. The keychain is stronger, but an unsigned build makes macOS ask for your login password on every read — turn this on once the app is code-signed. Existing keys move across automatically.",
  },

  behaviour: {
    title: "Settings",
    lede:
      "Language, shortcuts, sounds, history and startup. Hotkeys are global — they work from whichever app you are typing in.",
    generalSection: "General",
    uiLanguage: "Interface language",
    uiLanguageHint: "Follows your system language unless you pick one.",
    theme: "Appearance",
    themeHint: "Dark for night work, light for a bright desk.",
    themeLight: "Light",
    themeDark: "Dark",
    followSystem: "Follow system",
    shortcutsSection: "Shortcuts",
    toggle: "Start / stop",
    toggleHint: "Press once to record, again to paste.",
    cancel: "Cancel",
    cancelHint: "Throws the current take away.",
    nextMode: "Next mode",
    deliveryGnome:
      "Your desktop (GNOME) doesn't let apps grab keys directly on Wayland, so these shortcuts are installed into GNOME's own keyboard settings instead — they still work from anywhere.",
    deliveryManual:
      "Your desktop doesn't let apps grab global keys on Wayland, and this app only knows how to install shortcuts into GNOME. Bind these commands by hand in your desktop's keyboard settings:",
    deliveryManualCopy: "Copy",
    deliveryManualCopied: "Copied",
    deliveryBinary: "Shortcuts run",
    probeTitle: "Test a shortcut",
    probeHint:
      "Start the test, then press one of your shortcuts. The app only reports that the key arrived — nothing is recorded or read aloud.",
    probeStart: "Start test",
    probeStop: "Stop",
    probeWaiting: "Listening — press your shortcut now.",
    probeHit: "{action} arrived. That shortcut works.",
    probeNothing:
      "No key arrived. Check the warnings above, then try a combination nothing else uses.",
    conflictsTitle: "These shortcuts won't fire",
    feedbackSection: "Feedback",
    sounds: "Sound cues",
    soundsHint:
      "Short tones on start, stop, done and cancel, so you can dictate without watching the screen.",
    volume: "Volume",
    historySection: "History",
    keepHistory: "Keep a history",
    keepHistoryHint: "Stored in a file only your account can read.",
    keepAudio: "Save recordings",
    keepAudioHint: "Replay the audio when a transcript comes out wrong.",
    maxEntries: "Entries to keep",
    retention: "Delete recordings after",
    retentionHint: "Days. The text entry is kept.",
    startupSection: "Startup",
    autostart: "Launch at login",
  },

  history: {
    title: "History",
    lede:
      "Everything you have dictated, newest first — so a lost or mangled paste can be recovered instead of re-recorded.",
    empty: "Nothing here yet.",
    emptyHint: "Dictations you make will be saved so you can copy them again later.",
    entry: "entry",
    entries: "entries",
    readFull: "Read full text",
    chars: "chars",
    rawSummary: "Raw transcript, before AI cleanup",
    copyRaw: "Copy raw",
    showRaw: "Show raw transcript",
    showPolished: "Show polished",
    clearAll: "Clear all history",
    clearHint: "Deleting clears the saved recordings too.",
    confirmClear: "Delete all history and saved recordings?",
  },

  read: {
    title: "Read selected text aloud",
    offLede:
      "Highlight text anywhere and press a key — the app reads it back to you. Useful when there's a lot to get through and your eyes are tired.",
    offKeyNote: "Uses the API key you already saved — nothing new to sign up for.",
    enable: "Turn on read-aloud",
    onLede: "Highlight text anywhere, press {hotkey} to hear it.",
    readHotkey: "Read shortcut",
    enabledLabel: "On",
    voiceSection: "Voice",
    provider: "Service",
    providerReuseNote: "uses your existing key",
    appId: "App ID",
    credentials: "App ID + token",
    appIdHint: "Vbee needs both, from the same page of its console. Saved together.",
    model: "Model",
    modelHint: "Rarely needs changing — the default matches this provider's current TTS model/endpoint.",
    voice: "Voice",
    voiceLoading: "Loading…",
    voiceNone: "(no voices returned)",
    speed: "Speed",
    speedUnsupported: "This provider does not support a speed control.",
    preview: "▶ Try it",
    previewing: "Playing…",
    modesSection: "Read modes",
    addMode: "+ Add",
    modeListHint: "Click a mode to edit its prompt or hotkey.",
    modeAi: "AI",
    modeVerbatim: "verbatim",
    aiToggle: "Run an AI pass first",
    aiToggleHint: "Off reads the highlighted text exactly as-is.",
    promptHint: "Written for listening: short sentences, no bullet points, no markdown.",
    voiceCommandSection: "Give a spoken instruction",
    voiceCommandBody:
      'Highlight text, press {hotkey}, say what you want ("summarize this and read it to me"), press again, listen.',
    voiceCommandHotkey: "Shortcut",
    maxChars: "Refuse selections longer than",
    maxCharsHint: "Blocks an accidental whole-page selection before it reaches a paid API.",
    privacy:
      "Highlighted text is sent to the AI and text-to-speech providers selected above — nothing is saved and no read-aloud history is kept. When an app will not hand over its selection, the player offers to read your clipboard instead; that text is only ever sent if you press the button.",
  },

  player: {
    preparing: "Preparing…",
    pause: "Pause",
    resume: "Resume",
    close: "Stop",
    clipboardOffer: "Couldn't grab the highlighted text. On your clipboard:",
    readClipboard: "Read the clipboard",
    mode: "Mode",
    speedLabel: "Speed",
    speed: "Applies from the next sentence",
  },

  about: {
    title: "About",
    lede: "Press a key, talk, and the words are typed for you. Free and open source.",
    beforeSection: "Before you use it",
    before: [
      {
        title: "What you need",
        body: "Either download the on-device model (free), or paste an API key from an online speech service.",
      },
      {
        title: "Where your voice goes",
        body: "On-device: nowhere, it stays on this computer. Online service: to the service you picked.",
      },
      {
        title: "AI filters and read-aloud",
        body: "These send text to the AI or voice service you chose, using your key.",
      },
      {
        title: "Keys and network",
        body: "Keys stay on this computer. The app only calls out by itself to check GitHub for updates (can be turned off).",
      },
    ],
    sourceTitle: "Feedback and source code",
    sourceBody: "Report a bug, suggest a feature, give it a star.",
    sourceLink: "Open GitHub",
    feedbackBody: "Tell the author what works and what does not.",
    feedbackLink: "Message on Zalo",
    credits: "On-device recognition: TinyASR by Dmytro Karaush (Apache 2.0), with Silero VAD (MIT) and YODAS v3 data (CC BY 3.0).",
    madeBy: "Made by",
    makerTag: "Teaching and building AI and automation products.",
    coursesLink: "Courses",
    supportSection: "Support this project",
    supportBody: "Free forever. If it saves you time, chip in by scanning with a Vietnamese banking app.",
  },

  update: {
    sectionTitle: "Updates",
    currentVersion: "Version",
    checkButton: "Check for updates",
    checking: "Checking…",
    upToDate: "You're on the latest version.",
    errorPrefix: "Couldn't check for updates:",
    newVersionAvailable: "A new version is available:",
    notesTitle: "What's new",
    youHave: "You have",
    runningThis: "The version you are using",
    noNotes: "There are no notes for this version.",
    installButton: "Update and restart",
    updateNow: "Update now",
    badgeNew: "NEW",
    downloadButton: "Download the update ↗",
    macOnlyReason:
      "This build isn't code-signed, so macOS can't safely replace it in place — download and install it by hand instead.",
    downloading: "Downloading…",
    installedRestarting: "Installed — restarting…",
    autoCheckLabel: "Check for updates automatically",
    autoCheckHint:
      "Checks GitHub once per launch. Turn this off and use the button above instead.",
    bannerSeeWhatsNew: "See what's new",
    bannerDismiss: "Dismiss",
  },

  overlay: {
    speak: "Start speaking…",
    // On screen at the moment someone is wondering how to finish, so it says what to
    // do with the key rather than only naming it. Kept short: this is a 480px HUD
    // glanced at mid-sentence, not the place to teach — that is the Dictate tab.
    stop: "press to stop and paste",
    compact: "Slim bar",
    full: "Full panel",
    changeFilter: "Change filter",
    nextFilter: "Switch to the next filter",
  },

  recorder: {
    press: "Press keys…",
    clickToSet: "Click to set",
    hint: "esc cancel · ⌫ clear",
    needModifier: "Add a modifier (⌃ ⌥ ⇧ ⌘), or use a function key",
    suggest: "Suggest",
    suggestEmpty: "Every combination we know of is taken here",
    takenByDesktop: "{owner} already uses this — your desktop wins, so this shortcut would never fire.",
    takenByOther: "Another application already holds this key, so the app never receives it.",
    takenByApp: "{owner} already uses this.",
    unsupported: "This combination can't be bound on this desktop.",
  },
  onboarding: {
    next: "Continue",
    back: "Back",
    skip: "Skip setup",
    finish: "Start using it",
    recommended: "recommended",
    recheck: "Check again",
    checking: "Checking…",

    tagline: "Don't type. Just talk.",
    languageTitle: "Welcome to Tocky Voice",
    languageBody:
      "Press one key anywhere on your computer, talk, press it again, and what you said is typed into whatever app you are in. A few short steps and you are ready. First, which language should this app be in?",
    themePrompt: "And how should it look? This changes as you pick, so try both.",

    micTitle: "Check your microphone",
    micBody:
      "Everything else assumes your voice is reaching this app, so start here. Pick an input and say something — the bars below have to move before you continue.",
    micWaiting: "Say something…",
    micHeard: "Heard you. This microphone works.",
    micFailed: "Could not open this microphone:",
    micSilentHintMac:
      "Nothing yet? Try a different input above. If none of them move, check that System Settings → Privacy & Security → Microphone allows this app, and that the device is not muted.",
    micSilentHintOther:
      "Nothing yet? Try a different input above. If none of them move, check that your system lets apps use the microphone and that the device is not muted.",

    speechTitle: "Choose speech recognition",
    speechBody:
      "Pick how your voice becomes text: free on this computer, or an online service with your own key.",
    getFreeKey: "Get a free key",
    keyStep1: "Open {provider} and sign up — no card needed for the free credit.",
    keyStep1Paid: "Open {provider}, sign up and top up — it bills from the first minute.",
    keyStep2: "Copy the key it gives you and paste it here.",
    keySaved: "{provider} key saved.",
    keyChecking: "Checking the key with {provider}…",
    keyWorks: "{provider} accepted the key. Speech recognition is ready.",
    keyRejected: "{provider} would not accept this key:",

    permissionTitle: "Let macOS type for you",
    permissionBody:
      "macOS blocks apps from typing into other apps unless you allow it. Without this, your words reach the clipboard but never land in the app you are writing in.",
    permissionMissing: "Not granted yet",
    permissionGranted: "Granted — you are all set",
    permissionStep1: "Click Open Settings below.",
    permissionStep2: "Find Tocky Voice and switch it on.",
    permissionStep3:
      "Already switched on but still red? macOS ties the permission to the exact copy of the app it was granted to, so a rebuilt or updated app needs it again: select the row, click −, then + and add the app back.",
    permissionStep4: "Come back here — this turns green on its own.",

    tryTitle: "Try it once",
    tryVideoCaption: "50-second walkthrough",
    tryBody: "Last check: press a key below, say a sentence, and watch it land.",
    keyToggle: "press once to start, again to stop and paste — from any app",
    keyCancel: "said the wrong thing? this key throws the take away — nothing gets pasted",
    tryPreviewHint: "Your words will appear here…",
    tryWaiting: "Waiting for you to talk…",
    trySuccess: "Got it — that's the whole app. Everywhere else, this pastes into whatever app has focus.",
    tryEmpty: "Heard nothing that turned into words. Try again, closer to the mic.",
    tryButton: "Test it",

    rerunTitle: "Setup walkthrough",
    rerunBody: "Run the setup steps again — handy if something stopped working.",
    rerun: "Run setup again",

    readAloudTitle: "By the way — it reads too",
    readAloudBody:
      "Highlight text anywhere and press {hotkey}, and the app reads it back to you. Uses the key you just entered.",
    readAloudHint: "Handy for long documents when your eyes need a break.",
    readAloudLater: "Maybe later",
    readAloudEnable: "Turn it on, {hotkey}",
  },

  localModel: {
    language: "Language you speak",
    download: "Download model ({size} MB)",
    downloading: "Downloading… {percent}%",
    ready: "Model ready",
    missing: "Model not downloaded",
    unsupported: "No on-device model for this language. Pick another one, or use an online service.",
    credit: "On-device recognition by TinyASR (Dmytro Karaush, Apache 2.0).",
  },

  errors: {
    needs_accessibility:
      "Copied to the clipboard, but pasting needs Accessibility permission. Grant it to Tocky Voice in System Settings → Privacy & Security → Accessibility.",
    no_paste_target:
      "Copied to the clipboard. There was nothing to paste into — this take started while Tocky Voice was the front window. Click into the app you want the text in first, then press your hotkey.",
    delivery_failed:
      "Could not deliver the text. Your words are safe — open the History tab to copy them.",
    no_stt_key: "No speech API key saved. Add one in Providers before recording.",
    no_local_model:
      "The on-device model is not downloaded yet. Open the speech service settings and download it, or switch to an online service.",
    no_llm_key: "No AI provider key saved. Pasting the raw transcript instead.",
    cleanup_failed: "AI cleanup failed. Pasting the raw transcript instead.",
    mic_unavailable: "Could not open the microphone.",
    no_audio_captured:
      "The microphone opened but stayed completely silent, so there was nothing to transcribe. Pick the right input under Dictate → Microphone and check it is not muted.",
    transcription_failed: "Transcription failed.",
    // Deliberately does not say where the words ended up. Paste restores the previous
    // clipboard, history can be switched off, and the output mode decides the rest — so
    // naming three places was wrong on the most ordinary path of all. What is always
    // true is that they were delivered and are still on this panel.
    transcription_incomplete:
      "The connection to the speech service broke mid-take. What had been recognised by then was kept and delivered — the last few seconds may be missing. The words are still on this panel: press Copy if you need them again.",
    nothing_selected:
      "Nothing is highlighted. Select some text anywhere, then try again.",
    selection_too_long:
      "That selection is longer than the read-aloud limit. Select a shorter piece, or raise the limit in the Read tab.",
    tts_failed: "Could not read that aloud.",
    no_tts_key: "No API key saved for the read-aloud provider. Add one in the Read tab.",
  },

  stt: {
    best_vietnamese: "Best for Vietnamese",
    recommended: "Recommended",
    others: "Other providers",
    free_credit: "Free {amount}",
    on_device: "Free, on this computer",
    guide:
      "Short sentences: the on-device model is enough, free and private. Long meetings, many English words or proper names, or when accuracy matters: use Soniox. Soniox is also lighter on your computer, since recognition runs on its servers.",
    local:
      "No key, works offline, your voice never leaves this computer. Less accurate than Soniox, and uses about 150 MB of memory while dictating.",
    paid: "Paid — ${price}/hour",
    soniox:
      "The most accurate when you mix Vietnamese and English in one sentence. Billed from the first minute, but the cheapest per hour.",
    deepgram:
      "The largest free credit — enough for hundreds of hours. Handles Vietnamese, but noticeably weaker than Soniox on sentences that mix in English.",
    assembly_ai:
      "Very accurate on English, but its streaming tier has no Vietnamese yet. Billed on how long the connection stays open, not on how long you speak.",
  },
} as const;

/**
 * The shape of `en`, with every string leaf widened to `string`.
 *
 * Recursive rather than two levels deep, so an entry can be a list or a nested object
 * when the content calls for it — the About tab's privacy notes are four
 * `{ lead, body }` pairs — while a missing or misspelled key stays a compile error.
 * Widening only the leaves is the point: `vi` has to match `en`'s structure exactly
 * without being forced to repeat its English wording as a literal type.
 */
type Translated<T> = T extends string
  ? string
  : { -readonly [K in keyof T]: Translated<T[K]> };

type Dictionary = { -readonly [S in keyof typeof en]: Translated<(typeof en)[S]> };

const vi: Dictionary = {
  flow: {
    ready: "Sẵn sàng",
    mic: "Mic",
    micConfig: "Cấu hình mic",
    service: "Dịch vụ chuyển đổi",
    serviceConfig: "cấu hình",
    addService: "Cấu hình dịch vụ khác",
    filters: "Bộ lọc AI",
    filtersAi: "AI dùng cho bộ lọc",
    noFilter: "Không lọc",
    noFilterHint: "Dán nguyên lời đã nhận dạng",
    aiRewrite: "AI viết lại trước khi dán",
    mainKey: "Bấm để nói với bộ lọc đang chọn",
    addFilter: "Thêm bộ lọc AI",
    dragHint: "Kéo thả để sắp xếp — hai bộ lọc đầu hiện lớn.",
    dragHintAll: "Kéo thả để sắp xếp.",
    output: "Văn bản",
    outputEmpty: "Chữ bạn nói sẽ hiện ở đây.",
    tryIt: "Nói thử",
    stop: "Dừng",
    copy: "Chép",
    history: "Lịch sử",
    readAloud: "Đọc to",
    settings: "Cài đặt",
    close: "Đóng",
    tryFilter: "Nói thử với bộ lọc này",
    deleteFilter: "Xoá bộ lọc",
    filterInUse: "Bộ lọc:",
    filteredBy: "Đã lọc:",
    showRaw: "Xem câu gốc",
    showFiltered: "Xem bản AI",
    addAiKey: "Nhập key AI",
    builderTitle: "Thêm bộ lọc AI",
    builderQuestion: "Bạn muốn AI làm gì với lời bạn nói?",
    builderPlaceholder: "Ví dụ: sửa chính tả, bỏ từ thừa, chia thành đoạn ngắn cho dễ đọc.",
    builderSpeak: "Bấm để nói",
    builderSpeakStop: "Nói xong",
    builderListening: "Đang nghe…",
    builderIdeas: "Hoặc chọn một mẫu có sẵn",
    builderGenerate: "Tạo bộ lọc",
    builderGenerating: "Đang tạo bộ lọc…",
    builderNoKey: "Bộ lọc cần key AI mới chạy được. Nhập key xong thì quay lại đây.",
    builderOther: "Cách khác để tạo bộ lọc",
    builderManual: "Tự viết hướng dẫn cho AI",
    builderCopyPrompt: "Nhờ ChatGPT viết giúp",
    builderCopied: "Đã chép sẵn câu hỏi. Bạn dán vào ChatGPT, rồi chép câu trả lời vào mục “Tự viết hướng dẫn cho AI”.",
    builderBack: "Sửa yêu cầu",
    builderSave: "Lưu và dùng ngay",
    builderInstructions: "Hướng dẫn cho AI",
    builderFailed: "Chưa tạo được bộ lọc. Bạn thử lại nhé.",
    previewTitle: "Xem thử kết quả",
    previewYou: "Bạn nói",
    previewAi: "AI viết lại",
    previewRun: "Thử",
    previewFailed: "AI chưa viết lại được đoạn này. Bạn thử lại nhé.",
    previewSample:
      "ờ thì mai á, sáng mai chín giờ mình gặp khách, à không, chín rưỡi, nhớ đem theo hợp đồng với lại, ừm, nhắc Nam in thêm hai bản nữa nha",
    tabGeneral: "Chung",
    filterClean: "Viết gọn gàng",
    filterEnglish: "Dịch sang tiếng Anh",
    about: "Giới thiệu",
    shortcuts: "Phím tắt",
    readEnable: "Đọc to đoạn chữ đang chọn",
    readOffHint: "Bôi đen chữ ở bất kỳ app nào rồi bấm phím đọc để nghe.",
    readBasic: "Cơ bản",
    general: "Cài đặt chung",
  },
  nav: {
    dictate: "Nói",
    modes: "Bộ lọc",
    providers: "Nhà cung cấp",
    hotkeys: "Cài đặt",
    history: "Lịch sử",
    read: "Đọc to",
    about: "Giới thiệu",
    idle: "chờ",
    loading: "Đang tải",
    loadFailed: "Không đọc được cài đặt",
    retry: "Thử lại",
  },

  phase: {
    idle: "Sẵn sàng",
    starting: "Đang mở mic",
    recording: "Đang nghe",
    transcribing: "Đang nhận dạng",
    refining: "AI đang xử lý",
    pasting: "Đang dán",
  },

  common: {
    advanced: "Cài đặt thêm",
    copy: "Chép",
    copied: "Đã chép",
    delete: "Xoá",
    cancel: "Huỷ",
    close: "Đóng",
    save: "Lưu",
    remove: "Gỡ",
    clear: "Xoá",
    list: "Danh sách",
    other: "Khác — tự nhập id…",
    fetch: "Tải về",
    systemDefault: "Mặc định hệ thống",
    openSettings: "Mở System Settings",
  },

  dictate: {
    title: "Nói thành chữ",
    lede:
      "Bấm phím nói ở bất kỳ ứng dụng nào rồi nói; bấm lần nữa là lời nói được chuyển thành chữ, có thể được AI viết lại theo bộ lọc đang chọn, rồi dán vào đúng chỗ con trỏ.",
    accessibilityTitle: "Cần quyền Accessibility.",
    accessibilityBody:
      "Thiếu quyền này macOS sẽ chặn thao tác dán, nên chữ chỉ vào clipboard chứ không vào được ứng dụng bạn đang gõ.",
    start: "Bắt đầu nói",
    stop: "Dừng & dán",
    working: "Đang xử lý…",
    copyText: "Chép đoạn này",
    empty: "Chưa có gì. Cứ nói, chữ sẽ hiện ở đây ngay khi nhận dạng được.",
    pressHint: "bấm một lần để bắt đầu, bấm lại để dán",
    cancelHint: "lỡ nói sai? bấm để huỷ và nói lại từ đầu",
    inputSection: "Đầu vào",
    microphone: "Micro",
    microphoneHint: "Đổi micro ngay tại đây, không cần vào Cài đặt.",
    mode: "Bộ lọc",
    modeHint: "Quyết định AI làm gì với văn bản trước khi dán.",
    raw: "nguyên văn",
  },

  modes: {
    title: "Bộ lọc",
    lede:
      "Mỗi bộ lọc là một bộ hướng dẫn cho AI. Gán phím tắt cho bộ lọc nào thì bấm phím đó là nói ngay với bộ lọc ấy.",
    add: "+ Thêm bộ lọc",
    active: "đang dùng",
    bound: "có phím",
    name: "Tên",
    hotkey: "Phím tắt",
    hotkeyHint: "Nói một câu với bộ lọc này. Bộ lọc đang chọn vẫn giữ nguyên.",
    notSet: "Chưa đặt",
    aiCleanup: "Cho AI tinh chỉnh",
    aiCleanupHint: "Tắt là nhanh nhất — văn bản thô được dán ngay.",
    output: "Sau khi xử lý",
    outputPaste: "Dán vào ứng dụng đang mở",
    outputCopy: "Chỉ chép vào clipboard",
    prompt: "Hướng dẫn cho AI",
    promptHint: "Gửi làm system prompt, kèm văn bản thô làm nội dung.",
    deleteMode: "Xoá bộ lọc",
    lastMode: "Không xoá được bộ lọc cuối cùng.",
    newModeName: "Bộ lọc mới",
    newModePrompt: "Sửa chính tả và dấu câu. Chỉ trả về văn bản đã sửa.",
  },

  providers: {
    advanced: "Nâng cao: proxy, AI viết lại, nơi lưu key",
    title: "Nhà cung cấp",
    lede:
      "Nhận dạng giọng nói chạy qua kết nối streaming; phần AI tinh chỉnh là một lượt gọi sau đó. Cả hai đều dùng tài khoản của bạn.",
    speechSection: "Nhận dạng giọng nói",
    keySet: "đã có key",
    noKey: "chưa có key",
    getKey: "Lấy key ↗",
    language: "Ngôn ngữ",
    languageHint: "Deepgram chỉ nhận đúng một ngôn ngữ.",
    hints: "Gợi ý ngôn ngữ",
    hintsHint:
      "Soniox nhận nhiều ngôn ngữ cùng lúc — đây là thứ giúp câu pha tiếng Việt lẫn tiếng Anh chạy đúng. Bấm để bật/tắt; số là thứ tự ưu tiên.",
    aiSection: "AI tinh chỉnh",
    provider: "Nhà cung cấp",
    providerHint: "Bất kỳ endpoint nào tương thích OpenAI đều dùng được, kể cả Ollama chạy máy nhà.",
    model: "Model",
    modelHint: "Model biết suy luận cho chữ đẹp hơn nhưng chậm thêm vài giây trước khi dán.",
    baseUrl: "Base URL",
    baseUrlHint: "Bắt buộc https, trừ khi chạy ở localhost.",
    apiKey: "API key",
    apiKeyHint: "Lưu vào kho khoá, không bao giờ ghi vào file cài đặt.",
    getKeyFrom: "Lấy key ở",
    keyPlaceholder: "Dán API key",
    keySaved: "Đã lưu — dán key mới để thay",
    proxySection: "Kết nối",
    proxyEnable: "Cho giọng nói đi qua proxy",
    proxyHint:
      "Chỉ áp cho kết nối giọng nói. Bật khi đọc chính tả bị chậm hoặc mất đuôi câu — đó là đường truyền tới nhà cung cấp bị mất gói, không phải máy yếu.",
    proxyAddress: "Địa chỉ proxy",
    proxyAddressHint: "host:port, ví dụ 10.0.0.1:3128.",
    proxyCredentials: "Tài khoản & mật khẩu",
    proxyCredentialsHint:
      "Dạng tài_khoản:mật_khẩu. Để trống nếu proxy không cần đăng nhập. Lưu vào kho khoá, không ghi vào file cài đặt.",
    proxyCredentialsPlaceholder: "tài_khoản:mật_khẩu",
    proxyTestHint: "Bấm Kiểm tra kết nối ở trên để thử — lượt gọi đó đi đúng đường này.",
    sttTestSection: "Kiểm tra key giọng nói",
    sttModelHint:
      "Lấy trực tiếp từ nhà cung cấp, nên model mới ra là hiện ở đây, không cần chờ cập nhật app.",
    sttTestHint: "Mở thử một kết nối thật trong chốc lát, key sai sẽ lộ ra ngay ở đây.",
    sttTest: "Thử key",
    sttTestOk: "OK — nhà cung cấp đã chấp nhận key.",
    sttTestFailed: "Thất bại:",
    testSection: "Kiểm tra kết nối",
    test: "Thử model",
    testing: "Đang thử…",
    storageSection: "Nơi lưu khoá",
    useKeychain: "Dùng keychain hệ thống",
    useKeychainHint:
      "Mặc định tắt: key nằm trong file chỉ tài khoản của bạn đọc được. Keychain an toàn hơn, nhưng bản chưa ký sẽ khiến macOS hỏi mật khẩu đăng nhập mỗi lần đọc — chỉ nên bật khi app đã được ký. Key hiện có sẽ tự chuyển sang.",
  },

  behaviour: {
    title: "Cài đặt",
    lede:
      "Ngôn ngữ, phím tắt, âm thanh, lịch sử và khởi động cùng máy. Phím tắt là toàn cục — dùng được từ bất kỳ ứng dụng nào.",
    generalSection: "Chung",
    uiLanguage: "Ngôn ngữ giao diện",
    uiLanguageHint: "Theo ngôn ngữ hệ thống, trừ khi bạn tự chọn.",
    theme: "Giao diện",
    themeHint: "Tối cho lúc làm đêm, sáng cho bàn làm việc nhiều ánh sáng.",
    themeLight: "Sáng",
    themeDark: "Tối",
    followSystem: "Theo hệ thống",
    shortcutsSection: "Phím tắt",
    toggle: "Bắt đầu / dừng",
    toggleHint: "Bấm lần đầu để thu, bấm lần nữa để dán.",
    cancel: "Huỷ",
    cancelHint: "Bỏ luôn lần thu đang chạy.",
    nextMode: "Bộ lọc kế tiếp",
    deliveryGnome:
      "Trên Wayland, GNOME không cho app tự bắt phím tắt — nên các phím tắt này được ghi thẳng vào cài đặt bàn phím của GNOME. Vẫn dùng được từ mọi nơi.",
    deliveryManual:
      "Trên Wayland, hệ thống này không cho app tự bắt phím tắt, mà app cũng chỉ biết ghi thẳng vào GNOME. Anh tự vào cài đặt bàn phím của hệ thống và gán các lệnh sau:",
    deliveryManualCopy: "Chép",
    deliveryManualCopied: "Đã chép",
    deliveryBinary: "Phím tắt sẽ chạy",
    probeTitle: "Thử phím tắt",
    probeHint:
      "Bấm bắt đầu rồi bấm thử một phím tắt. App chỉ báo là phím có tới nơi thôi — không ghi âm, không đọc gì cả.",
    probeStart: "Bắt đầu thử",
    probeStop: "Dừng",
    probeWaiting: "Đang nghe — bấm phím tắt của anh đi.",
    probeHit: "{action} đã tới nơi. Phím tắt này chạy được.",
    probeNothing:
      "Không nhận được phím nào. Coi lại cảnh báo ở trên rồi đổi sang tổ hợp chưa ai dùng.",
    conflictsTitle: "Mấy phím tắt này sẽ không chạy",
    feedbackSection: "Phản hồi",
    sounds: "Âm báo",
    soundsHint:
      "Tiếng bíp ngắn khi bắt đầu, dừng, xong và huỷ — để bạn đọc mà không cần nhìn màn hình.",
    volume: "Âm lượng",
    historySection: "Lịch sử",
    keepHistory: "Lưu lịch sử",
    keepHistoryHint: "Lưu trong file chỉ tài khoản của bạn đọc được.",
    keepAudio: "Lưu file ghi âm",
    keepAudioHint: "Nghe lại được khi nhận dạng ra sai.",
    maxEntries: "Số bản ghi giữ lại",
    retention: "Xoá file ghi âm sau",
    retentionHint: "Số ngày. Phần chữ vẫn được giữ.",
    startupSection: "Khởi động",
    autostart: "Chạy khi đăng nhập",
  },

  history: {
    title: "Lịch sử",
    lede:
      "Mọi thứ bạn đã đọc, mới nhất trước — để lỡ dán hụt hay dán sai thì lấy lại được thay vì phải đọc lại.",
    empty: "Chưa có gì ở đây.",
    emptyHint: "Những lần đọc của bạn sẽ được lưu lại để chép lại sau.",
    entry: "bản ghi",
    entries: "bản ghi",
    readFull: "Đọc toàn văn",
    chars: "ký tự",
    rawSummary: "Văn bản thô, trước khi AI sửa",
    copyRaw: "Chép bản thô",
    showRaw: "Xem bản thô",
    showPolished: "Xem bản đã sửa",
    clearAll: "Xoá toàn bộ lịch sử",
    clearHint: "Xoá thì mất luôn các file ghi âm đã lưu.",
    confirmClear: "Xoá toàn bộ lịch sử và file ghi âm?",
  },

  read: {
    title: "Đọc văn bản bôi đen",
    offLede:
      "Bôi đen chữ ở bất kỳ đâu rồi bấm một phím — app đọc cho bạn nghe. Cần khi thông tin nhiều mà đọc bằng mắt thì mỏi.",
    offKeyNote: "Dùng chung API key bạn đã lưu, không phải đăng ký thêm gì.",
    enable: "Bật tính năng đọc",
    onLede: "Bôi đen chữ ở bất kỳ đâu, bấm {hotkey} để nghe.",
    readHotkey: "Phím tắt đọc",
    enabledLabel: "Bật",
    voiceSection: "Giọng đọc",
    provider: "Dịch vụ",
    providerReuseNote: "dùng key sẵn có",
    appId: "App ID",
    credentials: "App ID + token",
    appIdHint: "Vbee cần cả hai, lấy cùng một trang trong console của họ. Lưu chung một lần.",
    model: "Model",
    modelHint: "Ít khi cần đổi — giá trị mặc định khớp với model/endpoint TTS hiện tại của dịch vụ này.",
    voice: "Giọng",
    voiceLoading: "Đang tải…",
    voiceNone: "(không nạp được danh sách)",
    speed: "Tốc độ",
    speedUnsupported: "Nhà cung cấp này không chỉnh được tốc độ.",
    preview: "▶ Nghe thử",
    previewing: "Đang phát…",
    modesSection: "Chế độ đọc",
    addMode: "+ Thêm",
    modeListHint: "Bấm vào một chế độ để sửa prompt / gán phím tắt.",
    modeAi: "AI",
    modeVerbatim: "không AI",
    aiToggle: "Cho AI xử lý trước",
    aiToggleHint: "Tắt thì đọc đúng nguyên văn bôi đen.",
    promptHint: "Viết để nghe: câu ngắn, không gạch đầu dòng, không markdown.",
    voiceCommandSection: "Ra lệnh bằng giọng nói",
    voiceCommandBody:
      'Bôi đen → bấm {hotkey} → nói "tóm tắt rồi đọc cho tôi nghe" → bấm lại → nghe.',
    voiceCommandHotkey: "Phím tắt",
    maxChars: "Chặn khi bôi đen quá",
    maxCharsHint: "Chặn trường hợp lỡ bôi đen cả trang trước khi gọi API tốn tiền.",
    privacy:
      "Văn bản bôi đen được gửi tới nhà cung cấp AI và đọc mà bạn chọn ở trên — không lưu lại, không giữ lịch sử các lần đọc. Khi app nào đó không cho lấy chữ bôi đen, thanh điều khiển sẽ hỏi có đọc nội dung trong clipboard không; chỉ khi bạn bấm nút thì nội dung đó mới được gửi đi.",
  },

  player: {
    preparing: "Đang chuẩn bị…",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    close: "Dừng",
    clipboardOffer: "Không lấy được chữ bôi đen. Trong clipboard đang có:",
    readClipboard: "Đọc nội dung trong clipboard",
    mode: "Chế độ",
    speedLabel: "Tốc độ",
    speed: "Áp dụng từ câu kế tiếp",
  },

  about: {
    title: "Giới thiệu",
    lede: "Bấm phím, nói, chữ tự gõ ra. Miễn phí, mã nguồn mở.",
    beforeSection: "Trước khi dùng",
    before: [
      {
        title: "Cần chuẩn bị gì",
        body: "Một trong hai: tải model chạy trên máy (miễn phí), hoặc dán API key của một dịch vụ online.",
      },
      {
        title: "Giọng nói của bạn đi đâu",
        body: "Dùng trên máy: không đi đâu cả. Dùng dịch vụ online: gửi tới dịch vụ bạn chọn.",
      },
      {
        title: "Bộ lọc AI và đọc to",
        body: "Hai tính năng này gửi phần chữ tới dịch vụ AI hoặc giọng đọc bạn chọn, bằng key của bạn.",
      },
      {
        title: "Key và mạng",
        body: "Key lưu trên máy bạn. App chỉ tự gọi ra ngoài để xem GitHub có bản mới không (tắt được).",
      },
    ],
    sourceTitle: "Góp ý và mã nguồn",
    sourceBody: "Báo lỗi, đề xuất tính năng, tặng một sao.",
    sourceLink: "Mở GitHub",
    feedbackBody: "Chỗ nào ổn, chỗ nào chưa, nhắn cho tác giả.",
    feedbackLink: "Nhắn Zalo",
    credits: "Nhận giọng trên máy: TinyASR của Dmytro Karaush (Apache 2.0), kèm Silero VAD (MIT) và dữ liệu YODAS v3 (CC BY 3.0).",
    madeBy: "Thực hiện bởi",
    makerTag: "Dạy và làm sản phẩm AI, tự động hoá.",
    coursesLink: "Khoá học",
    supportSection: "Ủng hộ dự án",
    supportBody: "Luôn miễn phí. Nếu app giúp bạn đỡ mất thời gian, ủng hộ bằng cách quét mã với app ngân hàng.",
  },

  update: {
    sectionTitle: "Cập nhật",
    currentVersion: "Phiên bản",
    checkButton: "Kiểm tra cập nhật",
    checking: "Đang kiểm tra…",
    upToDate: "Đang dùng bản mới nhất.",
    errorPrefix: "Không kiểm tra được:",
    newVersionAvailable: "Có bản mới:",
    notesTitle: "Có gì mới",
    youHave: "Bạn đang dùng",
    runningThis: "Phiên bản bạn đang dùng",
    noNotes: "Phiên bản này chưa có ghi chú.",
    installButton: "Cập nhật và khởi động lại",
    updateNow: "Cập nhật ngay",
    badgeNew: "MỚI",
    downloadButton: "Tải bản mới ↗",
    macOnlyReason:
      "Bản này chưa được ký số nên macOS không tự thay thế an toàn được — hãy tải về và cài tay.",
    downloading: "Đang tải…",
    installedRestarting: "Đã cài xong — đang khởi động lại…",
    autoCheckLabel: "Tự động kiểm tra bản mới",
    autoCheckHint: "Kiểm tra GitHub mỗi lần mở app. Tắt thì dùng nút bên trên để kiểm tra tay.",
    bannerSeeWhatsNew: "Xem có gì mới",
    bannerDismiss: "Bỏ qua",
  },

  overlay: {
    speak: "Nói đi…",
    stop: "bấm để dừng và dán",
    compact: "Thu thành thanh nhỏ",
    full: "Mở to",
    changeFilter: "Đổi bộ lọc",
    nextFilter: "Chuyển sang bộ lọc kế tiếp",
  },

  recorder: {
    press: "Gõ phím…",
    clickToSet: "Bấm để đặt",
    hint: "esc huỷ · ⌫ xoá",
    needModifier: "Cần thêm phím bổ trợ (⌃ ⌥ ⇧ ⌘), hoặc dùng phím F",
    suggest: "Gợi ý",
    suggestEmpty: "Máy này không còn tổ hợp nào trong danh sách gợi ý",
    takenByDesktop: "{owner} đang giữ phím này — hệ thống luôn ăn trước, nên phím tắt sẽ không chạy.",
    takenByOther: "Một ứng dụng khác đang giữ phím này, app không nhận được.",
    takenByApp: "{owner} đang dùng phím này rồi.",
    unsupported: "Máy này không đặt được tổ hợp đó.",
  },
  onboarding: {
    next: "Tiếp tục",
    back: "Quay lại",
    skip: "Bỏ qua",
    finish: "Bắt đầu dùng",
    recommended: "nên chọn",
    recheck: "Kiểm tra lại",
    checking: "Đang kiểm tra…",

    tagline: "Đã đến lúc bớt gõ lại. Vì Tocky sẽ ghi ra chính xác những gì bạn nói trên máy tính.",
    languageTitle: "Chào mừng đến Tocky Voice",
    languageBody:
      "Bấm một phím ở bất kỳ đâu trên máy, nói, bấm lại, và chữ được gõ thẳng vào ứng dụng bạn đang mở. Vài bước ngắn là xong. Trước tiên, bạn muốn app hiển thị bằng ngôn ngữ nào?",
    themePrompt: "Còn nhìn thế nào cho dễ chịu? Chọn cái nào là đổi ngay, thử cả hai đi.",

    micTitle: "Kiểm tra micro",
    micBody:
      "Mọi bước sau đều mặc định là giọng bạn đã vào được app, nên hãy bắt đầu từ đây. Chọn một micro rồi nói thử — thanh sóng bên dưới phải nhảy thì mới đi tiếp được.",
    micWaiting: "Nói thử một câu…",
    micHeard: "Nghe thấy rồi. Micro này chạy tốt.",
    micFailed: "Không mở được micro này:",
    micSilentHintMac:
      "Chưa thấy gì? Thử đổi sang micro khác ở trên. Nếu không cái nào nhảy, kiểm tra System Settings → Privacy & Security → Microphone có cho phép app này không, và micro có đang bị tắt tiếng không.",
    micSilentHintOther:
      "Chưa thấy gì? Thử đổi sang micro khác ở trên. Nếu không cái nào nhảy, kiểm tra xem hệ điều hành có cho ứng dụng dùng micro không, và micro có đang bị tắt tiếng không.",

    speechTitle: "Chọn cách nhận giọng",
    speechBody:
      "Chọn cách biến giọng nói thành chữ: miễn phí ngay trên máy, hoặc dịch vụ online bằng key của bạn.",
    getFreeKey: "Lấy key miễn phí",
    keyStep1: "Mở {provider} và đăng ký — không cần thẻ để nhận credit miễn phí.",
    keyStep1Paid: "Mở {provider}, đăng ký và nạp tiền — tính phí từ phút đầu.",
    keyStep2: "Copy key họ cấp rồi dán vào đây.",
    keySaved: "Đã lưu key {provider}.",
    keyChecking: "Đang kiểm tra key với {provider}…",
    keyWorks: "{provider} đã chấp nhận key. Nhận dạng giọng nói sẵn sàng.",
    keyRejected: "{provider} không chấp nhận key này:",

    permissionTitle: "Cho phép macOS gõ giúp bạn",
    permissionBody:
      "macOS chặn ứng dụng gõ chữ vào ứng dụng khác trừ khi bạn cho phép. Thiếu quyền này, chữ chỉ vào clipboard chứ không bao giờ vào ứng dụng bạn đang viết.",
    permissionMissing: "Chưa được cấp",
    permissionGranted: "Đã cấp — xong rồi",
    permissionStep1: "Bấm Mở cài đặt bên dưới.",
    permissionStep2: "Tìm Tocky Voice rồi bật lên.",
    permissionStep3:
      "Đã bật rồi mà vẫn đỏ? macOS gắn quyền với đúng bản app lúc được cấp, nên app build lại hoặc cập nhật thì phải cấp lại: chọn dòng đó, bấm −, rồi bấm + thêm app vào lại.",
    permissionStep4: "Quay lại đây — dòng này sẽ tự chuyển xanh.",

    tryTitle: "Thử một lần",
    tryVideoCaption: "Video hướng dẫn 50 giây",
    tryBody: "Kiểm tra cuối: bấm 1 phím bên dưới, nói một câu, xem chữ hiện ra.",
    keyToggle: "bấm một lần để bắt đầu, bấm lại để dừng và dán — từ ứng dụng bất kỳ",
    keyCancel: "lỡ nói sai? phím này huỷ luôn lần thu — không có gì được dán cả",
    tryPreviewHint: "Chữ của bạn sẽ hiện ở đây…",
    tryWaiting: "Đang chờ bạn nói…",
    trySuccess: "Nhận được rồi — vậy là xong. Ở mọi ứng dụng khác, chữ sẽ dán vào đúng chỗ con trỏ.",
    tryEmpty: "Chưa nghe ra chữ nào. Thử lại, nói gần mic hơn.",
    tryButton: "Bấm để kiểm tra",

    rerunTitle: "Hướng dẫn cài đặt",
    rerunBody: "Chạy lại các bước cài đặt — hữu ích khi có gì đó ngừng hoạt động.",
    rerun: "Chạy lại hướng dẫn",

    readAloudTitle: "Nhân tiện — app còn đọc được",
    readAloudBody:
      "Bôi đen chữ ở bất kỳ đâu rồi bấm {hotkey}, app đọc cho bạn nghe. Dùng chung key bạn vừa nhập.",
    readAloudHint: "Hợp khi tài liệu dài mà mắt đã mỏi.",
    readAloudLater: "Để sau",
    readAloudEnable: "Bật, {hotkey}",
  },

  localModel: {
    language: "Ngôn ngữ bạn nói",
    download: "Tải model ({size} MB)",
    downloading: "Đang tải… {percent}%",
    ready: "Đã có model",
    missing: "Chưa tải model",
    unsupported: "Chưa có model trên máy cho ngôn ngữ này. Chọn tiếng khác, hoặc dùng dịch vụ online.",
    credit: "Nhận giọng trên máy bằng TinyASR (Dmytro Karaush, giấy phép Apache 2.0).",
  },

  errors: {
    needs_accessibility:
      "Đã copy vào clipboard, nhưng để dán được thì cần quyền Accessibility. Cấp cho Tocky Voice trong System Settings → Privacy & Security → Accessibility.",
    no_paste_target:
      "Đã copy vào clipboard. Không có chỗ nào để dán — lần ghi này bắt đầu lúc cửa sổ Tocky Voice đang ở phía trước. Bấm vào ứng dụng bạn muốn chữ vào đó trước, rồi mới bấm phím tắt.",
    delivery_failed:
      "Không giao được chữ. Lời bạn nói không mất — mở tab Lịch sử để copy lại.",
    no_stt_key: "Chưa lưu API key nhận dạng giọng nói. Vào Nhà cung cấp thêm key trước khi ghi.",
    no_local_model:
      "Chưa tải model nhận giọng trên máy. Mở cài đặt dịch vụ giọng nói để tải, hoặc đổi sang dịch vụ online.",
    no_llm_key: "Chưa lưu key cho nhà cung cấp AI. Dán bản gốc chưa qua AI.",
    cleanup_failed: "AI viết lại thất bại. Dán bản gốc chưa qua AI.",
    mic_unavailable: "Không mở được micro.",
    no_audio_captured:
      "Micro có mở nhưng im hoàn toàn, nên không có gì để nhận dạng. Chọn đúng micro ở tab Đọc → Micro và kiểm tra xem nó có bị tắt tiếng không.",
    transcription_failed: "Nhận dạng giọng nói thất bại.",
    transcription_incomplete:
      "Kết nối tới dịch vụ nhận dạng bị đứt giữa chừng. Phần chữ đã nghe được vẫn được giữ và đã giao đi — có thể thiếu vài giây cuối. Chữ vẫn còn trên bảng này: bấm Chép nếu cần lấy lại.",
    nothing_selected: "Chưa bôi đen chữ nào. Bôi đen một đoạn bất kỳ rồi thử lại.",
    selection_too_long:
      "Đoạn bôi đen dài hơn ngưỡng cho phép. Bôi đen ít hơn, hoặc nâng ngưỡng ở tab Đọc.",
    tts_failed: "Không đọc được đoạn này.",
    no_tts_key: "Chưa lưu API key cho dịch vụ đọc. Thêm key ở tab Đọc.",
  },

  stt: {
    best_vietnamese: "Chuẩn tiếng Việt",
    recommended: "Khuyên dùng",
    others: "Nhà cung cấp khác",
    free_credit: "Miễn phí {amount}",
    on_device: "Trên máy, miễn phí",
    guide:
      "Câu ngắn: bản trên máy là đủ, miễn phí và riêng tư. Họp dài, nhiều từ tiếng Anh, tên riêng, hoặc cần chính xác: dùng Soniox. Soniox còn nhẹ máy hơn vì nhận giọng chạy trên máy chủ của họ.",
    local:
      "Không cần key, không cần mạng, giọng nói không rời máy. Kém chính xác hơn Soniox, và tốn khoảng 150 MB RAM khi đang đọc chính tả.",
    paid: "Trả phí — ${price}/giờ",
    soniox:
      "Nghe chuẩn nhất khi bạn nói tiếng Việt lẫn tiếng Anh trong cùng một câu. Tính tiền ngay từ phút đầu, nhưng lại rẻ nhất theo giờ.",
    deepgram:
      "Credit miễn phí lớn nhất — đủ dùng hàng trăm giờ. Nghe tiếng Việt được, nhưng câu trộn tiếng Anh thì kém Soniox rõ rệt.",
    assembly_ai:
      "Rất chính xác với tiếng Anh, nhưng bản streaming chưa hỗ trợ tiếng Việt. Tính tiền theo thời gian mở kết nối, không phải thời lượng nói.",
  },
};

const DICTIONARIES = { en, vi } as const;

export const TranslationContext = createContext<Dictionary>(en as Dictionary);

export function dictionaryFor(language: "en" | "vi"): Dictionary {
  return DICTIONARIES[language] as Dictionary;
}

/** The active dictionary. */
export function useT(): Dictionary {
  return useContext(TranslationContext);
}

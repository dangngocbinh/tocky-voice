# Tocky Voice · Gõ phím bằng giọng nói chính xác cao

**Tiếng Việt** · [English](README.en.md)

### Đã đến lúc bớt gõ lại. Vì Tocky sẽ ghi ra chính xác những gì bạn nói trên máy tính.

Bấm một phím ở bất kỳ đâu trên máy, nói, bấm lại, và chữ hiện ra ngay trong ứng dụng bạn
đang gõ — được nhận dạng bởi dịch vụ speech-to-text thời gian thực, và nếu muốn thì được
AI viết lại cho gọn gàng trước khi dán.

Miễn phí và mã nguồn mở. Bạn dùng API key của chính mình, nên không có phí thuê bao và
không có bên trung gian: âm thanh đi thẳng từ máy bạn tới nhà cung cấp bạn chọn.

Viết bằng Tauri v2 (lõi Rust + giao diện React). Giao diện có **tiếng Việt và tiếng Anh**.

<p align="center">
  <img src="brand/screenshots/overlay.png" width="640" alt="Overlay hiện sóng âm và chữ đang được nhận dạng">
</p>

<p align="center"><em>Overlay nổi lên khi bạn nói. Chữ trắng là đã chốt, chữ xám là đang đoán.</em></p>


---

## Cài đặt

### Cách 1 — Tải về chạy luôn (không cần biết lập trình)

Vào **[trang tải về](https://dangngocbinh.github.io/tocky-voice/)** — trang tự nhận diện
hệ điều hành của bạn và đưa đúng file cần tải. Muốn tự chọn giữa các phiên bản thì vào
[trang Releases](../../releases/latest):

| Máy | File | Rồi làm gì |
| --- | --- | --- |
| macOS chip Apple (M1–M4) | `..._aarch64.dmg` | Mở file .dmg, kéo app vào Applications |
| macOS chip Intel | `..._x64.dmg` | Tương tự |
| Windows 10/11 | `..._x64-setup.exe` hoặc `..._x64_en-US.msi` | Chạy file |
| Linux | `..._amd64.AppImage` | `chmod +x` rồi chạy |
| Linux (Debian/Ubuntu) | `..._amd64.deb` | `sudo dpkg -i <file>.deb` |

Trang Releases còn có `latest.json`, các file `.app.tar.gz`, `.nsis.zip`, `.AppImage.tar.gz`
và `.sig` — đó là để app tự cập nhật (xem mục [Cập nhật](#cập-nhật) bên dưới), không phải để
bạn tải, bỏ qua chúng.

**App chưa mua chứng chỉ nhà phát triển**, nên lần đầu mở máy nào cũng cảnh báo. Phần mềm
mã nguồn mở đều vậy, và đây là cách vượt qua:

- **macOS** — chuột phải vào app → **Open** → **Open**. (Nháy đúp sẽ bị từ chối thẳng.)
- **Windows** — SmartScreen hiện hộp xanh → **More info** → **Run anyway**.

> **macOS báo "Tocky Voice bị hỏng, chuyển vào Thùng rác"?** Đây không phải app hỏng thật —
> macOS bản mới đánh dấu quarantine gắt hơn với app tải qua trình duyệt và chưa ký, nên
> chuột phải → Open không đủ. Mở **Terminal**, gõ `xattr -cr "` (có dấu ngoặc kép ở cuối vì
> tên app có khoảng trắng), kéo thả app từ Finder vào cửa sổ Terminal để tự điền đường dẫn,
> gõ thêm `"` để đóng ngoặc, rồi Enter:
> ```sh
> xattr -cr "/Applications/Tocky Voice.app"
> ```
> Mở lại app bình thường sau đó.

### Cách 2 — Nhờ AI agent cài giúp

Dán đoạn này vào Claude Code, Cursor, Codex, hoặc bất kỳ agent nào chạy được lệnh:

```
Clone https://github.com/dangngocbinh/tocky-voice và build cho máy tôi.

  git clone https://github.com/dangngocbinh/tocky-voice
  cd tocky-voice
  pnpm install
  pnpm tauri build

Cần có trước: Node 20+, pnpm, và Rust toolchain (https://rustup.rs).
Trên Ubuntu/Debian cài thêm:
  sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev \
                   libasound2-dev patchelf build-essential libxdo-dev libssl-dev

File cài đặt nằm ở src-tauri/target/release/bundle/. Cài xong mở app lên và làm theo
4 bước hướng dẫn hiện ra lần đầu.
```

### Cách 3 — Tự build

```sh
pnpm install
pnpm tauri build          # file cài đặt nằm ở src-tauri/target/release/bundle/
```

---

## Lần chạy đầu tiên

App dẫn bạn qua 4 bước, và có thể chạy lại bất cứ lúc nào từ
**Cài đặt → Chạy lại hướng dẫn**:

1. **Ngôn ngữ** — tiếng Việt hoặc tiếng Anh (hoặc theo hệ thống).
2. **Cách nhận giọng** — mặc định là chạy **trên máy, miễn phí**: chỉ cần tải model một
   lần, không cần API key. Cần chính xác thì chọn dịch vụ online và dán key.
3. **Quyền** (chỉ macOS) — xem bên dưới.
4. **Thử một lần** — nói một câu, xem chữ hiện ra, rồi bắt đầu dùng thật.

### Nhận giọng trên máy, hay dùng Soniox?

- **Trên máy (mặc định):** miễn phí, không cần mạng, giọng nói không rời máy. Hợp câu ngắn.
  Dùng [TinyASR](https://github.com/dkaraush/tinyasr) của Dmytro Karaush (Apache 2.0),
  tốn khoảng 150 MB RAM khi đang đọc chính tả.
- **Soniox (khuyên dùng khi cần chính xác):** họp dài, nhiều từ tiếng Anh và tên riêng.
  Máy cũng nhẹ hơn vì nhận giọng chạy trên máy chủ của Soniox.

### Lấy key giọng nói

| Nhà cung cấp | Credit miễn phí | Giá streaming | Nên chọn khi |
| --- | --- | --- | --- |
| **Deepgram** — *bắt đầu ở đây* | **$200, không cần thẻ** (~690 giờ) | ~$0.29/giờ | Bạn muốn dùng được ngay mà chưa tốn đồng nào |
| **Soniox** — *chuẩn nhất cho tiếng Việt* | Không có | **$0.12/giờ — rẻ nhất** | Bạn nói tiếng Việt lẫn tiếng Anh trong cùng một câu |
| AssemblyAI | $50, không cần thẻ | $0.15/giờ | Bạn chủ yếu nói tiếng Anh (streaming chưa có tiếng Việt) |

Soniox nghe chuẩn nhất nhưng tính tiền ngay từ phút đầu — bù lại nó rẻ nhất theo giờ.
Deepgram cho $200 miễn phí nên là chỗ bắt đầu hợp lý; khi nào thấy nó nghe sai câu trộn
Việt–Anh thì chuyển sang Soniox. Đổi nhà cung cấp chỉ mất vài giây trong Cài đặt.

Link đăng ký nằm sẵn trong app, ngay cạnh ô nhập key.

### macOS: quyền Accessibility

macOS chặn ứng dụng này gõ chữ vào ứng dụng khác trừ khi bạn cho phép. Thiếu quyền này,
chữ chỉ vào clipboard chứ không bao giờ vào được ứng dụng bạn đang viết.

**System Settings → Privacy & Security → Accessibility** → bật *Tocky Voice*.

> **Đã bật rồi mà app vẫn báo thiếu?** macOS gắn quyền với đúng bản app lúc được cấp, nên
> app cập nhật hoặc build lại là phải cấp lại — trong khi công tắc cũ vẫn hiện **bật**,
> rất dễ hiểu nhầm. Chọn dòng đó, bấm **−**, rồi bấm **+** và thêm app vào lại.
> Tắt/bật công tắc không có tác dụng.

---

## Dùng như thế nào

Bấm phím tắt trong ứng dụng bất kỳ, nói, bấm lại lần nữa. Chữ được dán ngay chỗ con trỏ.

| Việc | macOS | Windows / Linux |
| --- | --- | --- |
| Bắt đầu / dừng | `⌘/` | `Control+Alt+D` |
| Huỷ lần ghi này | `Control+Alt+X` | `Control+Shift+X` |
| Chuyển chế độ | `Control+Alt+M` | `Control+Shift+M` |

Chỉ có một cách bắt đầu: bấm một lần để thu, bấm lần nữa để dán. Không có chế độ giữ phím.

Đổi lại được hết trong **Cài đặt → Phím tắt**.

### Chế độ (Modes)

Một chế độ là một câu lệnh cho AI cộng với cách giao chữ, nên cùng một câu nói có thể ra
những thứ khác nhau. Có sẵn 4 chế độ, và bạn tự thêm được, mỗi cái một phím tắt riêng:

- **Raw** — không qua AI, dán thẳng bản nhận dạng (nhanh nhất, gần như không tốn thêm thời
  gian). Đây là chế độ mặc định: cài xong là chạy được ngay, chưa cần key AI nào.
- **Clean** — sửa chính tả, dấu câu, bỏ từ đệm; giữ nguyên thuật ngữ tiếng Anh
- **Prompt** — viết lại thành một yêu cầu mạch lạc cho AI coding agent
- **Email** — viết lại thành email/tin nhắn công việc trang trọng

### AI viết lại (tuỳ chọn)

Anthropic Claude, OpenAI, Google Gemini, DeepSeek, Qwen, Moonshot Kimi, Zhipu GLM,
MiniMax, Groq, xAI, OpenRouter, Ollama chạy máy nhà, hoặc bất kỳ endpoint nào tương thích
OpenAI. Danh sách model được lấy trực tiếp từ nhà cung cấp bạn chọn, nên model ra hôm nay
là hôm nay chọn được.

Đo trên chế độ *Clean*, câu tiếng Việt có xen thuật ngữ tiếng Anh:

| Nhà cung cấp / model | Thời gian |
| --- | --- |
| DeepSeek `deepseek-v4-flash` | ~1.1 giây |
| OpenAI `gpt-4.1-mini` | ~1.7 giây |

Nếu thấy chậm, kiểm tra xem model có phải loại *reasoning* không: loại đó đốt vài giây để
"suy nghĩ ẩn" — thứ không ai đọc — trước khi trả lời. DeepSeek V4 từ 10.8 giây xuống còn
1.9 giây sau khi tắt phần đó đi, và app giờ tự tắt giúp bạn.

---

## Đọc văn bản bôi đen

Chiều ngược lại: thay vì nói ra chữ, bôi đen chữ để nghe. Mặc định **tắt** — bật ở tab
**Đọc to** trong Cài đặt; chưa bật thì không có phím tắt nào bị chiếm, không cửa sổ nào
được tạo.

| Việc | macOS | Windows / Linux |
| --- | --- | --- |
| Đọc đoạn bôi đen | `⌘⇧/` | `Control+Shift+R` |
| Ra lệnh bằng giọng nói | `⌘⇧.` | `Control+Shift+K` |

Bốn chế độ đọc sẵn có — **nguyên văn**, **tóm tắt**, **giải thích dễ hiểu**, **dịch sang
tiếng Việt** — mỗi chế độ gán được phím tắt riêng, y hệt cách chế độ gõ hoạt động.
**Ra lệnh bằng giọng nói** thì khác: bôi đen, bấm `⌘⇧.`, nói yêu cầu bằng lời của bạn
("tóm tắt rồi đọc cho tôi nghe"), bấm lại — AI làm theo đúng yêu cầu đó và đọc kết quả lên.

| Nhà cung cấp | Giá / bài 2000 chữ | Cần key mới? |
| --- | --- | --- |
| **Soniox** (mặc định) | ~$0.017 | Không — dùng chung key nhận dạng giọng nói |
| Google Gemini | ~$0.02–0.04 | Không — dùng chung key AI viết lại |
| OpenAI | ~$0.03 | Không — dùng chung key AI viết lại |
| ElevenLabs | ~$0.30–0.60 (giọng đẹp nhất) | Có |

Đang đọc thì hiện một thanh nhỏ nổi trên màn hình — tạm dừng, dừng, kéo đi chỗ khác được,
nhớ vị trí cho lần sau. Bấm phím gõ chính tả trong lúc đang đọc sẽ **dừng đọc trước rồi
mới thu âm** — hai việc không bao giờ chạy song song.

**Dữ liệu đi đâu:** văn bản bôi đen được gửi tới nhà cung cấp AI (nếu chọn chế độ có xử
lý trước) và nhà cung cấp đọc mà bạn chọn ở trên — không gửi đi đâu khác. Không lưu lịch
sử các lần đọc.

---

## Giao diện

| | |
| --- | --- |
| <img src="brand/screenshots/providers.png" alt="Chọn nhà cung cấp giọng nói"> | <img src="brand/screenshots/modes.png" alt="Chỉnh chế độ"> |
| **Nhà cung cấp** — badge cho biết cái nào chuẩn tiếng Việt, cái nào miễn phí | **Chế độ** — mỗi chế độ một câu lệnh cho AI và một phím tắt riêng |
| <img src="brand/screenshots/about.png" alt="Tab giới thiệu"> | |
| **Giới thiệu** — link đăng ký thẳng tới từng nhà cung cấp | |

---

## Cập nhật

Phiên bản đang chạy hiện ở tab **Giới thiệu**. Mỗi lần mở app, Tocky Voice tự kiểm tra bản
mới trên GitHub (tắt được ở **Cài đặt → Tự động kiểm tra bản mới**), và bấm **Kiểm tra cập
nhật** trong Giới thiệu để kiểm tra tay bất cứ lúc nào.

- **Windows, Linux (bản AppImage)** — bấm **Cập nhật và khởi động lại** là tải, cài, và mở
  lại app tự động, không cần thao tác gì thêm.
- **macOS** — nút hiện thành **Tải bản mới ↗**, mở thẳng trang Releases để tải tay. App chưa
  ký chứng chỉ nhà phát triển, nên tự thay file `.app` sẽ làm mất quyền Accessibility đã cấp
  trong khi công tắc vẫn hiện "bật" — cùng gốc với lưu ý ở mục
  [Quyền Accessibility](#macos-quyền-accessibility) bên trên, nên bản macOS chọn cách an toàn
  hơn là để bạn tự cài.

Bản `v0.1.0` (trước khi có tính năng này) không tự cập nhật được — cần tải tay một lần từ
trang Releases, các bản sau đó mới tự nâng cấp cho nhau được.

---

## Hỗ trợ nền tảng

App được viết và dùng hằng ngày trên macOS. CI biên dịch và chạy test cả ba nền tảng ở mỗi
lần push, nhưng **Windows và Linux chưa được dùng thử bằng tay** — hãy coi là bản beta và
báo lại giúp nếu có gì hỏng.

| | macOS | Windows | Linux |
| --- | --- | --- | --- |
| Nói → dán chữ | ✅ | ✅ biên dịch được, chưa thử tay | ⚠️ chạy được; clipboard xem ghi chú |
| Phím tắt toàn cục | ✅ | ✅ biên dịch được, chưa thử tay | ✅ trên GNOME; xem ghi chú Wayland |
| Trả focus đúng ứng dụng lúc bắt đầu ghi | ✅ | chưa làm — ẩn overlay đi thì focus tự về, thực tế vẫn đúng | như Windows |
| Quyền file chứa key | `0600` | theo ACL thư mục AppData của tài khoản | `0600` |

**Linux — phím tắt trên Wayland.** Wayland không cho ứng dụng nào giành phím toàn cục,
kể cả khi lời gọi đăng ký báo thành công — nó thành công thật, còn phím thì không bao giờ
tới. Đó đúng là cái bẫy: mọi dòng log đều nói phím tắt đã gắn, mà bấm thì không có gì xảy ra.

Nên trên **GNOME Wayland** app không giành phím nữa, mà **ghi thẳng phím tắt vào cài đặt
bàn phím của GNOME** (`Settings → Keyboard → Custom Shortcuts`), mỗi phím gọi lại chính
binary này kèm một cờ (`tockyvoice --toggle`); lần chạy thứ hai đó được chuyển về app đang
mở. Cài đặt trong app vẫn là nơi duy nhất bạn sửa phím tắt — GNOME chỉ là chỗ chúng được
cất. Trên Wayland **không phải GNOME** (KDE, Sway…) app chưa biết ghi vào đâu, nên màn hình
Cài đặt in sẵn từng dòng lệnh để bạn tự gán trong cài đặt bàn phím của desktop mình.

Ba thứ màn hình Cài đặt trả lời giúp, vì "phím tắt không chạy mà chẳng báo gì" là lỗi khó
mò nhất:

- **Trùng phím** — app đọc luôn toàn bộ phím tắt GNOME đang giữ. Bấm một tổ hợp mà hệ thống
  đã dùng thì nó nói ngay ai đang giữ, thay vì để bạn lưu một phím vĩnh viễn không bao giờ chạy.
- **Nút thử** — bấm "Thử phím tắt" rồi bấm tổ hợp của bạn: app báo phím có tới nơi hay không,
  và **không** ghi âm hay đọc gì trong lúc thử.
- **Gợi ý** — nút "Gợi ý" đưa ra vài tổ hợp đã kiểm tra là còn trống trên chính máy này.

**Linux — hộp thoại "Allow Remote Interaction" hỏi mãi.** Từ GNOME 45, Xwayland chạy với
`-enable-ei-portal`: ứng dụng X11 nào muốn giả lập phím qua XTEST thì Xwayland phải đi xin
quyền hộ nó. Mà Xwayland xin **không kèm `persist_mode`**, nên GNOME không được phép nhớ —
hộp thoại quay lại mỗi lần dán.

Nên app không dán qua XTEST nữa. Nó tự mở phiên **Remote Desktop portal** có
`persist_mode`, nhận về một *restore token* rồi cất ở
`<thư mục config>/portal-restore-token` (quyền `0600`). Hỏi đúng **một lần** sau khi cài —
bật công tắc "Allow Remote Interaction" rồi bấm Share — từ đó im lặng, kể cả sau khi khởi
động lại máy. Portal hỏng hay bị từ chối thì app lùi về XTEST để chữ vẫn được dán.

Phím `Ctrl+V` gửi bằng **keysym** chứ không phải mã phím vật lý, nên layout không phải
QWERTY vẫn dán đúng. Và vì không còn qua XTEST, cái dán này tới được cả ứng dụng Wayland
thuần — trước đây XTEST chỉ với tới ứng dụng X11/XWayland. Riêng clipboard vẫn lùi về X11
vì compositor không hỗ trợ `wlr-data-control`.

---

## API key của bạn được cất ở đâu

Mặc định nằm trong `credentials.json` — quyền `0600`, trong thư mục dữ liệu `0700`, nên
không tài khoản nào khác trên máy đọc được. Không bao giờ nằm trong `settings.json`, và
giao diện chỉ hỏi được là *có key hay chưa*; không có lệnh nào đọc key ra cả.

**Cài đặt → Nhà cung cấp** cho phép chuyển sang keychain của hệ điều hành (Keychain /
Credential Manager / Secret Service). Cách đó an toàn hơn vì hệ điều hành cấp quyền cho
đúng file binary này. Hãy bật **sau khi app đã được ký số**. Với bản macOS chưa ký, keychain
sẽ hỏi **mật khẩu đăng nhập máy** mỗi lần đọc — một công cụ cứ hỏi mật khẩu tài khoản của
bạn là đang tập cho bạn thói quen bị lừa đảo, nên đó không phải mặc định. Chuyển qua lại
đều tự động chuyển key theo.

## Dữ liệu lưu trên máy

macOS: `~/Library/Application Support/pro.mecode.tockyvoice/`
Windows: `%APPDATA%\pro.mecode.tockyvoice\`
Linux: `~/.config/pro.mecode.tockyvoice/`

- `settings.json` — mọi thứ trừ API key
- `credentials.json` — API key, chỉ chủ máy đọc được
- `history.json` — bản gốc và bản đã chỉnh của từng lần nói
- `recordings/` — file WAV từng lần ghi, tự xoá theo số ngày bạn đặt

Không có gì được gửi đi đâu ngoài dịch vụ giọng nói và AI mà bạn tự cấu hình. Không có
telemetry.

---

## Cách hoạt động

```
phím tắt ─▶ thu mic (cpal, 16 kHz mono) ─▶ WebSocket tới dịch vụ STT ─▶ bản nhận dạng
                    │                                                        │
                    └─▶ overlay nổi: sóng âm + chữ hiện dần                   ▼
                                                                AI viết lại (theo chế độ)
                                                                              │
                                                                              ▼
                                                        clipboard + ⌘V vào app đang focus
```

Overlay không bao giờ chiếm focus bàn phím. Đó chính là mấu chốt: ứng dụng bạn đang gõ vẫn
ở phía trước, nên phím dán giả lập rơi vào đó chứ không rơi vào app này.

## Phát triển

```sh
pnpm install
pnpm tauri dev                             # chạy với hot reload
pnpm tauri build --debug --bundles app     # ra file .app cấp quyền được
```

Quyền hệ thống gắn với đường dẫn và chữ ký của binary, nên mọi thứ liên quan tới micro hay
thao tác dán phải chạy qua file .app đã đóng gói — chạy `cargo run` trần sẽ bị từ chối.

> **Chạy app từ terminal trên macOS cho kết quả sai lệch**: tiến trình con của terminal
> thừa hưởng quyền Accessibility của terminal, nên nó báo là đã có quyền trong khi cùng
> bản app đó mở từ Dock thì không. Luôn kiểm chứng bằng cách mở từ Dock.

## Chạy test

```sh
cd src-tauri
cargo test --lib                           # test đơn vị, không cần mạng
```

Các test round-trip gọi API thật nên bị đánh dấu `#[ignore]`. `--test-threads=1` là bắt
buộc: gói miễn phí giới hạn số phiên streaming đồng thời, chạy song song sẽ fail vì lý do
chẳng liên quan gì tới code.

```sh
cd src-tauri
FVT_TEST_WAV=/đường/dẫn/16k-mono.wav \
SONIOX_API_KEY=... DEEPGRAM_API_KEY=... ASSEMBLYAI_API_KEY=... \
cargo test --test stt_provider_round_trip -- --ignored --nocapture --test-threads=1

FVT_LLM_PRESET=deepseek FVT_LLM_MODEL=deepseek-v4-flash FVT_LLM_KEY=sk-... \
FVT_SETTINGS="$HOME/Library/Application Support/pro.mecode.tockyvoice/settings.json" \
cargo test --test mode_round_trip -- --ignored --nocapture --test-threads=1
```

Tạo file âm thanh tiếng Việt để test trên macOS:

```sh
say -v Linh -o sample.aiff "Xin chào, hôm nay tôi sẽ deploy cái API này lên server."
afconvert -f WAVE -d LEI16@16000 -c 1 sample.aiff sample-vi.wav
```

## Phát hành bản mới

Đẩy một tag lên là CI tự build cả bốn cấu hình và tạo draft release:

```sh
git tag v0.1.0 && git push origin v0.1.0
```

---

## Ủng hộ tác giả

Tocky Voice miễn phí và sẽ luôn miễn phí. Nếu nó giúp ích cho bạn, bạn có thể ủng hộ để
tác giả tiếp tục làm những sản phẩm tiếp theo:

<p align="center">
  <img src="brand/donate-qr.png" width="260" alt="Mã VietQR chuyển khoản tới Đặng Ngọc Bình, MB Bank">
</p>

Quét bằng app ngân hàng bất kỳ.

🎓 Tác giả cũng dạy về AI Automation, VibeCode, AI Agent và tự động hoá —
**[xem các khoá học tại ME Code](https://mecode.pro/khoa-hoc)**.

---

## Giấy phép

[MIT](LICENSE) — dùng, sửa, phát hành, bán lại đều được. Điều kiện duy nhất là giữ lại dòng
bản quyền trong mọi bản sao hoặc phần đáng kể của mã nguồn, để công trình vẫn chỉ về nơi
nó bắt đầu.

Fork và dự án của học viên đều được hoan nghênh, không cần xin phép.

Phần mềm này đóng gói sẵn hai bộ font (Be Vietnam Pro và JetBrains Mono), cả hai đều
theo SIL Open Font License 1.1 — giấy phép và dòng bản quyền của chúng nằm trong
**[`licenses/`](licenses/)**. Toàn bộ thư viện phụ thuộc cũng đã được rà: không có
GPL/AGPL nào, nên phát hành bản build theo MIT không phát sinh nghĩa vụ copyleft.


### Về cái tên và logo

Giấy phép MIT bao phủ **mã nguồn**. Nó không cấp quyền với cái tên *Tocky Voice* hay
*Tốc Ký*, tên *ME Code*, hay logo của chúng — những thứ đó thuộc về nhãn hiệu chứ không
thuộc giấy phép bản quyền, và không nằm trong phần được cấp ở trên.

Nói dễ hiểu: xây gì trên nền này cũng được, nhưng hãy đặt tên riêng và icon riêng cho bản
của bạn, đừng phát hành thứ trông như từ chúng tôi ra. Ghi "dựa trên Tocky Voice của ME
Code" thì hoàn toàn ổn và rất được hoan nghênh.

## Góp ý

Báo lỗi hoặc đề xuất ở [GitHub Issues](https://github.com/dangngocbinh/tocky-voice/issues),
hoặc nhắn Zalo [0965095174](https://zalo.me/0965095174).

## Tác giả

Được xây bởi [ME Code](https://mecode.pro) — AI Automation Academy & Product Lab.

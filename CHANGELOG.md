# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Each release's
section here becomes that release's GitHub notes and the text shown in the app's
"what's new" panel — write it for a user, not for a commit log.

**Write the Vietnamese first.** Most people using this app read Vietnamese, and release
notes are read by users, not by the people who wrote the code. English goes in an
`### English` subsection at the end of the same release, as the secondary version.
Entries before 0.4.0 predate this and are English only.

## [Unreleased]

## [0.8.0] - 2026-12-31

### Mới

- **Nhận giọng ngay trên máy, miễn phí** (TinyASR của Dmytro Karaush, Apache 2.0). Không
  cần API key, không cần mạng sau khi tải model (~39 MB cho tiếng Việt), giọng nói không
  rời máy. Đây là mặc định cho người cài mới; ai đang dùng dịch vụ online thì giữ nguyên.
  Cần chính xác (họp dài, nhiều từ tiếng Anh, tên riêng) thì vẫn nên dùng Soniox.
- **Trang Giới thiệu ngắn gọn hơn**, có link mã nguồn trên GitHub và Zalo để góp ý.
- **Cài đặt lần đầu còn 3 bước.**

Bản trên máy mới được thử trên Linux; trên macOS và Windows nếu thấy chưa ổn, nhắn Zalo
góp ý nhé.

### English

- **Free on-device speech recognition** (TinyASR by Dmytro Karaush, Apache 2.0). No API key,
  no network after downloading the model (~39 MB for Vietnamese), and audio stays on your
  computer. It is the default for new installs; existing users keep their current service.
  For accuracy (long meetings, English words, proper names) Soniox is still the better choice.
- **A shorter About page**, with links to the source on GitHub and to Zalo for feedback.
- **First-time setup is down to 3 steps.**

So far the on-device engine has only been tried on Linux.

## [0.7.1] - 2026-12-29

### Sửa lỗi

- **"Xem có gì mới" mở đúng nội dung cập nhật**, không còn mở nhầm Cài đặt. Cập nhật xong
  vẫn xem lại được: bấm vào số phiên bản ở góc trên bên trái.
- **Phím riêng của bộ lọc chỉ áp dụng cho câu đang nói.** Trước đây dùng phím riêng một lần
  là phím nói chung cũng bị đổi sang bộ lọc đó. Nay phím nói chung luôn dùng bộ lọc bạn đã
  chọn trên màn hình chính.

### English

- **"See what's new" opens the release notes** instead of Settings. You can read them again
  after updating: click the version number at the top left.
- **A filter's own shortcut applies to that take only.** It used to switch the main shortcut
  to that filter too. The main shortcut now always uses the filter you selected.

## [0.7.0] - 2026-12-29

### Sửa lỗi

- **Bảng ghi âm không còn biến mất khi dùng màn hình ngoài.** Trước đây, nếu bạn từng kéo
  bảng đi chỗ khác rồi dùng thêm màn hình ngoài, mỗi lần hiện lại nó bị đẩy ra xa hơn cho
  tới khi ra hẳn ngoài màn hình. Nay nó hiện đúng chỗ, và nếu chỗ cũ không còn trên màn hình
  nào thì tự về vị trí mặc định.
- **Bấm bộ lọc nào là dùng đúng bộ lọc đó.** Trước đây tay hơi rê lúc bấm, hoặc bấm khi cửa
  sổ đang nằm sau app khác, thì bộ lọc không được chọn. Đổi bộ lọc giữa lúc đang nói cũng
  có tác dụng ngay cho câu đó.
- **Ô Văn bản hiện chữ AI đã viết lại**, bấm "Xem câu gốc" để so với lời bạn nói. Nếu AI
  không chạy được, app báo rõ lý do.
- **Cập nhật các thư viện bên trong** lên bản đã vá lỗi bảo mật.

### Cải thiện

- **Bấm phím là bảng ghi âm hiện ngay**, báo "Đang mở mic" trong lúc chờ. Nghe tiếng tít
  là mic đã sẵn sàng, bạn cứ nói.
- **Lần nói tiếp theo trong vòng 30 phút, bảng ghi âm hiện nhanh hơn nhiều** vì không phải
  dựng lại từ đầu.
- **Thấy rõ lúc AI đang xử lý.** Chữ đã hiện mà AI còn đang viết lại thì có thanh chạy báo,
  ở cả ô Văn bản lẫn bảng ghi âm.
- **Đổi bộ lọc ngay trên bảng ghi âm.** Bấm vào tên bộ lọc để chọn cái khác trong lúc đang
  nói. Khi bảng đã thu nhỏ, mỗi lần bấm sẽ chuyển sang bộ lọc kế tiếp.
- **Thanh nhỏ hiện được nhiều chữ hơn hẳn.** Chữ hiện thành hai dòng trên thanh rộng
  hơn; nút Dừng và tên bộ lọc thu gọn thành biểu tượng để nhường chỗ.
- **Phím tắt hiện đúng chỗ.** Thẻ bộ lọc chỉ hiện phím riêng của nó, phím nói chung nằm ở
  ô Mic.
- **Tạo bộ lọc dễ hơn.** Gõ, nói hoặc chọn mẫu có sẵn, xem AI viết lại một câu ví dụ, ưng
  thì bấm "Lưu và dùng ngay".

### English

- **The recording panel no longer disappears when you use an external monitor**, and
  returns to its default spot if its old one is off screen.
- **The panel answers the key press right away**, showing "Opening mic" until the beep
  tells you it is listening.
- **It stays ready for 30 minutes after a take**, so the next one appears much faster.
- **Clicking a filter always selects it**, even with a moving hand or from another app, and
  switching mid-sentence applies to that sentence.
- **The Text block shows the AI's version**, with the original one click away, and says why
  when the AI could not run.
- **Bundled libraries are updated** to versions with security fixes.
- **You can see when the AI is still working**, on the main screen and the recording panel.
- **Change the filter on the recording panel**: click its name while you talk. On the slim
  bar, each click moves to the next one.
- **The slim bar shows far more of your words**: two lines on a wider bar, with the stop
  button and filter name folded down to icons.
- **Shortcuts show where they belong**: a filter shows only its own, the main one is on Mic.
- **Adding a filter is easier**: type, speak or pick an example, see what it does to a
  sample, then save and use it.

## [0.6.0] - 2026-12-18

### Mới

- **Một màn hình duy nhất, nhìn là hiểu.** Mic → giọng nói → bộ lọc AI → văn bản được
  vẽ thành một sơ đồ. Lúc bạn nói, chữ hiện ngay trong ô Văn bản, và bấm **Nói thử** ở đó
  là thử được luôn, không cần mở màn hình riêng.
- **Bộ lọc thay cho "chế độ".** Tên gọi dễ hiểu hơn, sắp xếp bằng cách kéo thả. Muốn bộ
  lọc mới thì chỉ cần nói bạn muốn gì, ví dụ "viết gọn, xuống dòng cho dễ nhìn", AI tự
  tạo giúp.
- **Bảng ghi âm kéo đi đâu cũng được.** Lần sau nó hiện lại đúng chỗ bạn để, và có thể thu
  thành một thanh nhỏ để không che màn hình khi bạn đang nói.
- **Cài đặt gọn gàng hơn.** Chia thành các thẻ rõ ràng, phần ít dùng được cất riêng.

### Cải thiện

- **Mở máy lên là app tự chạy ngầm ở khay hệ thống**, không bật cửa sổ làm phiền bạn.
- **Nhẹ hơn nhiều khi chạy ngầm.** App chỉ còn tốn vài chục MB lúc không dùng (trên Linux
  từ hơn 250 MB xuống khoảng 65 MB).
- **Bấm nói là vào việc nhanh hơn, và ít báo lỗi "không kết nối được" hơn.** Nếu lần kết
  nối đầu bị hụt, app tự thử lại, bạn cứ nói bình thường và không mất chữ nào.

### English

- **One screen that explains itself.** Mic → speech → AI filters → text, drawn as a
  single diagram. Your words appear live, and **Try it** lets you test right there.
- **"Modes" are now "filters".** Reorder them by dragging, or create one just by
  describing what you want.
- **A recording panel you can move anywhere**, and shrink into a slim bar so it stays
  out of your way.
- **Tidier settings**, split into clear tabs.
- **Starts quietly in the tray** instead of opening a window.
- **Much lighter in the background** (a few tens of MB; on Linux about 250 MB down to
  65 MB).
- **Faster to start dictating, and fewer "could not connect" errors**: a failed
  connection is retried automatically while your speech keeps buffering.

## [0.5.6] - 2026-11-17

### Mới

- **Chọn được model nhận dạng giọng nói, và model mới tự hiện ra.** Trong Cài đặt → Nhà
  cung cấp, phần Giọng nói giờ có ô **Model**. Danh sách được lấy trực tiếp từ Soniox
  hoặc Deepgram mỗi khi bạn mở, nên hãng ra model mới là bạn chọn được ngay, không phải
  chờ app cập nhật. Chưa có key hoặc mất mạng thì app dùng danh sách có sẵn.
- **Dùng được Soniox v6 (`stt-rt-v6`), chính xác hơn bản trước.** Soniox v6 ra ngày
  3/11/2026: nhận dạng chính xác hơn trên các ngôn ngữ, hiểu ngữ cảnh tốt hơn và nhận
  đa ngôn ngữ mạnh hơn, hợp với câu nói pha tiếng Việt lẫn tiếng Anh. Số tiền và mã số
  cũng được viết sát cách đọc hơn. Giá vẫn như cũ. Bản này mặc định dùng v6, và ai đang
  dùng `stt-rt-preview` (tên cũ không còn trong danh sách của Soniox) được chuyển sang v6
  một lần. Model bạn đã tự chọn thì giữ nguyên. Soniox sẽ ngừng v5 vào 15/12/2026.

### Bảo mật

- Cập nhật các thư viện mã hoá kết nối (`rustls`, `quinn`, chứng chỉ gốc) lên bản vá,
  gồm lỗi chấp nhận chứng chỉ trung gian đã bị thu hồi.

### English

- **Pick the speech model, and new models show up on their own.** Settings → Providers →
  Speech now has a **Model** picker fed live from Soniox or Deepgram, so a model released
  today is selectable today without an app update. With no key or offline it falls back to
  a built-in list.
- **Soniox v6 (`stt-rt-v6`) is available and is the new default.** It is more accurate
  across languages, uses context better and handles mixed-language speech more strongly,
  which suits Vietnamese with English mixed in; prices and codes are written closer to how
  they are spoken. Same price. Anyone still on the retired `stt-rt-preview` is moved to v6
  once; a model you chose yourself is kept. Soniox retires v5 on 15 Dec 2026.
- **Security:** TLS and QUIC dependencies updated to patched releases, including a fix for
  certificate verification accepting distrusted intermediates.

## [0.5.5] - 2026-11-10

### Sửa

- **App không còn ngốn bộ nhớ ngày càng nhiều khi để chạy lâu.** Đóng cửa sổ Cài đặt thì
  nó chỉ ẩn xuống thanh menu, nhưng vẫn vẽ lại sóng âm và chữ mỗi lần bạn nói. macOS
  không giải phóng bộ nhớ của những lần vẽ cho cửa sổ đang ẩn, nên app cứ phình dần: để
  chạy liên tục hai ngày là lên tới 3,6 GB, phải tắt hẳn app mới trả lại. Giờ cửa sổ ẩn
  không vẽ gì nữa, mở lên là cập nhật ngay một lần. Đo thử 200 lượt nói: trước khi sửa
  tăng từ 325 MB lên 930 MB và chưa dừng, sau khi sửa đứng yên khoảng 55 MB.

### English

- **Memory no longer grows the longer the app runs.** Closing the settings window only
  hides it to the menu bar, and it kept redrawing the level meter and transcript on every
  take. WebKit keeps what a hidden page's updates allocate, so the app reached 3.6 GB
  after two days and only quitting gave it back. Hidden windows now skip those updates
  and catch up in one render when shown. Measured over 200 simulated takes: 325 MB to
  930 MB and still climbing before, flat at about 55 MB after.

## [0.5.4] - 2026-09-30

Bản này gần như dành trọn cho Linux. Phím tắt và thao tác dán trên Wayland trước giờ
hỏng theo kiểu khó chịu nhất: **im lặng**. Không báo lỗi, không dòng log nào sai, chỉ là
bấm phím thì không có gì xảy ra.

### Sửa

- **Phím tắt toàn cục giờ chạy thật trên Wayland.** Wayland không cho ứng dụng giành
  phím toàn cục — nhưng lời gọi đăng ký vẫn báo thành công. Nó thành công thật, còn phím
  thì không bao giờ tới. Trên GNOME, phím tắt giờ được ghi thẳng vào cài đặt bàn phím của
  hệ thống; trên Wayland không phải GNOME, màn hình Cài đặt in sẵn từng dòng lệnh để bạn
  tự gán.
- **Phím tắt có dấu cách trong đường dẫn cài đặt thì không chạy.** Nếu app nằm ở thư mục
  có dấu cách (AppImage trong "My Apps" chẳng hạn), lệnh ghi vào GNOME bị từ chối và phím
  tắt được cài với **lệnh rỗng** — bấm không ra gì. Đo trên GNOME 50.
- **Không còn xoá nhầm phím tắt của ứng dụng khác.** Một lần đọc danh sách phím tắt bị
  lỗi tạm thời từng bị hiểu là "không có phím nào", rồi ghi đè lên — cuốn theo phím tắt
  tuỳ chỉnh của mọi ứng dụng khác trên máy.
- **Phím Control không còn kẹt.** Nếu khâu gửi phím dán hỏng giữa chừng, Control bị bỏ lại
  ở trạng thái đang nhấn — cho cả desktop, không riêng app này: phím tiếp theo bạn gõ ở
  bất kỳ cửa sổ nào cũng thành Control+phím đó.
- **Icon khay hệ thống không còn chìm trong thanh đen.** Icon cũ đen tuyền — đúng cho
  macOS, nơi hệ thống tự tô lại, nhưng Linux không làm vậy nên nó vô hình trên thanh trên
  cùng của Ubuntu. Linux và Windows giờ dùng icon màu thương hiệu có viền tối mảnh.

### Mới

- **Hộp thoại "Allow Remote Interaction" chỉ hỏi một lần.** Từ GNOME 45, mỗi lần dán là
  một lần hệ thống hỏi xin quyền. App giờ tự xin quyền có kèm phần "nhớ giùm" — hỏi một
  lần sau khi cài, rồi thôi, kể cả sau khi khởi động lại máy. Đổi lại, thao tác dán giờ
  vào được cả ứng dụng Wayland thuần, thứ trước đây không làm được.
- **Báo trùng phím ngay lúc đặt.** App đọc mọi phím tắt hệ thống đang giữ và nói thẳng ai
  đang chiếm tổ hợp bạn vừa bấm. Trên Wayland hệ thống luôn ăn trước, nên đặt trùng đồng
  nghĩa với phím tắt không bao giờ chạy.
- **Nút thử phím tắt.** Bấm thử và app báo phím có tới nơi hay không — **không** ghi âm,
  không đọc gì trong lúc thử.
- **Gợi ý phím còn trống.** Một nút đưa ra vài tổ hợp đã kiểm là chưa ai dùng trên chính
  máy bạn.

### English

- Global shortcuts now actually work on Wayland: written into GNOME's own keyboard
  settings, since no Wayland client may grab a global key — a fact the registration call
  hides by succeeding anyway.
- An install path containing a space silently produced an **empty** command in GNOME, so
  the shortcut was bound and did nothing. Measured on GNOME 50.
- A transient failure reading GNOME's shortcut list read as "there are none" and was
  written back as such, wiping every other application's custom shortcuts.
- A paste whose keystroke failed part-way left Control held down for the whole desktop.
- The tray icon was black on every pixel — correct on macOS, invisible on Ubuntu's black
  top bar. Linux and Windows get a brand-coloured glyph now.
- The Remote Desktop permission dialog asks once instead of on every paste, and pasting
  reaches native Wayland windows for the first time.
- The settings screen reports shortcut conflicts by name, offers a probe that proves a
  key arrives without recording anything, and suggests combinations verified free.

## [0.5.2] - 2026-09-16

### Mới

- **Giao diện sáng.** Chọn Sáng, Tối, hoặc theo hệ thống — ở màn hình chào mừng lúc cài
  đặt lần đầu, hoặc bất cứ lúc nào trong Cài đặt → Giao diện. Đổi là thấy ngay, kể cả
  bảng nổi lúc đang nói và thanh điều khiển lúc đang đọc.
- **Giao diện tối đỡ tối hơn.** Nền đen gần như tuyệt đối được nâng lên thành than ấm,
  chữ mờ sáng hơn một bậc — nhìn lâu đỡ mỏi mắt, các mảng vẫn phân biệt rõ.
- **Icon app nhìn rõ trên Dock sáng.** Icon cũ trong suốt hoàn toàn, chỉ có nét vàng —
  mà macOS 26 tự phủ nền trắng cho icon trong suốt, nên trên Dock màu sáng nó gần như
  biến mất. Giờ icon có nền than ấm của chính app, nổi rõ trên cả Dock sáng lẫn tối.
- **Nút chép trên bảng nổi.** Chữ đang hiện ra lúc bạn nói giờ chép được ngay, không cần
  chờ dán xong hay mở tab Lịch sử.
- **Tự cập nhật trong app (macOS).** Bản dựng đã được ký số bằng chứng chỉ Apple
  Developer ID và notarize, nên app tự thay thế chính nó được mà không mất quyền
  Accessibility. Thấy bản mới thì bấm **Cập nhật ngay** một lần — app tải, cài, khởi động
  lại, hết. Không còn phải tải `.dmg` về kéo thả lại như trước.
  - Bản dựng chưa ký (tự build ở máy) vẫn tự biết thân phận: app kiểm tra chữ ký lúc chạy,
    nếu chưa ký thì vẫn đưa về trang tải thủ công thay vì tự thay thế và làm mất quyền.
  - **Lần đầu cập nhật từ bản chưa ký lên bản đã ký, macOS sẽ hỏi lại quyền Accessibility
    một lần** — vì hệ điều hành gắn quyền theo chữ ký, mà lần này chữ ký đổi. Chỉ một lần
    duy nhất.
- **Huy hiệu "MỚI" cạnh số phiên bản.** Có bản mới thì dòng `v0.5.0` ở góc trái biến thành
  nút bấm được, bấm vào là tới thẳng chỗ cập nhật. Thanh thông báo trên đầu cũng có luôn
  nút **Cập nhật ngay**, không phải đi tìm.
- **Ghi chú phát hành đọc được.** Phần "Có gì mới" trước đây hiện nguyên ký hiệu Markdown
  thô (`### Sửa lỗi`, `- **...**`); giờ được dựng thành tiêu đề, gạch đầu dòng, chữ đậm và
  khối mã đàng hoàng.

### Sửa lỗi

- **Bảng nổi có một viền tối quanh mép thay vì bóng đổ mềm.** Bóng được vẽ trong một
  khoảng chừa 7px trong khi nó loang rộng gấp năm lần chỗ đó, nên bị cửa sổ trong suốt
  cắt phẳng thành một đường thẳng chạy quanh bảng — nhìn như viền chứ không như bóng.
  Cửa sổ giờ chừa đủ chỗ cho bóng tắt hẳn (đo được: pixel ở mép lệch dưới 1/255 so với
  nền phía sau, tức là mắt không thấy được). Áp dụng cho cả bảng nổi lúc nói lẫn thanh
  điều khiển lúc đọc; kích thước và vị trí bảng trên màn hình không đổi.
- **Mất trắng cả đoạn vừa nói khi kết nối tới dịch vụ nhận dạng bị đứt.** Chữ đã hiện
  trên màn hình rồi mà vẫn mất sạch, không dán được, cũng không có trong Lịch sử. Giờ
  phần chữ đã nhận được luôn được giữ: dán như bình thường, lưu vào Lịch sử, và bảng nổi
  ở lại lâu hơn với nút chép cùng một dòng báo rằng có thể thiếu vài giây cuối. Áp dụng
  cho cả ba kiểu hỏng — kết nối đứt giữa chừng, dịch vụ đóng phiên, và dịch vụ ngừng trả
  lời sau khi bạn bấm dừng.

### English

- **Light theme.** Light, dark, or follow the system — on the welcome screen during
  setup, or any time under Settings → Appearance. The floating overlay and the read-aloud
  player follow it too.
- **The dark theme is less black.** Near-black surfaces lifted to a warm charcoal and
  muted text raised a step, for a panel that is easier to sit in front of.
- **The app icon is visible on a light Dock.** It was fully transparent, and macOS 26
  fills a transparent icon with its own light backing — so it disappeared into a light
  Dock. It now carries the app's own warm charcoal tile.
- **Copy button on the overlay**, so the words on screen can be taken before they are
  delivered anywhere.
- **In-app updates on macOS.** Builds are signed with an Apple Developer ID certificate
  and notarised, so the app can replace itself without losing its Accessibility grant:
  one click on **Update now** downloads, installs and restarts. Unsigned builds detect
  their own signature at runtime and keep sending people to the download page instead.
  Updating from an unsigned build to a signed one asks for Accessibility once more —
  macOS keys that permission to the signature, and this is the release where it changes.
- **A "NEW" badge beside the version**, and an **Update now** button on the banner.
- **Release notes are rendered**, not printed as raw Markdown.
- **Fixed: the floating panels had a dark border instead of a shadow.** The shadow was
  drawn into a 7px margin while spreading five times that, so a transparent window
  clipped it into a straight line all the way round. The windows now reserve enough room
  for it to fade to nothing — measured at under 1/255 from the backdrop at the edge.
- **Fixed: a dropped connection to the speech service lost the whole take.** Words that
  had already appeared on the overlay vanished, with nothing pasted and no history entry.
  Whatever was recognised is now kept — pasted, written to history, and left on screen
  next to the copy button with a note that the last few seconds may be missing.
## [0.5.1] - 2026-09-09

### Sửa lỗi

- **Linux: cài xong app không mở lên được.** Gói `.deb` và `.rpm` cài trót lọt, nhưng
  chạy lên là tắt ngay với dòng `libxdo.so.3: cannot open shared object file`. Gói không
  khai báo hai thư viện app cần lúc chạy — `libxdo` (thứ bơm phím để dán chữ ra) và ALSA
  (thu âm) — nên trình quản lý gói không biết đường cài kèm. Máy nào tình cờ đã có sẵn thì
  chạy được, máy sạch thì chết. Giờ cả hai nằm trong danh sách phụ thuộc của gói.
- **Không kết nối được nhận diện giọng nói khi mạng có IPv6 hỏng.** Bấm Test key thì báo
  nhà cung cấp không trả lời sau 10 giây, trong khi trình duyệt trên cùng máy đó vẫn vào
  mạng bình thường — nên trông như key sai hoặc dịch vụ chết. Máy chủ trả về cả địa chỉ
  IPv6 lẫn IPv4; app thử lần lượt từ trên xuống, mà nếu đường IPv6 của mạng bị chặn kiểu
  im lặng — gói tin bị nuốt, không hề báo lỗi về — thì app ngồi đợi hết giờ ngay ở địa chỉ
  đầu tiên và không bao giờ chạm tới địa chỉ IPv4 vẫn đang tốt. Giờ app chạy đua các địa
  chỉ đúng cách trình duyệt vẫn làm: mỗi địa chỉ được 250 mili-giây trước khi địa chỉ kế
  tiếp vào đua cùng, ai trả lời trước thì dùng. Một họ địa chỉ chết chỉ còn tốn đúng 250
  mili-giây thay vì cả phiên làm việc.
- **Linux/Wayland: không phím tắt nào hoạt động.** App đăng ký phím tắt toàn cục theo
  kiểu X11, mà Wayland thì không giao phím cho kiểu đăng ký đó. Tệ hơn, lệnh đăng ký vẫn
  báo thành công, nên trong log mọi thứ trông hoàn toàn bình thường trong khi không phím
  nào bao giờ nổ. Hầu hết máy Linux giờ chạy Wayland mặc định. Giờ app nhận lệnh từ dòng
  lệnh — `tockyvoice --toggle`, `--cancel`, `--next-mode`, `--read`, `--read-voice`,
  `--mode=<tên>` — và chuyển thẳng vào bản đang chạy. Bạn vào phần cài đặt bàn phím của
  môi trường desktop, thêm phím tắt trỏ tới lệnh đó; đường này do chính compositor bắt
  phím nên chạy được trên Wayland.

### English

### Fixed

- **Linux: the app installed fine and then would not start.** The `.deb` and `.rpm`
  packages installed without complaint, then died on launch with
  `libxdo.so.3: cannot open shared object file`. The packages never declared two
  libraries the app needs at runtime — `libxdo`, which synthesizes the keystrokes that
  paste your text, and ALSA, which records it — so the package manager had no reason to
  pull them in. Machines that happened to have them already worked; clean ones did not.
  Both are now declared as dependencies.
- **Speech recognition would not connect on a network with broken IPv6.** Testing the
  key reported that the provider did not answer within 10 seconds, while a browser on
  the same machine reached the internet perfectly well — so it looked like a bad key or
  a dead service. The provider resolves to both IPv6 and IPv4 addresses, and the app
  tried them strictly in order. Where a network blackholes IPv6 — packets dropped, no
  error ever sent back — the app spent its entire budget waiting on the first address
  and never reached the working IPv4 one. Addresses are now raced the way browsers race
  them: each gets a 250 ms head start before the next joins in, and the first to answer
  wins. A dead address family now costs 250 ms instead of the whole session.
- **Linux/Wayland: none of the hotkeys worked.** The app claimed its global hotkeys the
  X11 way, and Wayland does not deliver keys to that kind of claim. Worse, the claim
  still reported success, so the logs looked entirely healthy while not one hotkey ever
  fired. Wayland is now the default on most Linux desktops. The app now accepts the
  actions on its command line — `tockyvoice --toggle`, `--cancel`, `--next-mode`,
  `--read`, `--read-voice`, `--mode=<id>` — and relays them to the running instance.
  Bind a combination to one of those in your desktop's own keyboard settings: there the
  compositor itself catches the key, which is the part that works on Wayland.

## [0.5.0] - 2026-09-04

### Mới

- **Đọc văn bản bôi đen.** Bôi đen chữ ở bất kỳ đâu, bấm `⌘⇧/` (macOS) hay
  `Control+Shift+R` (Windows/Linux), app đọc cho bạn nghe. Mặc định **tắt** — bật ở tab
  "Đọc to" mới trong Cài đặt.
- Bốn chế độ đọc: nguyên văn, tóm tắt, giải thích dễ hiểu, dịch sang tiếng Việt. Mỗi chế
  độ gán được phím tắt riêng.
- **Ra lệnh bằng giọng nói:** bôi đen rồi bấm `⌘⇧.`, nói yêu cầu ("tóm tắt rồi đọc cho
  tôi nghe"), bấm lại — AI làm theo và đọc kết quả lên, không cần vào Cài đặt chọn chế độ.
  Dùng chung API key bạn đã lưu, không phải đăng ký thêm gì.
- Bốn nhà cung cấp giọng đọc: Soniox (mặc định, rẻ nhất), Gemini, OpenAI, ElevenLabs
  (giọng đẹp nhất, cần key riêng). Đổi được ngay trong tab "Đọc to", có nút "Nghe thử".
- Thanh điều khiển nhỏ nổi trên màn hình lúc đang đọc — tạm dừng, dừng, kéo đi chỗ khác
  được, nhớ vị trí cho lần sau.
- Thêm một màn ở cuối phần cài đặt lần đầu để giới thiệu tính năng này — bỏ qua được
  bằng một cú bấm.
- **Đọc từ clipboard khi không lấy được chữ bôi đen.** Một số app (rõ nhất là Terminal,
  iTerm) không cho app khác copy hộ, nên bấm phím tắt xong thanh điều khiển hiện lên mà
  không có gì để đọc. Giờ nếu trong clipboard đang có sẵn nội dung, app sẽ hỏi "đọc nội
  dung đang có trong clipboard nhé?" — bạn tự `⌘C`/`Ctrl+C` trước rồi bấm phím tắt, mất
  thêm một thao tác nhưng nghe được ở mọi chỗ.

### Sửa lỗi

- **Windows: app kẹt vĩnh viễn ở màn hình "Loading".** Cửa sổ chính mở ra đen thui, chỉ
  có chữ "Loading", không bao giờ vào được giao diện — trong khi phím tắt vẫn chạy và
  micro vẫn nhận. Cửa sổ được tạo *trước* khi phần backend kịp dựng xong kho cài đặt, nên
  câu hỏi đầu tiên của giao diện ("cài đặt của tôi đâu?") bị trả lời là lỗi, và giao diện
  nuốt lỗi đó rồi ngồi đợi mãi một câu trả lời không bao giờ tới. Chạy nhanh hay chậm là
  do may rủi — WebView2 Runtime 152 mở trang sớm hơn nên máy nào cập nhật lên bản đó là
  dính chắc. Giờ cửa sổ chỉ được tạo sau khi backend đã sẵn sàng; và nếu vẫn hỏng vì lý
  do khác, app tự hỏi lại vài lần rồi hiện hẳn lỗi kèm nút "Thử lại" thay vì đứng im.
- **Không còn xoá mất ảnh đang có trong clipboard.** Trước khi lấy chữ bôi đen, app dọn
  clipboard để khỏi đọc nhầm nội dung cũ. Nhưng nếu bạn vừa copy một tấm ảnh hay một
  file, thứ đó bị xoá luôn và không lấy lại được. Giờ app chỉ dọn khi trong clipboard
  đang là chữ — ảnh và file được để nguyên.

### An ninh

- Văn bản bôi đen được gửi tới nhà cung cấp AI và đọc mà bạn chọn ở tab "Đọc to" —
  không gửi đi đâu khác, không lưu lại lịch sử các lần đọc.

### English

- **Read selected text aloud.** Highlight text anywhere, press `⌘⇧/` (macOS) or
  `Control+Shift+R` (Windows/Linux), and the app reads it back to you. Off by default —
  turn it on from the new "Read aloud" tab in Settings.
- **Reads the clipboard when the selection can't be grabbed.** Some apps — terminals
  most of all — refuse to hand over a highlighted passage, so the player came up with
  nothing to read. It now offers to read whatever is already on the clipboard instead:
  copy by hand, press the shortcut, take the offer.
- Four read modes: verbatim, summary, plain-language explanation, translate to
  Vietnamese. Each can have its own hotkey.
- **Spoken instructions:** highlight text, press `⌘⇧.`, say what you want ("summarize
  this and read it to me"), press again — the AI follows the instruction and reads the
  result back, no need to open Settings first. Uses the API key you already saved.
- Four text-to-speech providers: Soniox (default, cheapest), Gemini, OpenAI, and
  ElevenLabs (best voice quality, needs its own key). Switch anytime from the "Read
  aloud" tab, with a "Try it" preview button.
- A small floating control bar appears while reading — pause, stop, drag it anywhere,
  it remembers where you left it.
- A new step at the end of first-run setup introduces the feature — skippable with one
  click.

### Fixed

- **Windows: the app hung on "Loading" forever.** The main window opened black with
  nothing but "Loading" on it and never got any further, even though the hotkeys still
  worked and the microphone was still heard. Tauri creates the window *before* the
  backend has finished standing up its settings store, so the page's very first question
  — "what are my settings?" — could be answered with an error, and the UI swallowed that
  error and waited forever for a reply that was never coming. Whether you lost the race
  was luck; WebView2 Runtime 152 starts the page sooner, so machines that updated to it
  lost it every time. The windows are now created only once the backend is ready, and if
  the call fails for some other reason the app retries and then shows the actual error
  with a "Try again" button instead of sitting there.
- **No longer destroys an image sitting on your clipboard.** Before grabbing the
  selection the app clears the clipboard, so a copy that never lands can't be mistaken
  for one that did. If you had just copied an image or a file, that was wiped out with
  no way to get it back. The clear now happens only when the clipboard holds text.

### Security

- Highlighted text is sent to the AI and text-to-speech providers selected in the
  "Read aloud" tab — nowhere else, and no read-aloud history is kept.

## [0.4.0] - 2026-08-08

### Đã bỏ

- **Bỏ chế độ giữ phím để nói.** Trước đây có hai cách bắt đầu đọc — giữ một phím, hoặc
  bấm một lần rồi bấm lại — nên màn hình nào cũng phải giải thích cả hai, mà một phím
  hiện lên là `F9` thì chẳng nói được nó thuộc kiểu nào. Giờ chỉ còn một cách: bấm để
  bắt đầu, bấm lại để dán.
- Mục **Cài đặt → Giữ để nói** cũng không còn. File cài đặt của bản cũ vẫn đọc được
  bình thường, phần thiết lập cũ chỉ đơn giản là bị bỏ qua. Nếu đó là phím đọc duy nhất
  của bạn thì lần mở app kế tiếp phím mặc định sẽ được trả lại, để bạn không rơi vào
  cảnh không còn cách nào bắt đầu.

### Thay đổi

- Phím đọc mặc định giờ là `⌘/` trên macOS và `Control+Alt+D` trên Windows và Linux.
  Máy đang cài giữ nguyên phím bạn đã đặt.
- **Logo mới:** con nháy ở giữa dạng sóng âm được thay bằng cái micro. Sóng âm và màu
  giữ nguyên.

### Mới

- Video hướng dẫn 50 giây ở bước "thử một lần" của phần cài đặt lần đầu, lồng tiếng
  đúng theo ngôn ngữ bạn chọn cho app.
- Bước "thử một lần" giờ cho chữ hiện ra ngay trong app, nên để chứng minh phím tắt chạy
  được thì không phải mở thêm ứng dụng khác ra dán nữa.
- Phím huỷ giờ được hiện trong phần cài đặt và trong gợi ý phím tắt — phím này vốn đã
  có, chỉ là không chỗ nào nói ra.

### Sửa lỗi

- **Có lúc app đứng mãi ở trạng thái "đang xử lý".** Nếu kết nối tới dịch vụ nhận dạng
  giọng nói chết nửa chừng — máy ngủ, rớt Wi-Fi, VPN kết nối lại — app cứ chờ một câu
  trả lời không bao giờ tới: bảng điều khiển kẹt ở trạng thái bận, nút bị khoá, mà nút
  Huỷ thì thậm chí không hiện ra. Giờ mọi bước trao đổi đều có giới hạn thời gian, một
  lần đọc bị kẹt sẽ dừng sau 20 giây kèm thông báo lỗi rõ ràng, và nút Huỷ dùng được
  trong suốt lần đọc chứ không chỉ lúc đang thu.
- **Mở micro có thể làm treo cả cửa sổ**, không riêng phần đọc. Driver âm thanh bị kẹt
  hoặc tai nghe Bluetooth đang chuyển chế độ sẽ giữ luôn cái luồng vẽ cửa sổ và nhận
  phím tắt. Giờ quá 5 giây là dừng và báo micro không dùng được.
- Lúc khởi động, app hỏi từng thiết bị âm thanh toàn bộ khả năng của nó trước khi hiện
  bất cứ thứ gì — trên máy Windows nhiều thiết bị vào thì đó là vài giây màn hình trắng.
  Việc này giờ chạy nền.
- Kiểm tra cập nhật có thể kẹt ở "Đang kiểm tra…" hết phiên làm việc nếu kết nối tới
  GitHub bị treo. Giờ quá 15 giây là dừng.
- Video hướng dẫn chưa bao giờ hiện được trên bản đã cài — chính sách nội dung của app
  không cho tải media từ ngoài, mà điều này chỉ có bản đóng gói mới áp dụng.
- Gợi ý kiểm tra micro trên macOS lại chỉ sang phần cài đặt riêng tư của Windows.
- Bước "thử một lần" hiện khung kiểm tra micro thêm một lần nữa.
- Ghi chú phát hành chưa bao giờ tới được `latest.json`, nên panel "có gì mới" trong app
  trống trơn ở mọi bản cập nhật.

### English

#### Removed

- Hold-to-talk is gone. There were two ways to dictate — hold a key, or press it once and
  press it again — and having both meant every screen had to explain both, while a key
  shown as `F9` gave no clue which of the two it was. Dictation is now one key: press to
  start, press again to paste.
- Settings → Push to talk is gone with it. A settings file from an older build still
  loads; the old binding is simply ignored. If it was your only dictation key, the
  press-once default is restored on first launch so you are not left with no way in.

#### Changed

- The default dictation key is now `⌘/` on macOS and `Control+Alt+D` on Windows and
  Linux. Existing installs keep whatever key you already had.
- New app icon: the text cursor in the middle of the waveform is now a microphone. The
  waveform and the colour are unchanged.

#### Added

- A 50-second walkthrough video, narrated in the language the app is set to, in the
  "try it" step of first-run setup.
- First-run setup's "try it" step now shows the text land in the app itself, so proving
  the hotkey works no longer means opening a second app to paste into.
- The cancel key is now shown in setup and in the hotkey hints — it existed before but
  nothing on screen said so.

#### Fixed

- A dictation could hang on "transcribing" forever. If the connection to the speech
  provider half-died mid-take — sleeping laptop, dropped wifi, a VPN reconnecting — the
  app waited on an answer that was never coming: the panel stayed busy, the button
  stayed disabled, and Cancel wasn't even on screen. Every step of that conversation is
  now on a clock, a stuck take gives up after 20 seconds with a real error, and Cancel
  is available for the whole take instead of only while recording.
- Opening the microphone could freeze the entire window, not just the dictation. A
  wedged audio driver or a Bluetooth headset switching profiles held up the thread that
  draws the window and answers the hotkeys. Opening now gives up after 5 seconds and
  says the microphone is unavailable.
- Startup asked every audio device for its full capability list before showing anything,
  which on Windows machines with several inputs meant seconds of blank window. That now
  happens in the background.
- The update check could sit on "Checking…" for the rest of the session if the
  connection to GitHub stalled. It now gives up after 15 seconds.
- The walkthrough video never appeared in an installed build — the app's content policy
  allowed no remote media, something only a packaged build enforces.
- The mic-check hint on macOS pointed at Windows privacy settings.
- The "try it" step showed the microphone box a second time.
- Release notes never reached `latest.json`, so the app's "what's new" panel was blank
  for every update.

## [0.3.0] - 2026-07-30

### Added

- First-run setup now checks your microphone before anything else: pick an input and
  say something, and a level meter proves sound is actually arriving before you spend
  a speech-provider key finding out the hard way.
- Saving a speech-provider key now opens a real connection to check it works, right in
  setup — a typo, a revoked key, or an empty balance is reported immediately instead of
  showing up later as a dictation that produces nothing.

### Fixed

- Windows and Linux: the default push-to-talk key didn't work at all on a fresh
  install — it was a macOS-only binding. It's now `F9`, and existing installs are
  migrated to it automatically on next launch.
- Windows and Linux: the other default hotkeys (`Control+Alt+…`) collided with AltGr on
  many keyboard layouts; they're now `Control+Shift+…`.
- Audio input devices that deliver less common sample formats — common on USB audio
  interfaces and "Line in" codecs under Windows — are now supported instead of failing
  to open.
- A microphone that opens but never picks up any sound (muted, blocked by Windows
  privacy settings, or the wrong device) now says so, instead of the dictation panel
  silently closing after a couple of seconds.
- Windows: saving settings no longer logs a spurious autostart warning on every
  keystroke.

## [0.2.1] - 2026-07-28

### Fixed

- Release pipeline: the manifest-verification step needs `contents: write` to read a
  draft release, not `contents: read` — GitHub's API returns 403 otherwise. This release
  exists to prove the v0.2.0 → v0.2.1 update path actually works end to end.

## [0.2.0] - 2026-07-28

### Added

- In-app update check: Tocky Voice checks GitHub for a newer release once per launch
  (toggle in Settings) and shows what changed before you install it.
- Windows and Linux (AppImage) install updates automatically and relaunch. macOS opens
  the release page instead, since installing in place on an unsigned build would break
  the Accessibility permission — see the README for why.
- The running version is now shown in Settings → About.
- README: documented the `xattr -cr` fix for macOS's "app is damaged" Gatekeeper message.

## [0.1.0] - 2026-07-26

### Added

- First public release: hold a key, talk, and the transcript is pasted into whatever
  app has focus.
- Speech-to-text via Deepgram, Soniox or AssemblyAI; optional AI cleanup with Claude,
  OpenAI, Gemini, DeepSeek, Qwen, Kimi, GLM, MiniMax, Groq, xAI, OpenRouter, or a local
  Ollama.
- Four built-in modes — Raw, Clean, Prompt, Email — each with its own hotkey.
- Vietnamese and English interface.
- macOS, Windows and Linux installers.

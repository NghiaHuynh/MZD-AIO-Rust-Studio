# MZD-AIO Rust Studio

Ứng dụng web cho phép cấu hình các tweak **Mazda Connect (CMU)**, kiểm tra mức độ tương thích và an toàn firmware, xem trước trực quan màn hình `800×480`, xác minh nhị phân **Android Auto (`headunit` ARMv7)**, đồng thời **xuất trực tiếp bộ mã nguồn dự án Rust + Tauri v2** và **gói cài đặt USB (`autorun.sh`, `tweaks.sh`, `uninstall.sh`, `checksums.sha256`)** dưới dạng tệp `.zip`.

Dự án được lấy cảm hứng từ [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) với mục tiêu thiết kế lại công cụ desktop từ Electron/AngularJS nặng nề sang kiến trúc **Rust + Tauri v2** gọn nhẹ và kiểm soát kiểu dữ liệu chặt chẽ.

---

## Mục lục

1. [Tính năng chính](#tính-năng-chính)
2. [So sánh Electron cũ và Rust Tauri v2](#so-sánh-electron-cũ-và-rust-tauri-v2)
3. [Bảng tương thích Firmware Mazda Connect](#bảng-tương-thích-firmware-mazda-connect)
4. [Android Auto (`headunit` ARMv7) & Kiểm tra ELF32](#android-auto-headunit-armv7--kiểm-tra-elf32)
5. [Cấu trúc các gói `.zip` xuất ra](#cấu-trúc-các-gói-zip-xuất-ra)
6. [Chạy ứng dụng web cục bộ](#chạy-ứng-dụng-web-cục-bộ)
7. [Biên dịch dự án Rust Tauri v2 sau khi xuất](#biên-dịch-dự-án-rust-tauri-v2-sau-khi-xuất)
8. [Hướng dẫn tạo USB FAT32 & Khôi phục an toàn](#hướng-dẫn-tạo-usb-fat32--khôi-phục-an-toàn)
9. [Ranh giới kỹ thuật & Tuyên bố miễn trừ](#ranh-giới-kỹ-thuật--tuyên-bố-miễn-trừ)
10. [Tham khảo](#tham-khảo)

---

## Tính năng chính

- **Tổng quan & Kiểm tra Firmware CMU**
  - Hỗ trợ tra cứu và lựa chọn các mốc firmware phổ biến từ `55.00.753A` đến `70.00.367A`.
  - Tự động phát hiện và cảnh báo rõ những phiên bản đã bị Mazda khóa thực thi `autorun.sh` qua cổng USB (`59.00.502+`).
  - Hỗ trợ 3 chế độ thực thi kịch bản: **Cài đặt**, **Sao lưu**, và **Gỡ bỏ**.
- **Cấu hình Tweaks cốt lõi (`T01` – `T12`)**
  - Tắt cảnh báo khởi động (*No More Disclaimer*) kèm tùy chỉnh thời gian chờ.
  - Bật cảm ứng khi xe chạy (*Touchscreen While Moving*).
  - Ẩn dòng chữ cảnh báo camera lùi (*Disable Backup Camera Safety Text*).
  - Đồng hồ tốc độ số (*Speedometer*) và phiên bản rút gọn trên thanh trạng thái (*Speedometer Lite*).
  - Bỏ khung ảnh bìa album trống, cuộn vòng danh sách, tạm dừng khi tắt tiếng, sắp xếp/ẩn nguồn phát nhạc, khôi phục SSH an toàn.
  - **T12 — Android Auto (`headunit` ARMv7)** kèm trình đính kèm tệp nhị phân gốc và kiểm tra kiến trúc ELF32 ARM.
  - Tự động bắt xung đột chéo theo thời gian thực (ví dụ: *Speedometer* vs *Speedometer Lite*, *Audio Source Order* vs *Hide Unused Radio Sources*, hoặc Android Auto không chính thức trên firmware `v70+`).
- **Giao diện CMU & Mô phỏng `800×480`**
  - Xem trước trực tiếp màn hình Mazda Connect ở 3 chế độ: **Trang chủ**, **Speedometer**, và **Camera lùi**.
  - Chọn bảng màu có sẵn (Soul Red, Deep Crystal, Amber Sport, Emerald Calm, Graphite Mono) hoặc tùy chỉnh màu nhấn HEX.
  - Chọn hình nền preset hoặc tải ảnh cá nhân (PNG/JPG/WebP) — tự động cắt đúng tỷ lệ `800×480` PNG khi xuất gói USB.
  - Tùy chỉnh thanh trạng thái trong suốt và ẩn khung ảnh album trống.
- **Sao lưu, An toàn & Quản lý Preset**
  - Tùy chọn sao lưu thư mục `/jci` gốc, sinh script `uninstall.sh`, kiểm tra dung lượng trống tối thiểu, chế độ chạy mô phỏng (`DRY_RUN=1`), ghi nhật ký `aio-install.log`, kiểm tra `SHA-256`, và giữ `ID7 Recovery`.
  - Lưu, nạp và xóa preset cục bộ qua `localStorage`, hỗ trợ xuất/nhập tệp cấu hình `.json`.
- **Trình xem mã & Đóng gói `.zip` phía trình duyệt**
  - Duyệt toàn bộ tệp mã nguồn **Rust Tauri v2** và kịch bản **USB POSIX sh** được sinh động theo cấu hình hiện tại.
  - Sao chép nhanh từng tệp hoặc tải lẻ trực tiếp.
  - Đóng gói `.zip` thật ngay trên trình duyệt bằng `JSZip` kết hợp tính toán băm `SHA-256` thật bằng Web Crypto API — dữ liệu và ảnh nền không rời khỏi máy tính của bạn.

---

## So sánh Electron cũ và Rust Tauri v2

| Tiêu chí | MZD-AIO gốc (Electron / AngularJS) | Bản viết lại Rust + Tauri v2 |
| --- | --- | --- |
| Kích thước bộ cài ước tính | ~110 – 180 MB (kèm Chromium) | ~8 – 18 MB (dùng WebView hệ thống) |
| Kiểm tra xung đột tweak | Điều kiện JavaScript lỏng lẻo | Enum & struct Rust chặt chẽ |
| Đóng gói & toàn vẹn tệp | Sao chép trực tiếp bằng Node `fs` | Crate `zip` + băm `sha2` (`checksums.sha256`) |
| Kiểm tra nhị phân Android Auto | Không tích hợp parser trực tiếp | Kiểm tra header `ELF32 ARM (0x28)` trước khi đóng gói |
| Bảo mật IPC | Quyền Node rộng trong renderer | Tauri v2 `capabilities/default.json` tường minh |

---

## Bảng tương thích Firmware Mazda Connect

Tra cứu phiên bản trên xe tại: **Settings → System → About → Version Information**.

| Phiên bản | Khu vực / Năm | Trạng thái USB | Ghi chú |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | Hỗ trợ USB trực tiếp | Nên sao lưu `/jci` gốc trước khi vá. |
| `56.00.513B` | EU · 2016 | Hỗ trợ USB trực tiếp | Bản ổn định phổ biến, hỗ trợ cài `ID7 Recovery`. |
| `58.00.250A` | NA · 2016 | Hỗ trợ USB trực tiếp | Khuyến nghị kiểm tra dung lượng trống `/jci` ≥ 64 MB. |
| `59.00.443C` | GLOBAL · 2017 | Cần giữ ID7 Recovery | Bản cuối cùng cho phép chạy `autorun.sh` trực tiếp qua USB. |
| `59.00.502A` | GLOBAL · 2017 | **Khóa USB** | Cần `ID7 Recovery` cài sẵn hoặc truy cập root qua cổng Serial (USB-to-TTL). |
| `59.00.545A` | EU · 2018 | **Khóa USB** | Tương tự `59.00.502A`. |
| `70.00.100A` | GLOBAL · 2018 | **Khóa USB** | Đã hỗ trợ CarPlay / Android Auto chính hãng (với cụm hub USB tương thích). |
| `70.00.367A` | NA · 2019 | **Khóa USB** | Nên chạy chế độ Sao lưu / Dry-Run để kiểm tra script trước. |

---

## Android Auto (`headunit` ARMv7) & Kiểm tra ELF32

Vì ứng dụng web **không tự động tải hoặc nhúng sẵn tệp nhị phân thực thi của bên thứ ba**, khi bật tweak **T12 — Android Auto (Headunit ARMv7)** bạn cần tự cung cấp tệp `headunit` gốc (biên dịch cho kiến trúc ARM Cortex-A9 32-bit của Mazda CMU) từ máy tính:

1. Mở mục **Tweaks cốt lõi → T12 Android Auto (Headunit ARMv7) → Tham số**.
2. Nhấn **Chọn tệp headunit** và trỏ tới tệp nhị phân hợp lệ lấy từ cộng đồng mã nguồn mở (`Trevelopment/MZD-AIO` hoặc `gartnera/headunit`).
3. Ứng dụng sẽ thực hiện ngay trên trình duyệt:
   - Kiểm tra 4 byte magic ELF (`0x7F 0x45 0x4C 0x46`).
   - Kiểm tra lớp `EI_CLASS = 1` (**32-bit**) và `e_machine = 0x28` (**ARM / ARMv7**).
   - Tính mã băm **SHA-256** thật để hiển thị và ghi vào `checksums.sha256`.
4. Khi chọn **Xuất gói ZIP → Gói USB Cài Đặt (.zip)**, tệp nhị phân sẽ được nhúng nguyên vẹn vào `content/headunit/headunit` với quyền thực thi Unix `755` và `tweaks.sh` sẽ tự sinh bước sao chép vào `/tmp/mnt/data_persist/dev/bin/headunit`.

> **Lưu ý quan trọng:** Nếu xe đang chạy firmware **`70.00.100+`**, không nên cài chồng gói Android Auto không chính thức vì có thể xung đột với Apple CarPlay / Android Auto gốc của Mazda.

---

## Cấu trúc các gói `.zip` xuất ra

### 1. Gói USB Cài Đặt (`<USB_LABEL>_<FIRMWARE>_USB.zip`)

```text
autorun.sh                    # Điểm khởi chạy chuẩn POSIX sh (BusyBox ash)
tweaks.sh                     # Script thực thi tuần tự các tweak và giao diện đã chọn
uninstall.sh                  # Script hoàn tác từ bản sao lưu /jci mới nhất (tùy chọn)
checksums.sha256              # Manifest SHA-256 cho toàn bộ tệp trong gói
README_USB.txt                # Hướng dẫn nhanh khi chép lên USB FAT32
config/
  mzd-aio-config.json         # Bản lưu cấu hình JSON
  theme.css                   # CSS tùy chỉnh bảng màu, thanh trạng thái, album art
content/
  background.png              # Hình nền đã chuẩn hóa kích thước 800×480 PNG
  headunit/
    headunit                  # Nhị phân ARMv7 (chỉ có khi bạn đính kèm ở T12)
```

### 2. Dự án Rust Tauri v2 (`<project-name>-tauri-v2.zip`)

```text
<project-name>/
  README.md
  src/
    tauriBridge.ts            # Tầng gọi invoke() từ React sang Rust (@tauri-apps/api/core)
  src-tauri/
    Cargo.toml                # Khai báo tauri v2, serde, sha2, hex, zip, thiserror
    tauri.conf.json           # Cấu hình cửa sổ, CSP và build pipeline
    capabilities/
      default.json            # Phân quyền command tường minh theo chuẩn Tauri v2
    src/
      main.rs                 # Entrypoint binary desktop
      lib.rs                  # Đăng ký các #[tauri::command]
      firmware_db.rs          # Bảng dữ liệu firmware CMU và cờ khóa USB
      tweak_registry.rs       # Enum typed TweakId và snapshot cấu hình hiện tại
      safety.rs               # Kiểm tra xung đột, verify_elf32_armv7() và sha256_hex()
      script_builder.rs       # Bộ sinh autorun.sh / tweaks.sh trong Rust
      zip_packager.rs         # Đóng gói USB ZIP thật kèm checksums.sha256
  templates/usb/              # Bản sao các script và cấu hình USB đi kèm
```

---

## Chạy ứng dụng web cục bộ

### Yêu cầu
- **Node.js** `>= 20`
- **npm** (hoặc pnpm/bun tương thích)

### Cài đặt & Chạy chế độ phát triển

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ cục bộ do Vite hiển thị (mặc định `http://localhost:3000` hoặc `http://localhost:5173`).

### Kiểm tra kiểu TypeScript & Đóng gói bản web

```bash
npm run lint
npm run build
```

---

## Biên dịch dự án Rust Tauri v2 sau khi xuất

Sau khi tải `<project-name>-tauri-v2.zip` và giải nén:

### Yêu cầu môi trường
- **Rust toolchain** (`rustup`, `cargo >= 1.77`)
- **Node.js** `>= 20` và **npm**
- **Tauri CLI v2** (`npm i -D @tauri-apps/cli` hoặc `cargo install tauri-cli --version "^2"`)
- Các thư viện hệ thống theo nền tảng (trên Linux: `libwebkit2gtk-4.1-dev`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`; trên Windows: Microsoft C++ Build Tools & WebView2).

### Khởi chạy & Đóng gói desktop

```bash
cd <project-name>
npm install
npx tauri dev       # Chạy thử cửa sổ desktop
npx tauri build     # Đóng gói bản cài đặt phát hành (Windows/macOS/Linux)
```

---

## Hướng dẫn tạo USB FAT32 & Khôi phục an toàn

1. Sử dụng USB Flash Drive dung lượng `2 GB – 32 GB`, định dạng chuẩn **FAT32**, đặt nhãn trùng với cấu hình (mặc định `MZD_AIO_RS`).
2. Giải nén toàn bộ nội dung gói **`*_USB.zip`** vào **thư mục gốc** của USB.
3. Kiểm tra toàn vẹn trước khi cắm lên xe:
   ```bash
   sha256sum -c checksums.sha256
   ```
4. Nên chạy thử ở chế độ **`DRY_RUN=1`** trước khi bật ghi thật nếu bạn mới tùy biến script.
5. Rút toàn bộ thiết bị USB khác trên xe, cắm USB đã chuẩn bị, bật khóa điện **ACC** và chờ thông báo hoàn tất. **Không rút USB giữa chừng.**
6. **Hoàn tác / Khôi phục:**
   - Giữ lại thư mục `backups/` sinh ra trên USB sau mỗi lần chạy.
   - Chuyển chế độ ở trang **Firmware** sang **Gỡ bỏ** để xuất gói hoàn tác chạy `uninstall.sh`.
   - Nếu màn hình CMU bị treo logo, giữ tổ hợp nút **`Mute + Nav + Back`** trong 10 giây để ép khởi động lại cứng.

---

## Ranh giới kỹ thuật & Tuyên bố miễn trừ

- Ứng dụng web **không thể** tự biên dịch nhị phân Rust gốc hay ghi trực tiếp lên cổng USB vật lý từ trình duyệt. Công cụ chịu trách nhiệm cấu hình, xác thực, sinh mã nguồn **Rust Tauri v2**, kiểm tra tệp nhị phân **ELF32 ARMv7** do người dùng cung cấp và đóng gói tệp `.zip`.
- Các script sinh ra (`autorun.sh`, `tweaks.sh`, `uninstall.sh`) là kịch bản chuẩn POSIX sh / khung mẫu minh bạch; hãy rà soát kỹ payload từng ứng dụng JCI trước khi áp dụng lên xe thực tế.
- Mọi thao tác can thiệp phần mềm CMU trên xe đều tiềm ẩn rủi ro mất bảo hành hoặc treo hệ thống (bootloop/brick) nếu chọn sai firmware hoặc gián đoạn nguồn điện. Người dùng tự chịu trách nhiệm khi thực hiện trên thiết bị thực.

---

## Tham khảo

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) — Dự án Mazda Connect All-in-One Tweaks gốc.
- [gartnera/headunit](https://github.com/gartnera/headunit) — Mã nguồn Android Auto Headunit cộng đồng cho ARMv7/Linux.
- [Tauri v2 Documentation](https://v2.tauri.app/) — Tài liệu chính thức về kiến trúc, IPC commands và Capabilities của Tauri v2.

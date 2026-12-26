<div align="center">

# MZD-AIO Rust Studio

**Trình cấu hình tweak Mazda Connect (CMU), quy trình liên kết 5 bước, xem trước màn hình 800×480 và xuất mã nguồn Rust + Tauri v2 kèm gói USB ZIP.**

[English](README.md) · [Tiếng Việt](README.vi.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md)

</div>

---

## Giới thiệu (About)

**MZD-AIO Rust Studio** được xây dựng nhằm thiết kế lại công cụ [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) (Mazda All-in-One Tweaks) từ Electron/AngularJS nặng nề sang kiến trúc **Rust + Tauri v2** gọn nhẹ và an toàn kiểu dữ liệu.

Vì trình duyệt không thể tự biên dịch nhị phân Rust gốc hay ghi trực tiếp ra USB vật lý, ứng dụng đóng vai trò không gian cấu hình, kiểm tra xung đột và đóng gói hoàn toàn cục bộ: dẫn dắt theo **chuỗi liên kết 5 bước (`01 → 05`)**, cho xem trước từng dòng mã Rust và POSIX `sh`, xác minh tệp nhị phân **Android Auto (`headunit` ARMv7 ELF32)** do người dùng cung cấp, mô phỏng màn hình `800×480`, và xuất hai tệp `.zip` thật (`*_USB.zip` và `*-tauri-v2.zip`) kèm checksum `SHA-256`.

- **Công nghệ web:** React 19, TypeScript, Vite, Tailwind CSS v4, JSZip, Web Crypto API (`SHA-256`)
- **Kiến trúc đích:** Rust + Tauri v2 (`serde`, `sha2`, `hex`, `zip`, `thiserror`) + BusyBox POSIX `sh`
- **Riêng tư:** Đóng gói 100% trên trình duyệt — ảnh nền, preset và tệp đính kèm không rời khỏi máy tính của bạn

---

## Quy trình liên kết 5 bước (`01 → 05`)

| Bước | Nội dung | Tệp được đóng thêm | Bàn giao sang bước sau |
| --- | --- | --- | --- |
| `01` | Firmware & Chế độ chạy | `firmware_db.rs`, đầu file `autorun.sh`, `README_USB.txt` | Khóa luật tương thích & cờ cảnh báo khóa USB |
| `02` | Tweaks cốt lõi & Android Auto | `tweaks.sh`, `tweak_registry.rs`, `content/headunit/headunit` (nếu đính kèm) | Kiểm tra xung đột & chuyển trạng thái hiển thị sang bước 03 |
| `03` | Giao diện & Hình nền | `config/theme.css`, `content/background.png` (`800×480`) | Kết xuất ảnh nền chuẩn để đưa vào backup/hash |
| `04` | Sao lưu & An toàn | `safety.rs`, `uninstall.sh`, `checksums.sha256`, kiểm tra dung lượng / `DRY_RUN` | Bọc an toàn `/jci` trước khi niêm phong gói |
| `05` | Rà soát & Xuất gói ZIP | `*_USB.zip` và `*-tauri-v2.zip` | Xuất 2 sản phẩm độc lập sẵn sàng sử dụng |

---

## So sánh Electron cũ và Rust Tauri v2

| Tiêu chí | MZD-AIO gốc (Electron / AngularJS) | Bản viết lại Rust + Tauri v2 |
| --- | --- | --- |
| Kích thước bộ cài ước tính | ~110 – 180 MB (kèm Chromium) | ~8 – 18 MB (dùng WebView hệ thống) |
| Kiểm tra xung đột tweak | Điều kiện JavaScript lỏng lẻo | Enum & struct Rust chặt chẽ |
| Đóng gói & toàn vẹn tệp | Sao chép bằng Node `fs` | Crate `zip` + băm `sha2` (`checksums.sha256`) |
| Kiểm tra nhị phân Android Auto | Không tích hợp | Kiểm tra header `ELF32 ARM (0x28)` trước khi đóng gói |
| Bảo mật IPC | Quyền Node rộng trong renderer | Tauri v2 `capabilities/default.json` tường minh |

---

## Bảng tương thích Firmware Mazda Connect

Xem trên xe tại: **Settings → System → About → Version Information**.

| Phiên bản | Khu vực / Năm | Trạng thái USB | Ghi chú |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | Hỗ trợ USB trực tiếp | Nên sao lưu `/jci` gốc trước khi vá. |
| `56.00.513B` | EU · 2016 | Hỗ trợ USB trực tiếp | Bản ổn định phổ biến, hỗ trợ cài `ID7 Recovery`. |
| `58.00.250A` | NA · 2016 | Hỗ trợ USB trực tiếp | Kiểm tra dung lượng trống `/jci` ≥ 64 MB. |
| `59.00.443C` | GLOBAL · 2017 | Cần giữ ID7 Recovery | Bản cuối cho phép chạy `autorun.sh` trực tiếp qua USB. |
| `59.00.502A` | GLOBAL · 2017 | **Khóa USB** | Cần `ID7 Recovery` cài sẵn hoặc Serial root. |
| `59.00.545A` | EU · 2018 | **Khóa USB** | Tương tự `59.00.502A`. |
| `70.00.100A` | GLOBAL · 2018 | **Khóa USB** | Hỗ trợ CarPlay / Android Auto chính hãng (hub USB mới). |
| `70.00.367A` | NA · 2019 | **Khóa USB** | Nên thử chế độ Sao lưu / `DRY_RUN=1` trước. |

---

## Android Auto (`headunit` ARMv7) & Kiểm tra ELF32

Ứng dụng **không** tự tải hay nhúng sẵn tệp nhị phân của bên thứ ba. Để đưa Android Auto vào gói USB ở **T12 — Android Auto (Headunit ARMv7)**:

1. Tải tệp `headunit` ARMv7 hợp lệ từ `Trevelopment/MZD-AIO` hoặc `gartnera/headunit`.
2. Mở **Tweaks cốt lõi → T12 → Tham số → Chọn tệp headunit**.
3. Trình duyệt tự kiểm tra magic ELF (`0x7F 0x45 0x4C 0x46`), lớp **32-bit**, `e_machine = 0x28` (**ARMv7 Cortex-A9**) và tính **`SHA-256`** thật.
4. Khi xuất gói USB `.zip`, tệp được nhúng vào `content/headunit/headunit` (quyền `755`) kèm bước sao chép trong `tweaks.sh`.

> Không cài chồng gói Android Auto không chính thức lên firmware **`70.00.100+`** đã có CarPlay / Android Auto gốc.

---

## Cấu trúc 2 gói `.zip` đầu ra

- **`<USB_LABEL>_<FIRMWARE>_USB.zip`:** `autorun.sh`, `tweaks.sh`, `uninstall.sh` (tùy chọn), `checksums.sha256`, `README_USB.txt`, `config/mzd-aio-config.json`, `config/theme.css`, `content/background.png` (`800×480`), và `content/headunit/headunit` (khi đính kèm).
- **`<project-name>-tauri-v2.zip`:** `README.md`, `src/tauriBridge.ts`, `src-tauri/` (`Cargo.toml`, `tauri.conf.json`, `capabilities/default.json`, `main.rs`, `lib.rs`, `firmware_db.rs`, `tweak_registry.rs`, `safety.rs`, `script_builder.rs`, `zip_packager.rs`) và `templates/usb/`.

---

## Chạy cục bộ & Biên dịch Rust Tauri v2

```bash
# Chạy ứng dụng web
npm install
npm run dev
npm run lint
npm run build

# Biên dịch dự án Rust Tauri v2 sau khi giải nén
cd <project-name>
npm install
npx tauri dev
npx tauri build
```

---

## An toàn USB FAT32 & Khôi phục

1. Định dạng USB (`2 GB – 32 GB`) chuẩn **FAT32** trùng nhãn đã cấu hình (mặc định `MZD_AIO_RS`).
2. Giải nén gói `*_USB.zip` vào thư mục gốc USB và kiểm tra `sha256sum -c checksums.sha256`.
3. Nên thử chế độ **`DRY_RUN=1`** trước khi bật ghi thật.
4. Rút mọi USB khác trên xe, cắm USB, bật **ACC** và không rút giữa chừng.
5. Giữ lại thư mục `backups/` để hoàn tác bằng `uninstall.sh`; nếu treo logo, giữ **`Mute + Nav + Back`** 10 giây để ép khởi động lại CMU.

---

## Ranh giới kỹ thuật & Tham khảo

Ứng dụng web đảm nhiệm cấu hình, xác thực, kiểm tra `ELF32 ARMv7`, sinh mã Rust Tauri v2 và đóng gói `.zip`; việc biên dịch nhị phân desktop và áp dụng lên xe phải thực hiện cục bộ và người dùng tự chịu trách nhiệm rủi ro phần cứng/bảo hành.

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)
- [gartnera/headunit](https://github.com/gartnera/headunit)
- [Tauri v2 Documentation](https://v2.tauri.app/)

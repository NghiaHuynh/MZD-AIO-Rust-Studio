import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  HardDriveDownload,
  ShieldAlert,
} from 'lucide-react';
import { COLOR_SCHEMES, WALLPAPER_PRESETS } from '../data/catalog';
import {
  AioState,
  AttachedBinaryMeta,
  ConflictIssue,
  FirmwareProfile,
  GeneratedFile,
  NavSection,
} from '../types/mzd';
import { getEnabledTweaks } from '../lib/validation';

interface WorkflowViewProps {
  state: AioState;
  activeFirmware: FirmwareProfile;
  issues: ConflictIssue[];
  generatedFiles: GeneratedFile[];
  attachedHeadunit: AttachedBinaryMeta | null;
  onNavigate: (section: NavSection) => void;
  onOpenExportModal: () => void;
}

type StepStatus = 'ready' | 'warning' | 'error';

interface StepDescriptor {
  number: string;
  title: string;
  shortLabel: string;
  section: NavSection;
  actionLabel: string;
  status: StepStatus;
  statusText: string;
  inputFromPrev: string;
  outputToNext: string;
  cumulativeLabel: string;
  selectedNow: string[];
  packedArtifacts: { path: string; note: string }[];
  effectRightNow: string;
  effectOnCar: string;
}

const EXEC_MODE_LABELS = {
  install: 'Cài đặt tweak lên CMU',
  'backup-only': 'Chỉ sao lưu /jci gốc',
  uninstall: 'Gỡ bỏ & hoàn tác từ bản sao lưu',
};

const STATUS_TEXT_COLOR: Record<StepStatus, string> = {
  ready: 'text-[#16A34A]',
  warning: 'text-[#D97706]',
  error: 'text-[#EF4444]',
};

export function WorkflowView({
  state,
  activeFirmware,
  issues,
  generatedFiles,
  attachedHeadunit,
  onNavigate,
  onOpenExportModal,
}: WorkflowViewProps) {
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const enabledTweaks = useMemo(() => getEnabledTweaks(state), [state]);
  const scheme =
    COLOR_SCHEMES.find((c) => c.id === state.theme.schemeId) ?? COLOR_SCHEMES[0];
  const wallpaper =
    WALLPAPER_PRESETS.find((w) => w.id === state.theme.wallpaperPresetId) ??
    WALLPAPER_PRESETS[0];

  const usbFiles = useMemo(
    () => generatedFiles.filter((f) => f.group === 'usb'),
    [generatedFiles]
  );
  const tauriFiles = useMemo(
    () => generatedFiles.filter((f) => f.group === 'tauri'),
    [generatedFiles]
  );

  const errorIssues = issues.filter((i) => i.severity === 'error');
  const warningIssues = issues.filter((i) => i.severity === 'warning');

  const steps: StepDescriptor[] = useMemo(() => {
    const fwStatus: StepStatus = activeFirmware.requiresSerial
      ? 'error'
      : activeFirmware.usbStatus === 'caution'
      ? 'warning'
      : 'ready';

    const tweakErrors = issues.filter(
      (i) =>
        i.severity === 'error' &&
        (i.id.startsWith('conflict-') ||
          i.id === 'aa-v70-conflict' ||
          i.id === 'aa-invalid-elf')
    );
    const tweakWarnings = issues.filter(
      (i) =>
        i.severity === 'warning' &&
        (i.id.startsWith('fw-min-') ||
          i.id === 'aa-missing-binary' ||
          i.id === 'empty-selection')
    );
    const tweakStatus: StepStatus =
      tweakErrors.length > 0
        ? 'error'
        : tweakWarnings.length > 0
        ? 'warning'
        : 'ready';

    const safetyStatus: StepStatus = !state.safety.backupJciBeforePatch
      ? 'warning'
      : 'ready';

    const exportStatus: StepStatus =
      errorIssues.length > 0
        ? 'error'
        : warningIssues.length > 0
        ? 'warning'
        : 'ready';

    const aaEnabled = Boolean(state.tweaks.android_auto?.enabled);

    const step2Packed: { path: string; note: string }[] = [
      {
        path: 'tweaks.sh',
        note: `Chèn tuần tự ${enabledTweaks.length} khối lệnh vá ứng dụng/JCI theo tham số đã chọn.`,
      },
      {
        path: 'src-tauri/src/tweak_registry.rs',
        note: 'Sinh enum TweakId và snapshot struct Rust phục vụ kiểm tra kiểu dữ liệu.',
      },
    ];
    if (aaEnabled) {
      step2Packed.push({
        path: 'content/headunit/headunit',
        note: attachedHeadunit
          ? `Đã đính kèm "${attachedHeadunit.name}" (${attachedHeadunit.isArm32 ? 'ELF32 ARMv7 hợp lệ, quyền 755' : 'CẢNH BÁO: sai kiến trúc'}).`
          : 'Chưa đính kèm tệp thực thi — tweaks.sh sẽ tự bỏ qua bước sao chép binary.',
      });
    }

    const step3Packed: { path: string; note: string }[] = state.theme.enabled
      ? [
          {
            path: 'config/theme.css',
            note: `Ghi đè bảng màu ${scheme.name} (${state.theme.customAccentHex})${state.theme.transparentStatusbar ? ', thanh trạng thái trong suốt' : ''}${state.theme.hideBlankAlbumArt ? ', ẩn khung album trống' : ''}.`,
          },
          {
            path: 'content/background.png',
            note: state.theme.customWallpaperName
              ? `Tự cắt ảnh tải lên "${state.theme.customWallpaperName}" về chuẩn 800×480 PNG.`
              : `Kết xuất nền preset "${wallpaper.name}" thành tệp 800×480 PNG thật.`,
          },
        ]
      : [
          {
            path: '(Bỏ qua gói giao diện)',
            note: 'Đang tắt áp dụng giao diện — giữ nguyên theme và hình nền gốc của xe.',
          },
        ];

    const step4Packed: { path: string; note: string }[] = [
      {
        path: 'src-tauri/src/safety.rs',
        note: 'Chứa luật chặn xung đột, hàm sha256_hex() và verify_elf32_armv7().',
      },
      {
        path: 'autorun.sh (khối kiểm tra)',
        note: `Kiểm tra dung lượng trống /jci >= ${state.safety.verifyFreeSpaceMb} MB · DRY_RUN=${state.safety.includeDryRunMode ? '1' : '0'}.`,
      },
    ];
    if (state.safety.generateUninstallScript) {
      step4Packed.push({
        path: 'uninstall.sh',
        note: 'Kịch bản tự động hoàn tác tệp gốc từ thư mục /backups mới nhất trên USB.',
      });
    }
    if (state.safety.requireChecksumVerification) {
      step4Packed.push({
        path: 'checksums.sha256',
        note: 'Mã băm SHA-256 thật cho từng tệp xuất ra để đối chiếu trước khi flash.',
      });
    }

    // Cumulative artifact count at each milestone
    const c1 = 3; // firmware_db.rs, autorun header, README_USB.txt
    const c2 = c1 + step2Packed.length;
    const c3 = c2 + (state.theme.enabled ? 2 : 0);
    const c4 =
      c3 +
      1 +
      (state.safety.generateUninstallScript ? 1 : 0) +
      (state.safety.requireChecksumVerification ? 1 : 0);
    const c5 = generatedFiles.length + (state.theme.enabled ? 1 : 0) + (aaEnabled && attachedHeadunit ? 1 : 0) + 1;

    return [
      {
        number: '01',
        title: 'Chọn Firmware & Chế độ chạy',
        shortLabel: 'Firmware',
        section: 'firmware',
        actionLabel: 'Mở mục Firmware',
        status: fwStatus,
        statusText: activeFirmware.requiresSerial
          ? 'Khóa USB (cần Serial)'
          : activeFirmware.usbStatus === 'caution'
          ? 'Cần giữ ID7'
          : 'Hỗ trợ USB',
        inputFromPrev: 'Điểm bắt đầu: Thông tin phiên bản CMU đọc từ màn hình xe Mazda.',
        outputToNext: `Khóa luật FW ${activeFirmware.version} (${activeFirmware.requiresSerial ? 'cảnh báo khóa USB' : 'mở quyền USB'}) & chế độ "${state.executionMode}" chuyển sang Bước 02.`,
        cumulativeLabel: `${c1} tệp nền`,
        selectedNow: [
          `Phiên bản: ${activeFirmware.version} (${activeFirmware.region})`,
          `Chế độ: ${EXEC_MODE_LABELS[state.executionMode]}`,
          `Tên dự án Rust: ${state.projectName || 'mzd-aio-rust'}`,
        ],
        packedArtifacts: [
          {
            path: 'src-tauri/src/firmware_db.rs',
            note: `Đóng dấu firmware mục tiêu ${activeFirmware.version} và cờ requires_serial=${String(activeFirmware.requiresSerial)}.`,
          },
          {
            path: 'autorun.sh (phần mở đầu)',
            note: `Cấu hình luồng chạy "${state.executionMode}" và cảnh báo riêng cho đời firmware này.`,
          },
          {
            path: 'README_USB.txt',
            note: `Hướng dẫn cắm USB nhãn ${state.safety.usbVolumeLabel} phù hợp với ${activeFirmware.version}.`,
          },
        ],
        effectRightNow:
          'Xác định giới hạn an toàn ngay từ gốc: phần mềm tự bật hoặc chặn các thao tác rủi ro dựa trên firmware thực tế của xe.',
        effectOnCar: activeFirmware.requiresSerial
          ? 'Firmware này chặn autorun.sh qua USB thường — chỉ áp dụng được nếu xe đã có ID7 Recovery hoặc can thiệp Serial root.'
          : 'Có thể chạy trực tiếp từ USB FAT32 khi bật khóa điện ACC mà không cần tháo taplo.',
      },
      {
        number: '02',
        title: 'Chọn Tweaks cốt lõi & Android Auto',
        shortLabel: 'Tweaks',
        section: 'tweaks',
        actionLabel: 'Mở Tweaks cốt lõi',
        status: tweakStatus,
        statusText:
          tweakErrors.length > 0
            ? `${tweakErrors.length} lỗi xung đột`
            : tweakWarnings.length > 0
            ? `${enabledTweaks.length} · ${tweakWarnings.length} lưu ý`
            : `${enabledTweaks.length} tweaks`,
        inputFromPrev: `Nhận luật tương thích từ Bước 01 (${activeFirmware.version}) để kiểm tra xung đột từng tweak và T12 Android Auto.`,
        outputToNext: `Gửi danh sách ${enabledTweaks.length} tweaks${aaEnabled ? ' (có mục Android Auto)' : ''} sang Bước 03 để đồng bộ hiển thị xem trước.`,
        cumulativeLabel: `${c2} tệp`,
        selectedNow:
          enabledTweaks.length > 0
            ? enabledTweaks.map((t) => `${t.code} · ${t.name}`)
            : ['Chưa bật tweak chức năng nào'],
        packedArtifacts: step2Packed,
        effectRightNow:
          'Biên dịch toàn bộ lựa chọn bật/tắt và tham số thành cấu trúc Rust có kiểu dữ liệu rõ ràng lẫn lệnh POSIX sh minh bạch trong tweaks.sh.',
        effectOnCar:
          enabledTweaks.length > 0
            ? `Khi chạy trên CMU sẽ áp dụng đúng ${enabledTweaks.length} thay đổi đã chọn (ví dụ bỏ cảnh báo, cảm ứng khi chạy, đồng hồ tốc độ số...).`
            : 'Không thay đổi logic ứng dụng nào trên CMU — chỉ áp dụng giao diện hoặc sao lưu nếu có bật.',
      },
      {
        number: '03',
        title: 'Tùy chỉnh Giao diện & Hình nền',
        shortLabel: 'Giao diện',
        section: 'appearance',
        actionLabel: 'Mở Giao diện CMU',
        status: state.theme.enabled ? 'ready' : 'warning',
        statusText: state.theme.enabled ? `${scheme.cmuFolder} · PNG` : 'Đang tắt',
        inputFromPrev: `Nhận trạng thái Speedometer, Camera lùi và Cảnh báo từ Bước 02 để mô phỏng chính xác trên màn hình 800×480.`,
        outputToNext: state.theme.enabled
          ? `Chuyển theme.css + ảnh nền 800×480 PNG sang Bước 04 để tạo bước sao lưu hình nền gốc và tính SHA-256.`
          : 'Không phát sinh thay đổi giao diện; chuyển thẳng cấu hình sang Bước 04.',
        cumulativeLabel: `${c3} tệp`,
        selectedNow: state.theme.enabled
          ? [
              `Bảng màu: ${scheme.name} (${state.theme.customAccentHex})`,
              `Hình nền: ${state.theme.customWallpaperName ?? wallpaper.name}`,
              `Thanh trạng thái trong suốt: ${state.theme.transparentStatusbar ? 'Có' : 'Không'}`,
              `Ẩn khung album trống: ${state.theme.hideBlankAlbumArt ? 'Có' : 'Không'}`,
            ]
          : ['Giữ nguyên theme và hình nền gốc của Mazda Connect'],
        packedArtifacts: step3Packed,
        effectRightNow:
          'Màn hình mô phỏng 800×480 phản ánh trực tiếp độ tương phản chữ và màu nhấn; khi xuất ZIP, ảnh nền được render lại đúng 800×480 PNG.',
        effectOnCar: state.theme.enabled
          ? 'Thay đổi màu sắc nút chọn, nền trang chủ, thanh trạng thái và bỏ khung ảnh bìa xám trống khi nghe nhạc Bluetooth/USB.'
          : 'Không chỉnh sửa CSS hoặc hình nền gốc trên xe.',
      },
      {
        number: '04',
        title: 'Thiết lập Sao lưu & An toàn',
        shortLabel: 'Sao lưu',
        section: 'safety',
        actionLabel: 'Mở Sao lưu & An toàn',
        status: safetyStatus,
        statusText: state.safety.backupJciBeforePatch
          ? `≥ ${state.safety.verifyFreeSpaceMb} MB`
          : 'Thiếu backup',
        inputFromPrev: `Nhận toàn bộ tệp đích từ Bước 02 (tweaks.sh) & Bước 03 (theme/background.png) để bọc cơ chế sao lưu /jci.`,
        outputToNext: `Niêm phong toàn bộ bằng ${state.safety.requireChecksumVerification ? 'SHA-256 + ' : ''}${state.safety.generateUninstallScript ? 'uninstall.sh' : 'log USB'} chuyển sang Bước 05.`,
        cumulativeLabel: `${c4} tệp`,
        selectedNow: [
          `Sao lưu /jci gốc: ${state.safety.backupJciBeforePatch ? 'Bật' : 'Tắt'}`,
          `Tạo uninstall.sh: ${state.safety.generateUninstallScript ? 'Bật' : 'Tắt'}`,
          `SHA-256 checksums: ${state.safety.requireChecksumVerification ? 'Bật' : 'Tắt'}`,
          `Chế độ mô phỏng DRY_RUN: ${state.safety.includeDryRunMode ? 'Bật (an toàn thử nghiệm)' : 'Tắt (ghi thật)'}`,
        ],
        packedArtifacts: step4Packed,
        effectRightNow:
          'Đóng gói thêm hàng rào bảo vệ tự động dừng nếu USB bị lỗi bit (sai SHA-256) hoặc phân vùng /jci trên xe không đủ dung lượng trống.',
        effectOnCar:
          'Lưu lại bản gốc vào thư mục backups/ trên USB trước khi ghi đè file hệ thống để dễ dàng khôi phục nếu phát sinh lỗi.',
      },
      {
        number: '05',
        title: 'Rà soát Mã & Xuất gói ZIP',
        shortLabel: 'Xuất ZIP',
        section: 'code',
        actionLabel: 'Mở Mã Rust & Xuất',
        status: exportStatus,
        statusText:
          errorIssues.length > 0 ? `${errorIssues.length} lỗi chặn` : `${generatedFiles.length} tệp sẵn sàng`,
        inputFromPrev: `Gom trọn kết quả từ Bước 01 → 04 (${tauriFiles.length} file Rust Tauri v2 + ${usbFiles.length} file USB + tài nguyên).`,
        outputToNext: 'Đầu ra cuối cùng: Tải 2 gói .ZIP độc lập (USB FAT32 & Mã nguồn Desktop Rust Tauri v2).',
        cumulativeLabel: `${c5} đầu ra`,
        selectedNow: [
          `Tổng tệp sinh tự động: ${generatedFiles.length} tệp (${tauriFiles.length} Rust/Tauri · ${usbFiles.length} USB)`,
          `Tình trạng kiểm tra: ${errorIssues.length} lỗi nghiêm trọng · ${warningIssues.length} cảnh báo`,
          `Đóng gói 100% cục bộ trên trình duyệt bằng JSZip + Web Crypto API`,
        ],
        packedArtifacts: [
          {
            path: `${state.safety.usbVolumeLabel || 'MZD_AIO'}_${state.firmwareId}_USB.zip`,
            note: 'Gói giải nén thẳng vào gốc USB FAT32 (kèm ảnh 800×480 PNG, SHA-256, và binary headunit nếu đính kèm).',
          },
          {
            path: `${(state.projectName || 'mzd-aio-rust').replace(/[^a-z0-9-_]/gi, '-')}-tauri-v2.zip`,
            note: 'Toàn bộ dự án desktop Rust Tauri v2 hoàn chỉnh sẵn sàng chạy npx tauri dev / build.',
          },
        ],
        effectRightNow:
          'Cho phép kiểm chứng từng dòng lệnh trước khi tải xuống hai gói .zip độc lập phục vụ sử dụng ngay hoặc phát triển tiếp bằng Rust.',
        effectOnCar: state.safety.includeDryRunMode
          ? 'Vì đang bật DRY_RUN=1, lần cắm USB đầu tiên chỉ mô phỏng và ghi log để kiểm tra mà chưa sửa file trên xe.'
          : 'Sau khi giải nén đúng vào USB FAT32 và cắm lên xe, toàn bộ cấu hình đã chọn sẽ được thực thi theo trình tự an toàn.',
      },
    ];
  }, [
    activeFirmware,
    attachedHeadunit,
    enabledTweaks,
    errorIssues.length,
    generatedFiles.length,
    issues,
    scheme,
    state,
    tauriFiles.length,
    usbFiles.length,
    wallpaper,
    warningIssues.length,
  ]);

  const currentStep = steps[activeStepIndex] ?? steps[0];
  const prevStep = activeStepIndex > 0 ? steps[activeStepIndex - 1] : null;
  const nextStep = activeStepIndex < steps.length - 1 ? steps[activeStepIndex + 1] : null;

  const readyStepCount = steps.filter((s) => s.status !== 'error').length;
  const usbExtraCount =
    (state.theme.enabled ? 1 : 0) +
    (state.tweaks.android_auto?.enabled && attachedHeadunit ? 1 : 0) +
    1; // checksums.sha256

  const totalUsbZipEntries = usbFiles.length + usbExtraCount;
  const usbZipName = `${state.safety.usbVolumeLabel || 'MZD_AIO'}_${state.firmwareId}_USB.zip`;
  const rustZipName = `${(state.projectName || 'mzd-aio-rust').replace(/[^a-z0-9-_]/gi, '-')}-tauri-v2.zip`;

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#252C38] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs text-[#94A3B8]">
            Chuỗi xử lý liên kết 01 → 05 · {readyStepCount} / {steps.length} bước không có lỗi chặn
          </p>
          <h2 className="text-2xl font-semibold text-[#F1F5F9] tracking-tight">
            Quy trình từng bước &amp; kết quả cuối cùng nhận được
          </h2>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Mỗi bước nhận dữ liệu từ bước trước, đóng gói thêm thành phần mới và bàn giao sang
            bước sau cho tới khi tạo ra 2 gói `.zip` hoàn chỉnh.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenExportModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C82333] hover:bg-[#E03142] text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Xuất gói ZIP ngay
        </button>
      </section>

      {/* Connected Pipeline Track (Desktop Horizontal / Mobile Vertical) */}
      <section className="bg-[#151A22] border border-[#252C38] rounded-xl p-5 sm:p-6">
        {/* Desktop connected rail */}
        <div className="hidden lg:flex items-start">
          {steps.map((step, index) => {
            const isActive = index === activeStepIndex;
            const isPassed = index < activeStepIndex;
            const statusColor = STATUS_TEXT_COLOR[step.status];

            return (
              <div key={step.number} className="flex items-start flex-1 last:flex-none min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveStepIndex(index)}
                  className="group flex flex-col items-center text-center w-36 shrink-0 focus-visible:outline-none"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-mono text-sm font-semibold tabular-nums border-2 transition-colors ${
                      isActive
                        ? 'bg-[#C82333] border-[#C82333] text-white'
                        : isPassed
                        ? 'bg-[#1B212B] border-[#C82333] text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-[#334155] text-[#94A3B8] group-hover:border-[#64748B]'
                    }`}
                  >
                    {step.number}
                  </div>
                  <p
                    className={`mt-3 text-sm font-semibold leading-snug transition-colors ${
                      isActive ? 'text-white' : 'text-[#CBD5E1] group-hover:text-white'
                    }`}
                  >
                    {step.shortLabel}
                  </p>
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium">
                    {step.status === 'ready' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    ) : step.status === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                    )}
                    <span className={`${statusColor} truncate max-w-[110px]`}>
                      {step.statusText}
                    </span>
                  </div>
                  <span className="mt-1 font-mono text-[10px] text-[#64748B] tabular-nums">
                    {step.cumulativeLabel}
                  </span>
                </button>

                {index < steps.length - 1 && (
                  <div className="flex-1 flex items-center mt-[21px] -mx-2" aria-hidden="true">
                    <div
                      className={`h-[2px] flex-1 transition-colors ${
                        index < activeStepIndex ? 'bg-[#C82333]' : 'bg-[#2A3342]'
                      }`}
                    />
                    <ArrowRight
                      className={`w-3.5 h-3.5 -ml-1.5 shrink-0 transition-colors ${
                        index < activeStepIndex ? 'text-[#C82333]' : 'text-[#475569]'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile/Tablet vertical connected timeline */}
        <div className="lg:hidden space-y-0">
          {steps.map((step, index) => {
            const isActive = index === activeStepIndex;
            const isPassed = index < activeStepIndex;
            const isLast = index === steps.length - 1;
            const statusColor = STATUS_TEXT_COLOR[step.status];

            return (
              <div key={step.number} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    className={`w-8 h-8 rounded-full font-mono text-xs font-semibold tabular-nums border-2 shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#C82333] border-[#C82333] text-white'
                        : isPassed
                        ? 'bg-[#1B212B] border-[#C82333] text-[#F1F5F9]'
                        : 'bg-[#0E1116] border-[#334155] text-[#94A3B8]'
                    }`}
                  >
                    {step.number}
                  </button>
                  {!isLast && (
                    <div
                      className={`w-[2px] flex-1 min-h-[20px] my-1 ${
                        index < activeStepIndex ? 'bg-[#C82333]' : 'bg-[#2A3342]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveStepIndex(index)}
                  className={`flex-1 text-left pb-4 pt-1 flex items-center justify-between gap-2 ${
                    isActive ? 'text-white' : 'text-[#CBD5E1]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className={`text-xs ${statusColor}`}>{step.statusText}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                    {step.cumulativeLabel}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Step Deep Breakdown + Input/Output Handoff Thread */}
      <section className="bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#252C38] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#94A3B8] tabular-nums">
              Bước {currentStep.number} / 05 ·{' '}
              <span className={STATUS_TEXT_COLOR[currentStep.status]}>
                {currentStep.statusText}
              </span>
            </p>
            <h3 className="text-lg font-semibold text-[#F1F5F9]">{currentStep.title}</h3>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(currentStep.section)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            {currentStep.actionLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Continuous Data Handoff Strip: Prev -> Current -> Next */}
        <div className="px-6 py-4 bg-[#11151C] border-b border-[#252C38] grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
          <div className="md:col-span-5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#64748B]">
                Nhận đầu vào từ bước trước
              </span>
              {prevStep && (
                <button
                  type="button"
                  onClick={() => setActiveStepIndex((i) => i - 1)}
                  className="text-[11px] font-mono text-[#94A3B8] hover:text-[#F1F5F9] underline underline-offset-2"
                >
                  ← B{prevStep.number}
                </button>
              )}
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">{currentStep.inputFromPrev}</p>
          </div>

          <div className="hidden md:flex md:col-span-2 items-center justify-center">
            <div className="flex items-center w-full text-[#C82333]">
              <div className="h-[1px] flex-1 bg-[#C82333]/60" />
              <ArrowRight className="w-4 h-4 mx-1 shrink-0" />
              <div className="h-[1px] flex-1 bg-[#C82333]/60" />
            </div>
          </div>

          <div className="md:col-span-5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#64748B]">
                Bàn giao sang bước tiếp theo
              </span>
              {nextStep && (
                <button
                  type="button"
                  onClick={() => setActiveStepIndex((i) => i + 1)}
                  className="text-[11px] font-mono text-[#E03142] hover:text-white underline underline-offset-2"
                >
                  B{nextStep.number} →
                </button>
              )}
            </div>
            <p className="text-[#F1F5F9] leading-relaxed">{currentStep.outputToNext}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#252C38]">
          {/* Col 1: Currently Selected */}
          <div className="p-6 space-y-3">
            <h4 className="text-xs font-semibold text-[#94A3B8]">
              1. Bạn đang chọn gì ở bước này
            </h4>
            <ul className="space-y-2 text-xs text-[#E2E8F0] leading-relaxed">
              {currentStep.selectedNow.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-[#64748B] mt-0.5">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Packed Right Now */}
          <div className="p-6 space-y-3">
            <h4 className="text-xs font-semibold text-[#94A3B8]">
              2. Gói đóng thêm được gì ngay lúc này
            </h4>
            <ul className="space-y-3">
              {currentStep.packedArtifacts.map((artifact) => (
                <li key={artifact.path} className="space-y-0.5">
                  <p className="text-xs font-mono text-[#F1F5F9] break-all">
                    {artifact.path}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {artifact.note}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Immediate Effect */}
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[#94A3B8]">
                3. Tác dụng ngay trong bộ mã nguồn
              </h4>
              <p className="text-xs text-[#E2E8F0] leading-relaxed">
                {currentStep.effectRightNow}
              </p>
            </div>
            <div className="pt-3 border-t border-[#252C38]/70 space-y-1.5">
              <h4 className="text-xs font-semibold text-[#94A3B8]">
                Tác dụng khi áp dụng lên xe Mazda
              </h4>
              <p className="text-xs text-[#E2E8F0] leading-relaxed">
                {currentStep.effectOnCar}
              </p>
            </div>
          </div>
        </div>

        {/* Step Navigation Footer */}
        <div className="px-6 py-3.5 bg-[#11151C] border-t border-[#252C38] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeStepIndex === 0}
            onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
            className="px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            ← Bước trước
          </button>
          <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
            Mắt xích {activeStepIndex + 1} / {steps.length} · Lũy kế {currentStep.cumulativeLabel}
          </span>
          <button
            type="button"
            disabled={activeStepIndex === steps.length - 1}
            onClick={() => setActiveStepIndex((i) => Math.min(steps.length - 1, i + 1))}
            className="px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:text-[#E03142] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            Bước tiếp theo →
          </button>
        </div>
      </section>

      {/* Cumulative Final Result Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#F1F5F9]">
            Kết thúc cả 5 bước: Kết quả cuối cùng bạn nhận được
          </h3>
          <span className="text-xs text-[#94A3B8]">
            {errorIssues.length > 0 ? (
              <span className="text-[#EF4444]">
                Còn {errorIssues.length} lỗi nghiêm trọng cần xem trước khi dùng thật
              </span>
            ) : (
              <span className="text-[#16A34A]">
                Cấu hình hợp lệ · Sẵn sàng xuất cả hai gói ZIP
              </span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Deliverable 1: USB Package */}
          <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#E03142]">
                    <HardDriveDownload className="w-4 h-4" />
                    <span className="text-xs font-semibold">Sản phẩm 1 · Dành cho USB FAT32</span>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#F1F5F9] break-all">
                    {usbZipName}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                  {totalUsbZipEntries} tệp
                </span>
              </div>

              <ul className="space-y-2 border-t border-[#252C38] pt-4 text-xs">
                {usbFiles.map((file) => (
                  <li key={file.path} className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-[#E2E8F0] truncate">{file.path}</span>
                    <span className="text-[11px] text-[#64748B] truncate text-right max-w-[52%]">
                      {file.description}
                    </span>
                  </li>
                ))}
                {state.theme.enabled && (
                  <li className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-[#E2E8F0] truncate">
                      content/background.png
                    </span>
                    <span className="text-[11px] text-[#64748B] truncate text-right">
                      Hình nền 800×480 PNG
                    </span>
                  </li>
                )}
                {state.tweaks.android_auto?.enabled && attachedHeadunit && (
                  <li className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-[#16A34A] truncate">
                      content/headunit/headunit
                    </span>
                    <span className="text-[11px] text-[#94A3B8] truncate text-right">
                      Nhị phân ARMv7 quyền 755
                    </span>
                  </li>
                )}
                <li className="flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[#E2E8F0] truncate">checksums.sha256</span>
                  <span className="text-[11px] text-[#64748B] truncate text-right">
                    Kiểm chứng toàn vẹn SHA-256
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-[#94A3B8] pt-3 border-t border-[#252C38] leading-relaxed">
              <strong className="text-[#F1F5F9]">Kết quả sử dụng:</strong> Giải nén vào gốc USB
              FAT32 (nhãn <span className="font-mono text-[#F1F5F9]">{state.safety.usbVolumeLabel}</span>)
              để kiểm tra <span className="font-mono">sha256sum -c checksums.sha256</span> và áp
              dụng cấu hình đã chọn lên màn hình CMU.
            </p>
          </div>

          {/* Deliverable 2: Rust Tauri v2 Project */}
          <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#60A5FA]">
                    <Code2 className="w-4 h-4" />
                    <span className="text-xs font-semibold">
                      Sản phẩm 2 · Mã nguồn Desktop Rust
                    </span>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#F1F5F9] break-all">
                    {rustZipName}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                  {generatedFiles.length} tệp
                </span>
              </div>

              <ul className="space-y-2 border-t border-[#252C38] pt-4 text-xs">
                {tauriFiles.map((file) => (
                  <li key={file.path} className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-[#E2E8F0] truncate">{file.path}</span>
                    <span className="text-[11px] text-[#64748B] truncate text-right max-w-[52%]">
                      {file.description}
                    </span>
                  </li>
                ))}
                <li className="flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[#94A3B8] truncate">templates/usb/*</span>
                  <span className="text-[11px] text-[#64748B] truncate text-right">
                    Bản sao {usbFiles.length} script USB mẫu
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-[#94A3B8] pt-3 border-t border-[#252C38] leading-relaxed">
              <strong className="text-[#F1F5F9]">Kết quả sử dụng:</strong> Giải nén trên máy
              tính có Rust/Node và chạy <span className="font-mono text-[#F1F5F9]">npx tauri build</span>{' '}
              để biên dịch thành ứng dụng desktop MZD-AIO riêng (~8–18 MB) thay thế Electron.
            </p>
          </div>
        </div>

        {/* Final Checklist & Reality Note */}
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="shrink-0 mt-0.5">
            {errorIssues.length > 0 ? (
              <ShieldAlert className="w-5 h-5 text-[#EF4444]" />
            ) : warningIssues.length > 0 ? (
              <AlertTriangle className="w-5 h-5 text-[#D97706]" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            )}
          </div>
          <div className="space-y-1.5 text-xs text-[#94A3B8] leading-relaxed">
            <p className="text-sm font-medium text-[#F1F5F9]">
              Lưu ý ranh giới trước khi kết thúc quy trình
            </p>
            <p>
              Ứng dụng web chịu trách nhiệm cấu hình, xác minh xung đột, kiểm tra header{' '}
              <span className="font-mono text-[#F1F5F9]">ELF32 ARMv7</span> cho{' '}
              <span className="font-mono text-[#F1F5F9]">headunit</span> do bạn đính kèm, sinh
              mã Rust Tauri v2 và đóng gói hai tệp <span className="font-mono text-[#F1F5F9]">.zip</span>.
              Việc biên dịch binary Rust desktop và chép/kiểm tra thực tế lên xe cần thực hiện
              cục bộ trên máy tính cá nhân của bạn.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

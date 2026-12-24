import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { FIRMWARE_PROFILES } from '../data/catalog';
import { AioState, ConflictIssue, ExecutionMode, FirmwareProfile } from '../types/mzd';

interface FirmwareViewProps {
  state: AioState;
  activeFirmware: FirmwareProfile;
  enabledCount: number;
  issues: ConflictIssue[];
  onChangeFirmware: (firmwareId: string) => void;
  onChangeExecutionMode: (mode: ExecutionMode) => void;
  onChangeProjectName: (name: string) => void;
  onNavigateCode: () => void;
}

const USB_STATUS_LABEL = {
  supported: { text: 'Hỗ trợ USB trực tiếp', color: 'text-[#16A34A]' },
  caution: { text: 'Cần giữ ID7 Recovery', color: 'text-[#D97706]' },
  locked: { text: 'Khóa USB (cần Serial / ID7)', color: 'text-[#EF4444]' },
};

export function FirmwareView({
  state,
  activeFirmware,
  enabledCount,
  issues,
  onChangeFirmware,
  onChangeExecutionMode,
  onChangeProjectName,
  onNavigateCode,
}: FirmwareViewProps) {
  const statusMeta = USB_STATUS_LABEL[activeFirmware.usbStatus];
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return (
    <div className="space-y-8">
      {/* Intro & Project Name */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 bg-[#151A22] border border-[#252C38] rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs text-[#94A3B8]">
              Kiến trúc mục tiêu · Rust + Tauri v2 · Mazda Connect CMU
            </p>
            <h2 className="text-2xl font-semibold text-[#F1F5F9] tracking-tight">
              Thiết kế lại MZD-AIO bằng Rust an toàn và gọn nhẹ
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
              Thay thế Electron nặng nề bằng backend Rust kiểm soát kiểu dữ liệu, kiểm tra
              tương thích firmware và tự động gắn SHA-256 cho gói script USB trước khi triển
              khai trên xe.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#252C38]">
            <div>
              <label
                htmlFor="project-name-input"
                className="block text-xs text-[#94A3B8] mb-1.5"
              >
                Tên crate / dự án Rust
              </label>
              <input
                id="project-name-input"
                type="text"
                value={state.projectName}
                onChange={(e) => onChangeProjectName(e.target.value)}
                placeholder="mzd-aio-rust"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#C82333] transition-colors"
              />
            </div>

            <div>
              <span className="block text-xs text-[#94A3B8] mb-1.5">
                Chế độ chạy kịch bản USB
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0E1116] border border-[#252C38] rounded-lg">
                {(
                  [
                    { id: 'install', label: 'Cài đặt' },
                    { id: 'backup-only', label: 'Sao lưu' },
                    { id: 'uninstall', label: 'Gỡ bỏ' },
                  ] as { id: ExecutionMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeExecutionMode(mode.id)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      state.executionMode === mode.id
                        ? 'bg-[#C82333] text-white'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Summary Snapshot */}
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Tình trạng cấu hình</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#252C38]/70 pb-2.5">
                <dt className="text-[#94A3B8]">Firmware</dt>
                <dd className="font-mono text-[#F1F5F9] tabular-nums">
                  {activeFirmware.version}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#252C38]/70 pb-2.5">
                <dt className="text-[#94A3B8]">Tweaks đang bật</dt>
                <dd className="font-mono text-[#F1F5F9] tabular-nums">{enabledCount}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#252C38]/70 pb-2.5">
                <dt className="text-[#94A3B8]">Lỗi nghiêm trọng</dt>
                <dd
                  className={`font-mono tabular-nums ${
                    errorCount > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]'
                  }`}
                >
                  {errorCount}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#94A3B8]">Cảnh báo an toàn</dt>
                <dd
                  className={`font-mono tabular-nums ${
                    warningCount > 0 ? 'text-[#D97706]' : 'text-[#94A3B8]'
                  }`}
                >
                  {warningCount}
                </dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            onClick={onNavigateCode}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            Xem mã Rust Tauri v2
          </button>
        </div>
      </section>

      {/* Firmware Selector Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#F1F5F9]">
            Chọn phiên bản firmware Mazda Connect (CMU)
          </h3>
          <span className="text-xs text-[#94A3B8]">
            Tra cứu nhanh tại Settings → System → About → Version Information trên xe
          </span>
        </div>

        <div className="bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252C38] text-xs text-[#94A3B8] font-medium">
                  <th className="py-3 px-4">Phiên bản</th>
                  <th className="py-3 px-4">Khu vực / Năm</th>
                  <th className="py-3 px-4">Trạng thái USB</th>
                  <th className="py-3 px-4">Ghi chú kỹ thuật</th>
                </tr>
              </thead>
              <tbody>
                {FIRMWARE_PROFILES.map((fw) => {
                  const selected = fw.id === state.firmwareId;
                  const meta = USB_STATUS_LABEL[fw.usbStatus];
                  return (
                    <tr
                      key={fw.id}
                      onClick={() => onChangeFirmware(fw.id)}
                      className={`border-b border-[#252C38]/60 last:border-b-0 cursor-pointer transition-colors ${
                        selected ? 'bg-[#C82333]/12' : 'hover:bg-[#1B212B]'
                      }`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              selected
                                ? 'border-[#C82333] bg-[#C82333]'
                                : 'border-[#475569]'
                            }`}
                          >
                            {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          <span className="font-mono text-sm font-medium text-[#F1F5F9] tabular-nums">
                            {fw.version}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] whitespace-nowrap font-mono tabular-nums">
                        {fw.region} · {fw.releaseYear}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span className={meta.color}>{meta.text}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] max-w-md">
                        {fw.summary}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Active Firmware Guidance */}
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="shrink-0 mt-0.5">
            {activeFirmware.requiresSerial ? (
              <ShieldAlert className="w-5 h-5 text-[#EF4444]" />
            ) : activeFirmware.usbStatus === 'caution' ? (
              <AlertTriangle className="w-5 h-5 text-[#D97706]" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#F1F5F9]">
              {activeFirmware.version} —{' '}
              <span className={statusMeta.color}>{statusMeta.text}</span>
            </p>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {activeFirmware.guidance}
            </p>
          </div>
        </div>
      </section>

      {/* Active Alerts & Issues */}
      {issues.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-[#F1F5F9]">
            Kiểm tra an toàn &amp; xung đột hiện tại
          </h3>
          <div className="divide-y divide-[#252C38] bg-[#151A22] border border-[#252C38] rounded-xl">
            {issues.map((issue) => (
              <div key={issue.id} className="p-4 flex items-start gap-3">
                {issue.severity === 'error' ? (
                  <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                ) : issue.severity === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[#F1F5F9]">{issue.title}</p>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{issue.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Architecture Comparison Table */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-[#F1F5F9]">
          So sánh MZD-AIO gốc (Electron) và bản viết lại Rust Tauri v2
        </h3>
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#252C38] text-xs text-[#94A3B8] font-medium">
                  <th className="py-3 px-4">Tiêu chí</th>
                  <th className="py-3 px-4">Electron / AngularJS cũ</th>
                  <th className="py-3 px-4">Rust + Tauri v2 (xuất từ studio này)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252C38]/60 text-xs">
                <tr>
                  <td className="py-3 px-4 font-medium text-[#F1F5F9]">Kích thước bộ cài ước tính</td>
                  <td className="py-3 px-4 text-[#94A3B8] font-mono tabular-nums">110 – 180 MB (kèm Chromium)</td>
                  <td className="py-3 px-4 text-[#16A34A] font-mono tabular-nums">8 – 18 MB (dùng WebView hệ thống)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-[#F1F5F9]">Kiểm tra xung đột tweak</td>
                  <td className="py-3 px-4 text-[#94A3B8]">Điều kiện JavaScript lỏng lẻo</td>
                  <td className="py-3 px-4 text-[#F1F5F9]">Enum &amp; struct Rust chặt chẽ, bắt lỗi sớm</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-[#F1F5F9]">Đóng gói &amp; kiểm tra toàn vẹn</td>
                  <td className="py-3 px-4 text-[#94A3B8]">Sao chép file trực tiếp bằng Node fs</td>
                  <td className="py-3 px-4 text-[#F1F5F9]">Crate zip + băm sha2 xuất checksums.sha256</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-[#F1F5F9]">Mô hình bảo mật IPC</td>
                  <td className="py-3 px-4 text-[#94A3B8]">Quyền Node rộng trong renderer</td>
                  <td className="py-3 px-4 text-[#F1F5F9]">Capabilities tường minh theo từng command</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

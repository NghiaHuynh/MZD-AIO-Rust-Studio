import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Code2, HardDriveDownload, Loader2, X } from 'lucide-react';
import { exportRustTauriZip, exportUsbZip } from '../lib/packager';
import { AioState, AttachedBinaryMeta, ConflictIssue, FirmwareProfile } from '../types/mzd';

interface ExportModalProps {
  open: boolean;
  state: AioState;
  activeFirmware: FirmwareProfile;
  enabledCount: number;
  issues: ConflictIssue[];
  attachedHeadunitMeta: AttachedBinaryMeta | null;
  attachedHeadunitBytes: Uint8Array | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ExportModal({
  open,
  state,
  activeFirmware,
  enabledCount,
  issues,
  attachedHeadunitMeta,
  attachedHeadunitBytes,
  onClose,
  onSuccess,
}: ExportModalProps) {
  const [busy, setBusy] = useState<'usb' | 'rust' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const conflictErrors = issues.filter(
    (i) =>
      i.id.startsWith('conflict-') ||
      i.id === 'aa-v70-conflict' ||
      i.id === 'aa-invalid-elf'
  );

  async function handleExportUsb() {
    setError(null);
    setBusy('usb');
    try {
      const result = await exportUsbZip(state, attachedHeadunitBytes);
      onSuccess(
        `Đã tải ${result.filename} (${result.fileCount} tệp${
          result.embeddedHeadunit && attachedHeadunitMeta
            ? ` · kèm ${attachedHeadunitMeta.name}`
            : ''
        } · SHA-256 ${result.shaPreview}…)`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đóng gói USB ZIP.');
    } finally {
      setBusy(null);
    }
  }

  async function handleExportRust() {
    setError(null);
    setBusy('rust');
    try {
      const result = await exportRustTauriZip(state);
      onSuccess(`Đã tải dự án Rust Tauri v2: ${result.filename} (${result.fileCount} tệp)`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đóng gói mã nguồn Rust.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-xl bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#252C38] flex items-center justify-between">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-[#F1F5F9]">
              Xuất gói ZIP
            </h2>
            <p className="text-xs text-[#94A3B8] font-mono tabular-nums mt-0.5">
              {activeFirmware.version} · {enabledCount} tweaks · {state.executionMode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1B212B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {conflictErrors.length > 0 && (
            <div className="p-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-medium text-[#FCA5A5]">
                  Còn {conflictErrors.length} xung đột tweak chưa được xử lý
                </p>
                <p className="text-[#94A3B8]">
                  Script autorun.sh sẽ tự động dừng để bảo vệ CMU. Bạn nên tắt một trong các
                  tweak xung đột trước khi cài trên xe.
                </p>
              </div>
            </div>
          )}

          {activeFirmware.requiresSerial && (
            <div className="p-4 rounded-lg bg-[#D97706]/10 border border-[#D97706]/35 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <p className="text-xs text-[#FDE68A] leading-relaxed">
                Lưu ý: Firmware <span className="font-mono">{activeFirmware.version}</span> đã
                chặn autorun qua USB mặc định. Chỉ dùng gói USB sau khi có ID7 Recovery hoặc
                kết nối Serial root.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Option 1: USB Bundle */}
            <div className="p-4 rounded-xl bg-[#0E1116] border border-[#252C38] flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <HardDriveDownload className="w-5 h-5 text-[#E03142]" />
                <h3 className="text-sm font-semibold text-[#F1F5F9]">Gói USB Cài Đặt</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Gồm autorun.sh, tweaks.sh, uninstall.sh, theme.css, ảnh nền 800×480 PNG và
                  checksums.sha256 thật.
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleExportUsb}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#C82333] hover:bg-[#E03142] disabled:opacity-50 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                {busy === 'usb' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Đang tạo ZIP…
                  </>
                ) : (
                  'Tải gói USB (.zip)'
                )}
              </button>
            </div>

            {/* Option 2: Rust Tauri v2 Project */}
            <div className="p-4 rounded-xl bg-[#0E1116] border border-[#252C38] flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <Code2 className="w-5 h-5 text-[#60A5FA]" />
                <h3 className="text-sm font-semibold text-[#F1F5F9]">
                  Dự án Rust Tauri v2
                </h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Mã nguồn src-tauri đầy đủ (Cargo.toml, capabilities, commands, zip packager)
                  kèm template USB để build bằng cargo tauri build.
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleExportRust}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] disabled:opacity-50 text-[#F1F5F9] rounded-lg transition-colors whitespace-nowrap"
              >
                {busy === 'rust' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Đang nén mã nguồn…
                  </>
                ) : (
                  'Tải mã Rust (.zip)'
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
            <span>
              Tất cả tệp được tạo và tính SHA-256 trực tiếp trên trình duyệt — dữ liệu không rời
              khỏi máy bạn.
            </span>
          </div>

          {error && <p className="text-xs text-[#EF4444]">{error}</p>}
        </div>
      </div>
    </div>
  );
}

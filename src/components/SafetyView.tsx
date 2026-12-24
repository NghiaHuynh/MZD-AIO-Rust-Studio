import { ChangeEvent, useRef, useState } from 'react';
import { Download, FolderUp, Save, Trash2 } from 'lucide-react';
import { AioState, FirmwareProfile, SavedPreset } from '../types/mzd';

interface SafetyViewProps {
  state: AioState;
  activeFirmware: FirmwareProfile;
  presets: SavedPreset[];
  onUpdateSafety: (patch: Partial<AioState['safety']>) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
}

export function SafetyView({
  state,
  activeFirmware,
  presets,
  onUpdateSafety,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onExportJson,
  onImportJson,
}: SafetyViewProps) {
  const [presetName, setPresetName] = useState('');
  const importInputRef = useRef<HTMLInputElement>(null);

  function handleSaveClick() {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const safetyToggles: {
    key: keyof AioState['safety'];
    title: string;
    desc: string;
  }[] = [
    {
      key: 'backupJciBeforePatch',
      title: 'Sao lưu tệp /jci gốc trước khi vá',
      desc: 'Tự động lưu bản sao các file sẽ chỉnh sửa vào thư mục /backups trên USB.',
    },
    {
      key: 'generateUninstallScript',
      title: 'Sinh kèm script khôi phục uninstall.sh',
      desc: 'Cho phép hoàn tác từ bản sao lưu mới nhất chỉ bằng một thao tác chạy script.',
    },
    {
      key: 'requireChecksumVerification',
      title: 'Xác minh mã băm SHA-256 trước khi chạy',
      desc: 'Ghi checksums.sha256 vào gói ZIP và kiểm tra toàn vẹn ngay trong autorun.sh.',
    },
    {
      key: 'enableLoggingToUsb',
      title: 'Ghi nhật ký aio-install.log ra USB',
      desc: 'Lưu thời gian và trạng thái từng bước để dễ chẩn đoán nếu gặp lỗi.',
    },
    {
      key: 'includeDryRunMode',
      title: 'Chế độ mô phỏng an toàn (DRY_RUN=1)',
      desc: 'Chỉ kiểm tra dung lượng, SHA-256 và in lệnh mà không mount / rw hay ghi đè file.',
    },
    {
      key: 'preserveId7Recovery',
      title: 'Kiểm tra và giữ ID7 Recovery',
      desc: activeFirmware.supportsId7Recovery
        ? `Khuyến nghị cao trên ${activeFirmware.version} để bảo vệ quyền cài tweak về sau.`
        : `Firmware ${activeFirmware.version} không cài mới được ID7 trực tiếp qua USB.`,
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Safety Parameters */}
      <div className="xl:col-span-7 space-y-6">
        <section className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5F9]">
              Chính sách an toàn &amp; sao lưu CMU
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Mọi tùy chọn bên dưới được đồng bộ trực tiếp sang script autorun.sh, tweaks.sh và
              module Rust safety.rs.
            </p>
          </div>

          <div className="divide-y divide-[#252C38]">
            {safetyToggles.map((item) => {
              const checked = Boolean(state.safety[item.key]);
              return (
                <div
                  key={item.key}
                  className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-[#F1F5F9]">{item.title}</p>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={item.title}
                    onClick={() => onUpdateSafety({ [item.key]: !checked })}
                    className={`mt-0.5 relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                      checked
                        ? 'bg-[#C82333] border-[#C82333]'
                        : 'bg-[#0E1116] border-[#334155]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Numeric & Volume Label Settings */}
        <section className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="usb-label"
              className="block text-xs text-[#94A3B8] mb-1.5"
            >
              Nhãn ổ đĩa USB (FAT32)
            </label>
            <input
              id="usb-label"
              type="text"
              maxLength={11}
              value={state.safety.usbVolumeLabel}
              onChange={(e) =>
                onUpdateSafety({
                  usbVolumeLabel: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''),
                })
              }
              className="w-full px-3 py-2 text-sm font-mono bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#C82333]"
            />
            <p className="text-[11px] text-[#64748B] mt-1">Tối đa 11 ký tự in hoa chuẩn FAT32.</p>
          </div>

          <div>
            <label
              htmlFor="free-space-mb"
              className="block text-xs text-[#94A3B8] mb-1.5"
            >
              Dung lượng trống tối thiểu trên /jci (MB)
            </label>
            <input
              id="free-space-mb"
              type="number"
              min={16}
              max={512}
              step={8}
              value={state.safety.verifyFreeSpaceMb}
              onChange={(e) =>
                onUpdateSafety({ verifyFreeSpaceMb: Math.max(16, Number(e.target.value) || 64) })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#C82333]"
            />
            <p className="text-[11px] text-[#64748B] mt-1">
              Khuyến nghị từ 64 MB trở lên khi cài kèm Speedometer và hình nền.
            </p>
          </div>
        </section>
      </div>

      {/* Right: Local Presets & JSON Backup */}
      <div className="xl:col-span-5 space-y-6">
        <section className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">
              Lưu &amp; khôi phục cấu hình (localStorage)
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Tạo preset cho từng dòng xe hoặc xuất file JSON chia sẻ cho thành viên khác.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveClick();
              }}
              placeholder="Ví dụ: Mazda3 2017 EU"
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#C82333]"
            />
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={!presetName.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#C82333] hover:bg-[#E03142] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              Lưu preset
            </button>
          </div>

          {presets.length === 0 ? (
            <div className="py-6 text-center border border-dashed border-[#252C38] rounded-lg">
              <p className="text-xs text-[#64748B]">Chưa có preset nào được lưu trên trình duyệt.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#252C38] border border-[#252C38] rounded-lg bg-[#0E1116]">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onLoadPreset(preset)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <p className="text-xs font-medium text-[#F1F5F9] group-hover:text-[#E03142] truncate transition-colors">
                      {preset.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {preset.firmwareId} · {preset.enabledCount} tweaks · {preset.savedAt}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`Xóa preset ${preset.name}`}
                    className="p-1.5 text-[#64748B] hover:text-[#EF4444] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#252C38]">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <FolderUp className="w-3.5 h-3.5" />
              Nhập JSON
            </button>
          </div>
        </section>

        {/* Recovery Checklist */}
        <section className="bg-[#151A22] border border-[#252C38] rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-[#F1F5F9]">Quy trình khôi phục an toàn</h3>
          <ol className="space-y-2.5 text-xs text-[#94A3B8] list-decimal list-inside leading-relaxed">
            <li>Giữ nguyên thư mục <span className="font-mono text-[#F1F5F9]">backups/</span> sinh ra trên USB sau mỗi lần chạy.</li>
            <li>Đổi chế độ trên trang Firmware sang <span className="text-[#F1F5F9]">Gỡ bỏ</span> nếu muốn tạo USB hoàn tác.</li>
            <li>Trong tình huống treo logo, giữ tổ hợp nút <span className="font-mono text-[#F1F5F9]">Mute + Nav + Back</span> trong 10 giây để ép khởi động lại CMU.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}

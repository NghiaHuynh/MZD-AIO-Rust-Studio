import { ExternalLink, Globe, Info, ShieldAlert, X } from 'lucide-react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const README_LANGS = [
  { code: 'EN', label: 'English', file: 'README.md' },
  { code: 'VI', label: 'Tiếng Việt', file: 'README.vi.md' },
  { code: 'ZH', label: '简体中文', file: 'README.zh-CN.md' },
  { code: 'JA', label: '日本語', file: 'README.ja.md' },
  { code: 'ES', label: 'Español', file: 'README.es.md' },
];

export function AboutModal({ open, onClose }: AboutModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="w-full max-w-lg bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#252C38] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#E03142]" />
            <h2 id="about-modal-title" className="text-base font-semibold text-[#F1F5F9]">
              Giới thiệu · About MZD-AIO Rust Studio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại giới thiệu"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1B212B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs text-[#94A3B8] leading-relaxed">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#F1F5F9]">
              Thiết kế lại MZD-AIO theo hướng Rust + Tauri v2 gọn nhẹ và minh bạch
            </p>
            <p>
              Lấy cảm hứng từ dự án cộng đồng{' '}
              <span className="text-[#F1F5F9]">Trevelopment/MZD-AIO</span>, ứng dụng web này giúp
              bạn đi qua chuỗi cấu hình liên kết 5 bước (<span className="font-mono text-[#F1F5F9]">01 → 05</span>),
              mô phỏng màn hình CMU <span className="font-mono text-[#F1F5F9]">800×480</span>, xác
              minh nhị phân <span className="font-mono text-[#F1F5F9]">ELF32 ARMv7</span> cho
              Android Auto do bạn cung cấp và đóng gói trực tiếp hai tệp{' '}
              <span className="font-mono text-[#F1F5F9]">.zip</span> kèm checksum{' '}
              <span className="font-mono text-[#F1F5F9]">SHA-256</span> ngay trên trình duyệt.
            </p>
          </div>

          <div className="pt-4 border-t border-[#252C38] space-y-2">
            <div className="flex items-center gap-1.5 text-[#F1F5F9] font-medium">
              <Globe className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>Tài liệu README đa ngôn ngữ (GitHub)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11px]">
              {README_LANGS.map((lang) => (
                <div
                  key={lang.file}
                  className="px-2.5 py-1.5 rounded bg-[#0E1116] border border-[#252C38] flex items-center justify-between gap-2"
                >
                  <span className="text-[#CBD5E1]">{lang.label}</span>
                  <span className="text-[#64748B]">{lang.file}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#252C38] space-y-2">
            <p className="font-medium text-[#F1F5F9]">Liên kết nguồn mở &amp; tham khảo</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <a
                href="https://github.com/Trevelopment/MZD-AIO"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#E03142] transition-colors"
              >
                Trevelopment/MZD-AIO
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://github.com/gartnera/headunit"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#E03142] transition-colors"
              >
                gartnera/headunit
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://v2.tauri.app/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#E03142] transition-colors"
              >
                Tauri v2 Docs
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#0E1116] border border-[#252C38] flex items-start gap-2.5 text-[11px]">
            <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <p>
              Toàn bộ thao tác đóng gói và tính băm chạy 100% cục bộ trên trình duyệt. Can thiệp
              phần mềm CMU trên xe thực tế luôn tiềm ẩn rủi ro mất bảo hành hoặc bootloop; vui
              lòng kiểm tra kỹ script và thử <span className="font-mono text-[#F1F5F9]">DRY_RUN=1</span>{' '}
              trước khi áp dụng.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

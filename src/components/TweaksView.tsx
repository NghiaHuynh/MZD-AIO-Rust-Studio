import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { TWEAK_CATALOG, TWEAK_CATEGORIES } from '../data/catalog';
import {
  AioState,
  AttachedBinaryMeta,
  ConflictIssue,
  TweakCategory,
  TweakMode,
} from '../types/mzd';

interface TweaksViewProps {
  state: AioState;
  issues: ConflictIssue[];
  attachedHeadunit: AttachedBinaryMeta | null;
  onAttachHeadunit: (file: File) => void;
  onRemoveHeadunit: () => void;
  onToggleTweak: (tweakId: string) => void;
  onChangeTweakMode: (tweakId: string, mode: TweakMode) => void;
  onChangeTweakParam: (
    tweakId: string,
    key: string,
    value: string | number | boolean
  ) => void;
  onResetTweaks: () => void;
}

const RISK_META = {
  low: { label: 'Rủi ro thấp', color: 'text-[#16A34A]' },
  medium: { label: 'Rủi ro trung bình', color: 'text-[#D97706]' },
  high: { label: 'Rủi ro cao', color: 'text-[#EF4444]' },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function TweaksView({
  state,
  issues,
  attachedHeadunit,
  onAttachHeadunit,
  onRemoveHeadunit,
  onToggleTweak,
  onChangeTweakMode,
  onChangeTweakParam,
  onResetTweaks,
}: TweaksViewProps) {
  const [category, setCategory] = useState<TweakCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>('android_auto');
  const headunitInputRef = useRef<HTMLInputElement>(null);

  function handleHeadunitFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onAttachHeadunit(file);
    }
    e.target.value = '';
  }

  const conflictMap = useMemo(() => {
    const map = new Map<string, ConflictIssue[]>();
    for (const issue of issues) {
      if (
        issue.id.startsWith('conflict-') ||
        issue.id.startsWith('fw-min-') ||
        issue.id.startsWith('aa-')
      ) {
        for (const id of issue.relatedIds) {
          const list = map.get(id) ?? [];
          list.push(issue);
          map.set(id, list);
        }
      }
    }
    return map;
  }, [issues]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return TWEAK_CATALOG.filter((tweak) => {
      const matchCat = category === 'all' || tweak.category === category;
      if (!matchCat) return false;
      if (!normalized) return true;
      return (
        tweak.name.toLowerCase().includes(normalized) ||
        tweak.englishName.toLowerCase().includes(normalized) ||
        tweak.code.toLowerCase().includes(normalized) ||
        tweak.description.toLowerCase().includes(normalized)
      );
    });
  }, [category, query]);

  const enabledCount = TWEAK_CATALOG.filter((t) => state.tweaks[t.id]?.enabled).length;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#151A22] border border-[#252C38] rounded-lg">
          {TWEAK_CATEGORIES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === tab.id
                  ? 'bg-[#C82333] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên tweak hoặc mã..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#151A22] border border-[#252C38] rounded-lg text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#C82333] transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={onResetTweaks}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] bg-[#151A22] border border-[#252C38] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đặt lại
          </button>
        </div>
      </div>

      {/* Count Line */}
      <p className="text-xs text-[#94A3B8]">
        Hiển thị <span className="font-mono text-[#F1F5F9] tabular-nums">{filtered.length}</span>{' '}
        mục · Đang kích hoạt{' '}
        <span className="font-mono text-[#F1F5F9] tabular-nums">{enabledCount}</span> /{' '}
        <span className="font-mono tabular-nums">{TWEAK_CATALOG.length}</span> tweaks
      </p>

      {/* Tweaks List */}
      {filtered.length === 0 ? (
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#F1F5F9]">
            Không tìm thấy tweak nào khớp từ khóa “{query}”
          </p>
          <p className="text-xs text-[#94A3B8]">
            Thử xóa bộ lọc tìm kiếm hoặc chuyển sang danh mục Tất cả.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="px-4 py-2 text-xs font-medium bg-[#1B212B] hover:bg-[#232B38] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="bg-[#151A22] border border-[#252C38] rounded-xl divide-y divide-[#252C38]">
          {filtered.map((tweak) => {
            const sel = state.tweaks[tweak.id];
            const isExpanded = expandedId === tweak.id;
            const riskMeta = RISK_META[tweak.risk];
            const tweakIssues = conflictMap.get(tweak.id) ?? [];

            return (
              <div
                key={tweak.id}
                className={`transition-colors ${sel.enabled ? 'bg-[#171D26]' : ''}`}
              >
                <div className="p-4 sm:p-5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {/* Accessible Toggle Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sel.enabled}
                      aria-label={`Bật hoặc tắt ${tweak.name}`}
                      onClick={() => onToggleTweak(tweak.id)}
                      className={`mt-1 relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C82333] ${
                        sel.enabled
                          ? 'bg-[#C82333] border-[#C82333]'
                          : 'bg-[#0E1116] border-[#334155]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                          sel.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-mono text-xs text-[#64748B] tabular-nums">
                          {tweak.code}
                        </span>
                        <h3 className="text-sm font-semibold text-[#F1F5F9]">
                          {tweak.name}
                        </h3>
                        <span className="text-xs text-[#64748B]">·</span>
                        <span className="text-xs text-[#94A3B8]">{tweak.englishName}</span>
                        <span className="text-xs text-[#64748B]">·</span>
                        <span className={`text-xs font-medium ${riskMeta.color}`}>
                          {riskMeta.label}
                        </span>
                      </div>

                      <p className="text-xs text-[#94A3B8] leading-relaxed max-w-3xl">
                        {tweak.description}
                      </p>

                      {tweakIssues.length > 0 && (
                        <div className="flex items-start gap-2 pt-1 text-xs text-[#EF4444]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{tweakIssues[0].title}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {tweak.params.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : tweak.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#94A3B8] hover:text-[#F1F5F9] bg-[#0E1116] border border-[#252C38] rounded-md transition-colors whitespace-nowrap"
                      >
                        Tham số
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Parameters Drawer */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-[#252C38]/60 bg-[#11151C]/70">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:pl-15">
                      <div>
                        <span className="block text-xs text-[#94A3B8] mb-1.5">
                          Hành động trên CMU
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0E1116] border border-[#252C38] rounded-lg">
                          {(
                            [
                              { id: 'install', label: 'Cài đặt' },
                              { id: 'uninstall', label: 'Gỡ bỏ' },
                            ] as { id: TweakMode; label: string }[]
                          ).map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => onChangeTweakMode(tweak.id, mode.id)}
                              className={`py-1 text-xs font-medium rounded-md transition-colors ${
                                sel.mode === mode.id
                                  ? 'bg-[#252C38] text-[#F1F5F9]'
                                  : 'text-[#64748B] hover:text-[#94A3B8]'
                              }`}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {tweak.params.map((param) => {
                        const value = sel.params[param.key];
                        if (param.type === 'select') {
                          return (
                            <div key={param.key}>
                              <label
                                htmlFor={`${tweak.id}-${param.key}`}
                                className="block text-xs text-[#94A3B8] mb-1.5"
                              >
                                {param.label}
                              </label>
                              <select
                                id={`${tweak.id}-${param.key}`}
                                value={String(value)}
                                onChange={(e) =>
                                  onChangeTweakParam(tweak.id, param.key, e.target.value)
                                }
                                className="w-full px-3 py-2 text-xs bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#C82333]"
                              >
                                {param.options.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        }
                        if (param.type === 'number') {
                          return (
                            <div key={param.key}>
                              <label
                                htmlFor={`${tweak.id}-${param.key}`}
                                className="block text-xs text-[#94A3B8] mb-1.5"
                              >
                                {param.label} ({param.unit})
                              </label>
                              <input
                                id={`${tweak.id}-${param.key}`}
                                type="number"
                                min={param.min}
                                max={param.max}
                                step={param.step}
                                value={Number(value)}
                                onChange={(e) =>
                                  onChangeTweakParam(
                                    tweak.id,
                                    param.key,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0E1116] border border-[#252C38] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#C82333]"
                              />
                              {param.helper && (
                                <p className="text-[11px] text-[#64748B] mt-1">{param.helper}</p>
                              )}
                            </div>
                          );
                        }
                        return (
                          <div key={param.key} className="flex items-start gap-2.5 pt-5">
                            <input
                              id={`${tweak.id}-${param.key}`}
                              type="checkbox"
                              checked={Boolean(value)}
                              onChange={(e) =>
                                onChangeTweakParam(tweak.id, param.key, e.target.checked)
                              }
                              className="mt-0.5 h-4 w-4 accent-[#C82333] rounded"
                            />
                            <label
                              htmlFor={`${tweak.id}-${param.key}`}
                              className="text-xs text-[#F1F5F9] leading-snug cursor-pointer"
                            >
                              {param.label}
                              {param.helper && (
                                <span className="block text-[11px] text-[#64748B] mt-0.5">
                                  {param.helper}
                                </span>
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>

                    {tweak.id === 'android_auto' && (
                      <div className="mt-4 pt-4 border-t border-[#252C38]/60 sm:pl-15 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-[#F1F5F9]">
                              Tệp nhị phân headunit (ARMv7) đính kèm vào gói USB
                            </p>
                            <p className="text-[11px] text-[#94A3B8]">
                              Tự kiểm tra header ELF32 ARM (Cortex-A9) và tính SHA-256 trước
                              khi nhúng vào content/headunit/headunit.
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href="https://github.com/Trevelopment/MZD-AIO"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9] border border-[#252C38] rounded-md transition-colors whitespace-nowrap"
                            >
                              Kho MZD-AIO
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <input
                              ref={headunitInputRef}
                              type="file"
                              onChange={handleHeadunitFileChange}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => headunitInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#C82333] hover:bg-[#E03142] text-white rounded-md transition-colors whitespace-nowrap"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Chọn tệp headunit
                            </button>
                          </div>
                        </div>

                        {attachedHeadunit ? (
                          <div className="p-3 rounded-lg bg-[#0E1116] border border-[#252C38] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              {attachedHeadunit.isArm32 ? (
                                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs font-mono text-[#F1F5F9] truncate">
                                  {attachedHeadunit.name} · {formatBytes(attachedHeadunit.sizeBytes)}
                                </p>
                                <p
                                  className={`text-[11px] ${
                                    attachedHeadunit.isArm32
                                      ? 'text-[#16A34A]'
                                      : 'text-[#EF4444]'
                                  }`}
                                >
                                  {attachedHeadunit.architectureLabel}
                                </p>
                                <p className="text-[11px] font-mono text-[#64748B] truncate">
                                  SHA-256: {attachedHeadunit.sha256}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={onRemoveHeadunit}
                              aria-label="Gỡ tệp headunit"
                              className="p-1.5 text-[#94A3B8] hover:text-[#EF4444] transition-colors shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#64748B]">
                            Chưa đính kèm tệp thực thi. Khi xuất gói USB mà chưa có file này,
                            tweaks.sh vẫn sinh sẵn nhưng sẽ bỏ qua bước sao chép binary.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-[#252C38]/50 sm:pl-15 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#64748B]">
                      <span>Tệp mục tiêu trên CMU:</span>
                      {tweak.targetFiles.map((file, idx) => (
                        <span key={file} className="font-mono text-[#94A3B8]">
                          {file}
                          {idx < tweak.targetFiles.length - 1 ? ' ·' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

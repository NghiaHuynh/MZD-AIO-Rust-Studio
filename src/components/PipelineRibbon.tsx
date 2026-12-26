import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { NavSection } from '../types/mzd';

interface PipelineRibbonProps {
  currentSection: Exclude<NavSection, 'workflow'>;
  stepStatuses: Record<Exclude<NavSection, 'workflow'>, 'ready' | 'warning' | 'error'>;
  onNavigate: (section: NavSection) => void;
}

const STEPS: {
  id: Exclude<NavSection, 'workflow'>;
  number: string;
  label: string;
  handoffHint: string;
}[] = [
  { id: 'firmware', number: '01', label: 'Firmware', handoffHint: 'Khóa chuẩn an toàn FW' },
  { id: 'tweaks', number: '02', label: 'Tweaks', handoffHint: 'Chèn lệnh vào tweaks.sh' },
  { id: 'appearance', number: '03', label: 'Giao diện', handoffHint: 'Xuất theme.css & PNG' },
  { id: 'safety', number: '04', label: 'Sao lưu', handoffHint: 'Bọc backup & SHA-256' },
  { id: 'code', number: '05', label: 'Mã & Xuất', handoffHint: 'Đóng gói 2 file ZIP' },
];

export function PipelineRibbon({
  currentSection,
  stepStatuses,
  onNavigate,
}: PipelineRibbonProps) {
  const currentIdx = STEPS.findIndex((s) => s.id === currentSection);
  const prevStep = currentIdx > 0 ? STEPS[currentIdx - 1] : null;
  const nextStep = currentIdx < STEPS.length - 1 ? STEPS[currentIdx + 1] : null;

  return (
    <div className="mb-6 bg-[#151A22] border border-[#252C38] rounded-xl px-4 py-3 flex flex-col gap-3">
      {/* Continuous connected rail */}
      <div className="flex items-center overflow-x-auto pb-1">
        {STEPS.map((step, idx) => {
          const isCurrent = idx === currentIdx;
          const isPassed = idx < currentIdx;
          const status = stepStatuses[step.id];

          return (
            <div key={step.id} className="flex items-center flex-1 min-w-fit last:flex-none">
              <button
                type="button"
                onClick={() => onNavigate(step.id)}
                className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-[#1B212B] transition-colors whitespace-nowrap shrink-0"
              >
                <span
                  className={`w-6 h-6 rounded-full font-mono text-[11px] font-semibold flex items-center justify-center border tabular-nums transition-colors ${
                    isCurrent
                      ? 'bg-[#C82333] border-[#C82333] text-white'
                      : isPassed
                      ? 'bg-[#1B212B] border-[#C82333]/65 text-[#F1F5F9]'
                      : 'bg-[#0E1116] border-[#334155] text-[#94A3B8]'
                  }`}
                >
                  {step.number}
                </span>
                <span
                  className={`text-xs font-medium ${
                    isCurrent ? 'text-[#F1F5F9]' : 'text-[#94A3B8]'
                  }`}
                >
                  {step.label}
                </span>
                {status === 'error' ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                ) : status === 'warning' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 opacity-80" />
                )}
              </button>

              {idx < STEPS.length - 1 && (
                <div
                  className={`h-[2px] flex-1 min-w-[18px] mx-1 transition-colors ${
                    idx < currentIdx ? 'bg-[#C82333]' : 'bg-[#252C38]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Prev / Handoff / Next quick thread */}
      <div className="pt-2 border-t border-[#252C38]/70 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          {prevStep ? (
            <button
              type="button"
              onClick={() => onNavigate(prevStep.id)}
              className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại {prevStep.number}. {prevStep.label}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('workflow')}
              className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Xem tổng quan 5 bước
            </button>
          )}
        </div>

        <span className="text-[11px] text-[#64748B] hidden sm:inline">
          Mắt xích hiện tại: {STEPS[currentIdx].handoffHint}
        </span>

        {nextStep ? (
          <button
            type="button"
            onClick={() => onNavigate(nextStep.id)}
            className="inline-flex items-center gap-1.5 font-medium text-[#F1F5F9] hover:text-[#E03142] transition-colors whitespace-nowrap"
          >
            Chuyển sang {nextStep.number}. {nextStep.label}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('workflow')}
            className="inline-flex items-center gap-1.5 font-medium text-[#F1F5F9] hover:text-[#E03142] transition-colors whitespace-nowrap"
          >
            Về bản đồ kết quả cuối
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  Info,
  ListChecks,
  Menu,
  Palette,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AboutModal } from './components/AboutModal';
import { AppearanceView } from './components/AppearanceView';
import { CodeExportView } from './components/CodeExportView';
import { ExportModal } from './components/ExportModal';
import { FirmwareView } from './components/FirmwareView';
import { PipelineRibbon } from './components/PipelineRibbon';
import { SafetyView } from './components/SafetyView';
import { TweaksView } from './components/TweaksView';
import { WorkflowView } from './components/WorkflowView';
import { createInitialAioState } from './data/catalog';
import { inspectHeadunitBinary } from './lib/elfInspector';
import { generateAllFiles } from './lib/generator';
import { downloadTextFile } from './lib/packager';
import { analyzeConfiguration, getActiveFirmware, getEnabledTweaks } from './lib/validation';
import {
  AioState,
  AttachedBinaryMeta,
  ExecutionMode,
  NavSection,
  SavedPreset,
  TweakMode,
} from './types/mzd';

const STORAGE_STATE_KEY = 'mzd_aio_rust_studio_state_v1';
const STORAGE_PRESETS_KEY = 'mzd_aio_rust_studio_presets_v1';

const NAV_ITEMS: { id: NavSection; label: string; title: string; icon: typeof Cpu }[] = [
  { id: 'workflow', label: 'Quy trình 5 bước', title: 'Quy trình từng bước & Kết quả cuối', icon: ListChecks },
  { id: 'firmware', label: 'Firmware', title: 'Tổng quan & Firmware', icon: Cpu },
  { id: 'tweaks', label: 'Tweaks cốt lõi', title: 'Cấu hình Tweaks', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Giao diện CMU', title: 'Giao diện & Hình nền 800×480', icon: Palette },
  { id: 'safety', label: 'Sao lưu & An toàn', title: 'Sao lưu, Khôi phục & Preset', icon: ShieldCheck },
  { id: 'code', label: 'Mã Rust & Xuất', title: 'Mã nguồn Rust Tauri v2 & Scripts', icon: Code2 },
];

function loadInitialState(): AioState {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return createInitialAioState();
    const parsed = JSON.parse(raw) as Partial<AioState>;
    const base = createInitialAioState();
    return {
      ...base,
      ...parsed,
      tweaks: { ...base.tweaks, ...(parsed.tweaks ?? {}) },
      theme: { ...base.theme, ...(parsed.theme ?? {}) },
      safety: { ...base.safety, ...(parsed.safety ?? {}) },
    };
  } catch {
    return createInitialAioState();
  }
}

function loadPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [section, setSection] = useState<NavSection>('workflow');
  const [state, setState] = useState<AioState>(loadInitialState);
  const [presets, setPresets] = useState<SavedPreset[]>(loadPresets);
  const [exportOpen, setExportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [attachedHeadunitMeta, setAttachedHeadunitMeta] =
    useState<AttachedBinaryMeta | null>(null);
  const [attachedHeadunitBytes, setAttachedHeadunitBytes] = useState<Uint8Array | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors (e.g. very large custom wallpaper)
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage quota errors
    }
  }, [presets]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }

  async function handleAttachHeadunit(file: File) {
    try {
      const inspected = await inspectHeadunitBinary(file);
      setAttachedHeadunitMeta(inspected.meta);
      setAttachedHeadunitBytes(inspected.bytes);
      notify(
        inspected.meta.isArm32
          ? `Đã xác minh ARMv7: ${inspected.meta.name}`
          : `Đã nạp ${inspected.meta.name} (${inspected.meta.architectureLabel})`
      );
    } catch {
      notify('Không thể đọc tệp nhị phân đã chọn.');
    }
  }

  function handleRemoveHeadunit() {
    setAttachedHeadunitMeta(null);
    setAttachedHeadunitBytes(null);
    notify('Đã gỡ tệp headunit đính kèm.');
  }

  const activeFirmware = useMemo(() => getActiveFirmware(state), [state]);
  const enabledTweaks = useMemo(() => getEnabledTweaks(state), [state]);
  const issues = useMemo(
    () => analyzeConfiguration(state, attachedHeadunitMeta),
    [state, attachedHeadunitMeta]
  );
  const generatedFiles = useMemo(() => generateAllFiles(state), [state]);

  const currentNav = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];
  const errorCount = issues.filter((i) => i.severity === 'error').length;

  const stepStatuses = useMemo((): Record<
    Exclude<NavSection, 'workflow'>,
    'ready' | 'warning' | 'error'
  > => {
    const fwStatus = activeFirmware.requiresSerial
      ? 'error'
      : activeFirmware.usbStatus === 'caution'
      ? 'warning'
      : 'ready';
    const hasTweakErr = issues.some(
      (i) =>
        i.severity === 'error' &&
        (i.id.startsWith('conflict-') ||
          i.id === 'aa-v70-conflict' ||
          i.id === 'aa-invalid-elf')
    );
    const hasTweakWarn = issues.some(
      (i) =>
        i.severity === 'warning' &&
        (i.id.startsWith('fw-min-') ||
          i.id === 'aa-missing-binary' ||
          i.id === 'empty-selection')
    );
    const hasAnyErr = errorCount > 0;
    const hasAnyWarn = issues.some((i) => i.severity === 'warning');

    return {
      firmware: fwStatus,
      tweaks: hasTweakErr ? 'error' : hasTweakWarn ? 'warning' : 'ready',
      appearance: state.theme.enabled ? 'ready' : 'warning',
      safety: state.safety.backupJciBeforePatch ? 'ready' : 'warning',
      code: hasAnyErr ? 'error' : hasAnyWarn ? 'warning' : 'ready',
    };
  }, [activeFirmware, errorCount, issues, state.safety.backupJciBeforePatch, state.theme.enabled]);

  function handleChangeFirmware(firmwareId: string) {
    setState((prev) => ({ ...prev, firmwareId }));
  }

  function handleChangeExecutionMode(executionMode: ExecutionMode) {
    setState((prev) => ({ ...prev, executionMode }));
  }

  function handleChangeProjectName(projectName: string) {
    setState((prev) => ({ ...prev, projectName }));
  }

  function handleToggleTweak(tweakId: string) {
    setState((prev) => ({
      ...prev,
      tweaks: {
        ...prev.tweaks,
        [tweakId]: {
          ...prev.tweaks[tweakId],
          enabled: !prev.tweaks[tweakId]?.enabled,
        },
      },
    }));
  }

  function handleChangeTweakMode(tweakId: string, mode: TweakMode) {
    setState((prev) => ({
      ...prev,
      tweaks: {
        ...prev.tweaks,
        [tweakId]: { ...prev.tweaks[tweakId], mode },
      },
    }));
  }

  function handleChangeTweakParam(
    tweakId: string,
    key: string,
    value: string | number | boolean
  ) {
    setState((prev) => ({
      ...prev,
      tweaks: {
        ...prev.tweaks,
        [tweakId]: {
          ...prev.tweaks[tweakId],
          params: { ...prev.tweaks[tweakId].params, [key]: value },
        },
      },
    }));
  }

  function handleResetTweaks() {
    const fresh = createInitialAioState();
    setState((prev) => ({ ...prev, tweaks: fresh.tweaks }));
    notify('Đã đặt lại các tweaks về mặc định.');
  }

  function handleUpdateTheme(patch: Partial<AioState['theme']>) {
    setState((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));
  }

  function handleUpdateSafety(patch: Partial<AioState['safety']>) {
    setState((prev) => ({ ...prev, safety: { ...prev.safety, ...patch } }));
  }

  function handleSavePreset(name: string) {
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;
    const preset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      savedAt: formattedDate,
      firmwareId: state.firmwareId,
      enabledCount: enabledTweaks.length,
      state: {
        ...state,
        theme: { ...state.theme, customWallpaperDataUrl: null },
      },
    };
    setPresets((prev) => [preset, ...prev]);
    notify(`Đã lưu preset “${name}”.`);
  }

  function handleLoadPreset(preset: SavedPreset) {
    const base = createInitialAioState();
    setState({
      ...base,
      ...preset.state,
      tweaks: { ...base.tweaks, ...preset.state.tweaks },
      theme: { ...base.theme, ...preset.state.theme },
      safety: { ...base.safety, ...preset.state.safety },
    });
    notify(`Đã nạp preset “${preset.name}”.`);
  }

  function handleDeletePreset(id: string) {
    setPresets((prev) => prev.filter((p) => p.id !== id));
    notify('Đã xóa preset.');
  }

  function handleExportJson() {
    const safeState = {
      ...state,
      theme: { ...state.theme, customWallpaperDataUrl: null },
    };
    downloadTextFile(
      `${state.projectName || 'mzd-aio-rust'}-preset.json`,
      JSON.stringify(safeState, null, 2)
    );
    notify('Đã xuất tệp JSON cấu hình.');
  }

  function handleImportJson(jsonText: string) {
    try {
      const parsed = JSON.parse(jsonText) as Partial<AioState>;
      const base = createInitialAioState();
      setState({
        ...base,
        ...parsed,
        tweaks: { ...base.tweaks, ...(parsed.tweaks ?? {}) },
        theme: { ...base.theme, ...(parsed.theme ?? {}) },
        safety: { ...base.safety, ...(parsed.safety ?? {}) },
      });
      notify('Đã nhập cấu hình từ JSON.');
    } catch {
      notify('Tệp JSON không hợp lệ.');
    }
  }

  function selectSection(next: NavSection) {
    setSection(next);
    setMobileNavOpen(false);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#252C38]">
        <span className="font-display text-base font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap">
          MZD-AIO Rust
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Đóng menu"
          className="lg:hidden p-1.5 text-[#94A3B8] hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-3 overflow-y-auto">
        <button
          type="button"
          onClick={() => selectSection('workflow')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            section === 'workflow'
              ? 'bg-[#C82333]/18 text-white'
              : 'text-[#94A3B8] hover:bg-[#1B212B] hover:text-[#F1F5F9]'
          }`}
        >
          <ListChecks
            className={`w-4 h-4 shrink-0 ${section === 'workflow' ? 'text-[#E03142]' : ''}`}
          />
          <span className="truncate">Quy trình 5 bước</span>
        </button>

        {/* Connected vertical 5-step pipeline links */}
        <div className="pt-2 border-t border-[#252C38]/70">
          <p className="px-3 mb-2 text-[11px] font-medium text-[#64748B]">
            Chuỗi thực hiện liên kết
          </p>
          <div className="relative">
            {NAV_ITEMS.filter((item) => item.id !== 'workflow').map((item, idx, arr) => {
              const stepId = item.id as Exclude<NavSection, 'workflow'>;
              const active = section === item.id;
              const activeIdx = arr.findIndex((x) => x.id === section);
              const passed = activeIdx > idx;
              const isLast = idx === arr.length - 1;
              return (
                <div key={item.id} className="relative flex items-stretch">
                  <div className="w-7 shrink-0 flex flex-col items-center">
                    <span
                      className={`mt-2.5 w-5 h-5 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center border tabular-nums z-10 transition-colors ${
                        active
                          ? 'bg-[#C82333] border-[#C82333] text-white'
                          : passed
                          ? 'bg-[#1B212B] border-[#C82333] text-[#F1F5F9]'
                          : 'bg-[#0E1116] border-[#334155] text-[#94A3B8]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`w-[2px] flex-1 min-h-[14px] ${
                          passed ? 'bg-[#C82333]' : 'bg-[#252C38]'
                        }`}
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`flex-1 flex items-center justify-between gap-2 px-2.5 py-2 mb-1 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left ${
                      active
                        ? 'bg-[#C82333]/18 text-white'
                        : 'text-[#94A3B8] hover:bg-[#1B212B] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {stepStatuses[stepId] === 'error' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                    ) : stepStatuses[stepId] === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 opacity-75" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-[#252C38] space-y-1.5 text-xs text-[#64748B]">
        <div className="flex items-center justify-between font-mono tabular-nums">
          <span>Firmware</span>
          <span className="text-[#CBD5E1]">{activeFirmware.version}</span>
        </div>
        <div className="flex items-center justify-between font-mono tabular-nums">
          <span>Tweaks bật</span>
          <span className="text-[#CBD5E1]">{enabledTweaks.length}</span>
        </div>
        <div className="flex items-center justify-between font-mono tabular-nums">
          <span>Tauri target</span>
          <span className="text-[#CBD5E1]">v2.x</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setAboutOpen(true);
            setMobileNavOpen(false);
          }}
          className="mt-2 pt-2 border-t border-[#252C38]/70 w-full flex items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Giới thiệu (About)</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#11151C] border-r border-[#252C38] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#11151C] border-r border-[#252C38] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (1-row, concise context + 1 primary action) */}
        <header className="h-16 px-4 sm:px-6 border-b border-[#252C38] bg-[#0E1116]/95 backdrop-blur-xs sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden p-2 -ml-2 text-[#94A3B8] hover:text-white rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#F1F5F9] truncate">
              {currentNav.title}
            </h1>
            <span className="hidden md:inline text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap shrink-0">
              · {activeFirmware.version} · {enabledTweaks.length} tweaks
              {errorCount > 0 ? ` · ${errorCount} lỗi` : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-[#C82333] hover:bg-[#E03142] text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Xuất gói ZIP
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {section !== 'workflow' && (
            <PipelineRibbon
              currentSection={section}
              stepStatuses={stepStatuses}
              onNavigate={setSection}
            />
          )}

          {section === 'workflow' && (
            <WorkflowView
              state={state}
              activeFirmware={activeFirmware}
              issues={issues}
              generatedFiles={generatedFiles}
              attachedHeadunit={attachedHeadunitMeta}
              onNavigate={setSection}
              onOpenExportModal={() => setExportOpen(true)}
            />
          )}

          {section === 'firmware' && (
            <FirmwareView
              state={state}
              activeFirmware={activeFirmware}
              enabledCount={enabledTweaks.length}
              issues={issues}
              onChangeFirmware={handleChangeFirmware}
              onChangeExecutionMode={handleChangeExecutionMode}
              onChangeProjectName={handleChangeProjectName}
              onNavigateCode={() => setSection('code')}
            />
          )}

          {section === 'tweaks' && (
            <TweaksView
              state={state}
              issues={issues}
              attachedHeadunit={attachedHeadunitMeta}
              onAttachHeadunit={handleAttachHeadunit}
              onRemoveHeadunit={handleRemoveHeadunit}
              onToggleTweak={handleToggleTweak}
              onChangeTweakMode={handleChangeTweakMode}
              onChangeTweakParam={handleChangeTweakParam}
              onResetTweaks={handleResetTweaks}
            />
          )}

          {section === 'appearance' && (
            <AppearanceView state={state} onUpdateTheme={handleUpdateTheme} />
          )}

          {section === 'safety' && (
            <SafetyView
              state={state}
              activeFirmware={activeFirmware}
              presets={presets}
              onUpdateSafety={handleUpdateSafety}
              onSavePreset={handleSavePreset}
              onLoadPreset={handleLoadPreset}
              onDeletePreset={handleDeletePreset}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
            />
          )}

          {section === 'code' && (
            <CodeExportView
              files={generatedFiles}
              onCopySuccess={notify}
              onOpenExportModal={() => setExportOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Export Modal */}
      <ExportModal
        open={exportOpen}
        state={state}
        activeFirmware={activeFirmware}
        enabledCount={enabledTweaks.length}
        issues={issues}
        attachedHeadunitMeta={attachedHeadunitMeta}
        attachedHeadunitBytes={attachedHeadunitBytes}
        onClose={() => setExportOpen(false)}
        onSuccess={notify}
      />

      {/* About Modal */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#1B212B] border border-[#334155] text-xs font-medium text-[#F1F5F9] rounded-lg shadow-xl max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

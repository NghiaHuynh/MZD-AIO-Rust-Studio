import { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Cpu,
  Download,
  Menu,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AppearanceView } from './components/AppearanceView';
import { CodeExportView } from './components/CodeExportView';
import { ExportModal } from './components/ExportModal';
import { FirmwareView } from './components/FirmwareView';
import { SafetyView } from './components/SafetyView';
import { TweaksView } from './components/TweaksView';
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
  const [section, setSection] = useState<NavSection>('firmware');
  const [state, setState] = useState<AioState>(loadInitialState);
  const [presets, setPresets] = useState<SavedPreset[]>(loadPresets);
  const [exportOpen, setExportOpen] = useState(false);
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

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectSection(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#C82333]/18 text-white'
                  : 'text-[#94A3B8] hover:bg-[#1B212B] hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E03142]' : ''}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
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

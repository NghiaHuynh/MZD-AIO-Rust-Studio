import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Bluetooth,
  Gauge,
  Music,
  Navigation,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { COLOR_SCHEMES, WALLPAPER_PRESETS } from '../data/catalog';
import { AioState } from '../types/mzd';

interface AppearanceViewProps {
  state: AioState;
  onUpdateTheme: (patch: Partial<AioState['theme']>) => void;
}

type PreviewScreen = 'home' | 'speedometer' | 'camera';

export function AppearanceView({ state, onUpdateTheme }: AppearanceViewProps) {
  const [screen, setScreen] = useState<PreviewScreen>('home');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scheme =
    COLOR_SCHEMES.find((c) => c.id === state.theme.schemeId) ?? COLOR_SCHEMES[0];
  const wallpaper =
    WALLPAPER_PRESETS.find((w) => w.id === state.theme.wallpaperPresetId) ??
    WALLPAPER_PRESETS[0];
  const accent = state.theme.customAccentHex || scheme.accentHex;

  const speedoEnabled = Boolean(state.tweaks.speedometer?.enabled);
  const speedoUnit = String(state.tweaks.speedometer?.params.unit ?? 'kmh') === 'mph' ? 'mph' : 'km/h';
  const cameraTextHidden = Boolean(state.tweaks.disable_camera_safety?.enabled);
  const disclaimerHidden = Boolean(state.tweaks.no_more_disclaimer?.enabled);

  // Render live 800x480 background layer onto preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (state.theme.customWallpaperDataUrl) {
      const img = new Image();
      img.onload = () => {
        const scale = Math.max(800 / img.width, 480 / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (800 - w) / 2, (480 - h) / 2, w, h);
      };
      img.src = state.theme.customWallpaperDataUrl;
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, 800, 480);
    grad.addColorStop(0, wallpaper.bgStart);
    grad.addColorStop(0.55, wallpaper.bgMid);
    grad.addColorStop(1, wallpaper.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 480);

    const rad = ctx.createRadialGradient(400, 260, 20, 400, 260, 380);
    rad.addColorStop(0, `${accent}42`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 800, 480);

    ctx.strokeStyle = `rgba(255,255,255,${wallpaper.gridAlpha})`;
    ctx.lineWidth = 1;
    for (let x = 0; x <= 800; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 480);
      ctx.stroke();
    }
    for (let y = 0; y <= 480; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }
    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.quadraticCurveTo(400, 305, 800, 355);
    ctx.stroke();
  }, [accent, state.theme.customWallpaperDataUrl, wallpaper]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateTheme({
          customWallpaperDataUrl: reader.result,
          customWallpaperName: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Live 800x480 CMU Screen Preview */}
      <div className="xl:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5F9]">
              Mô phỏng màn hình CMU 800×480
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Ảnh nền xuất ra sẽ tự động cắt chuẩn 800×480 PNG trong content/background.png
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#151A22] border border-[#252C38] rounded-lg">
            {(
              [
                { id: 'home', label: 'Trang chủ' },
                { id: 'speedometer', label: 'Speedometer' },
                { id: 'camera', label: 'Camera lùi' },
              ] as { id: PreviewScreen; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScreen(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  screen === tab.id
                    ? 'bg-[#C82333] text-white'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Physical Mazda Connect Bezel Frame */}
        <div className="bg-[#0B0D11] border border-[#252C38] rounded-2xl p-3 sm:p-4">
          <div className="relative w-full aspect-[800/480] rounded-lg overflow-hidden border border-[#1E2530] select-none">
            <canvas
              ref={canvasRef}
              width={800}
              height={480}
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Dark Contrast Scrim */}
            <div className="absolute inset-0 bg-black/25 pointer-events-none" />

            {/* CMU Statusbar */}
            <div
              className={`relative z-10 h-[11%] px-5 flex items-center justify-between text-xs sm:text-sm text-[#F8FAFC] border-b border-white/10 ${
                state.theme.transparentStatusbar ? 'bg-black/35' : 'bg-[#0E1116]'
              }`}
            >
              <span className="font-medium tracking-tight truncate">
                {screen === 'home'
                  ? 'Mazda Connect'
                  : screen === 'speedometer'
                  ? 'Speedometer'
                  : 'Camera lùi'}
              </span>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                {(speedoEnabled || state.tweaks.speedometer_lite?.enabled) && (
                  <span style={{ color: accent }}>62 {speedoUnit}</span>
                )}
                <Bluetooth className="w-3.5 h-3.5 opacity-80" />
                <span>08:42</span>
              </div>
            </div>

            {/* Screen Body */}
            {screen === 'home' && (
              <div className="relative z-10 h-[89%] flex flex-col justify-between p-6">
                <div className="flex-1 flex items-center justify-center gap-5 sm:gap-9">
                  {[
                    { icon: Navigation, label: 'Dẫn đường', active: false },
                    { icon: Music, label: 'Giải trí', active: true },
                    { icon: Gauge, label: 'Speedo', active: false },
                    { icon: Settings, label: 'Cài đặt', active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex flex-col items-center gap-2.5">
                        <div
                          className="w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border transition-transform"
                          style={{
                            borderColor: item.active ? accent : 'rgba(255,255,255,0.2)',
                            backgroundColor: item.active
                              ? `${accent}2E`
                              : 'rgba(15,20,28,0.55)',
                            transform: item.active ? 'scale(1.12)' : 'scale(1)',
                          }}
                        >
                          <Icon
                            className="w-5 h-5 sm:w-7 sm:h-7"
                            style={{ color: item.active ? '#FFFFFF' : '#CBD5E1' }}
                          />
                        </div>
                        <span
                          className={`text-[11px] sm:text-xs ${
                            item.active ? 'text-white font-semibold' : 'text-white/70'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Now Playing Bar demonstrating blank album art tweak */}
                <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10 text-xs text-white/80">
                  <div className="flex items-center gap-3">
                    {!state.theme.hideBlankAlbumArt && (
                      <div className="w-9 h-9 rounded bg-white/10 border border-white/25 flex items-center justify-center text-[10px] text-white/50">
                        NO ART
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-white">Bluetooth Audio</p>
                      <p className="text-[11px] text-white/60">
                        {state.theme.hideBlankAlbumArt
                          ? 'Đã ẩn khung ảnh bìa trống'
                          : 'Đang hiển thị khung ảnh bìa mặc định'}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-white/60">
                    {disclaimerHidden ? 'Bỏ qua cảnh báo' : 'Cảnh báo 3.5s'}
                  </span>
                </div>
              </div>
            )}

            {screen === 'speedometer' && (
              <div className="relative z-10 h-[89%] p-6 flex flex-col items-center justify-center gap-6 bg-black/35">
                <div className="text-center">
                  <p
                    className="text-6xl sm:text-7xl font-mono font-semibold tabular-nums tracking-tight leading-none"
                    style={{ color: '#FFFFFF' }}
                  >
                    62
                  </p>
                  <p
                    className="text-sm font-mono uppercase tracking-widest mt-1"
                    style={{ color: accent }}
                  >
                    {speedoUnit}
                  </p>
                </div>

                <div className="w-full max-w-md h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: '48%', backgroundColor: accent }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-8 text-center font-mono tabular-nums">
                  <div>
                    <p className="text-[10px] text-white/55">Vòng tua</p>
                    <p className="text-sm sm:text-base text-white">2,140 rpm</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-white/55">Nước làm mát</p>
                    <p className="text-sm sm:text-base text-white">88 °C</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-white/55">Hướng GPS</p>
                    <p className="text-sm sm:text-base text-white">NE · 42°</p>
                  </div>
                </div>
              </div>
            )}

            {screen === 'camera' && (
              <div className="relative z-10 h-[89%] bg-gradient-to-b from-[#1A1F29] via-[#131720] to-[#0D1015] flex flex-col justify-between p-4">
                {!cameraTextHidden ? (
                  <div className="bg-black/75 border border-white/15 rounded px-4 py-2 text-center text-xs text-white">
                    Kiểm tra xung quanh để đảm bảo an toàn khi lùi xe.
                  </div>
                ) : (
                  <div className="text-center text-[11px] text-white/45 py-1">
                    (Đã ẩn dòng cảnh báo — tầm nhìn camera thông thoáng)
                  </div>
                )}

                {/* Parking Guidelines SVG */}
                <svg viewBox="0 0 800 300" className="w-full h-44 sm:h-56">
                  <path
                    d="M 120 290 L 290 60 M 680 290 L 510 60"
                    stroke={accent}
                    strokeWidth="4"
                    fill="none"
                  />
                  <line x1="255" y1="115" x2="545" y2="115" stroke="#16A34A" strokeWidth="3" />
                  <line x1="210" y1="185" x2="590" y2="185" stroke="#D97706" strokeWidth="3" />
                  <line x1="160" y1="250" x2="640" y2="250" stroke="#EF4444" strokeWidth="3" />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Theme Controls */}
      <div className="xl:col-span-5 bg-[#151A22] border border-[#252C38] rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#252C38] pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Áp dụng gói giao diện</h3>
            <p className="text-xs text-[#94A3B8]">
              Xuất kèm theme.css và hình nền background.png
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.theme.enabled}
            onClick={() => onUpdateTheme({ enabled: !state.theme.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
              state.theme.enabled
                ? 'bg-[#C82333] border-[#C82333]'
                : 'bg-[#0E1116] border-[#334155]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                state.theme.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Color Schemes */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-[#94A3B8]">Bảng màu CMU (Color Scheme)</p>
          <div className="space-y-2">
            {COLOR_SCHEMES.map((item) => {
              const active = state.theme.schemeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({ schemeId: item.id, customAccentHex: item.primaryHex })
                  }
                  className={`w-full p-3 rounded-lg border text-left flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-[#1B212B] border-[#C82333]'
                      : 'bg-[#0E1116] border-[#252C38] hover:border-[#364152]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-md shrink-0 border border-white/15"
                    style={{ backgroundColor: item.primaryHex }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#F1F5F9] truncate">{item.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{item.description}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">{item.cmuFolder}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Accent Color */}
        <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#252C38]">
          <label htmlFor="accent-picker" className="text-xs text-[#94A3B8]">
            Màu nhấn tùy chỉnh
          </label>
          <div className="flex items-center gap-2">
            <input
              id="accent-picker"
              type="color"
              value={accent}
              onChange={(e) => onUpdateTheme({ customAccentHex: e.target.value })}
              className="w-8 h-8 rounded bg-transparent border border-[#252C38] cursor-pointer"
            />
            <span className="font-mono text-xs text-[#F1F5F9] uppercase">{accent}</span>
          </div>
        </div>

        {/* Wallpaper Selection & Upload */}
        <div className="space-y-3 pt-2 border-t border-[#252C38]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#94A3B8]">Hình nền mặc định / Tải lên</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F1F5F9] hover:text-[#E03142] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Tải ảnh từ máy
            </button>
          </div>

          {state.theme.customWallpaperName && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0E1116] border border-[#252C38] rounded-lg text-xs">
              <span className="truncate text-[#F1F5F9]">{state.theme.customWallpaperName}</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateTheme({ customWallpaperDataUrl: null, customWallpaperName: null })
                }
                aria-label="Xóa ảnh tải lên"
                className="text-[#94A3B8] hover:text-[#EF4444]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {WALLPAPER_PRESETS.map((wp) => {
              const selected =
                !state.theme.customWallpaperDataUrl && state.theme.wallpaperPresetId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({
                      wallpaperPresetId: wp.id,
                      customWallpaperDataUrl: null,
                      customWallpaperName: null,
                    })
                  }
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    selected ? 'border-[#C82333] bg-[#1B212B]' : 'border-[#252C38] bg-[#0E1116]'
                  }`}
                >
                  <div
                    className="h-10 rounded mb-2 border border-white/10"
                    style={{
                      background: `linear-gradient(135deg, ${wp.bgStart}, ${wp.bgMid}, ${wp.bgEnd})`,
                    }}
                  />
                  <p className="text-xs font-medium text-[#F1F5F9] truncate">{wp.name}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{wp.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Display Checkboxes */}
        <div className="space-y-3 pt-2 border-t border-[#252C38]">
          <label className="flex items-center justify-between gap-3 text-xs text-[#F1F5F9] cursor-pointer">
            <span>Thanh trạng thái trong suốt nhẹ</span>
            <input
              type="checkbox"
              checked={state.theme.transparentStatusbar}
              onChange={(e) => onUpdateTheme({ transparentStatusbar: e.target.checked })}
              className="h-4 w-4 accent-[#C82333]"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-[#F1F5F9] cursor-pointer">
            <span>Ẩn khung ảnh album trống</span>
            <input
              type="checkbox"
              checked={state.theme.hideBlankAlbumArt}
              onChange={(e) => onUpdateTheme({ hideBlankAlbumArt: e.target.checked })}
              className="h-4 w-4 accent-[#C82333]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

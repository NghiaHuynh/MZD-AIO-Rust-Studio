import JSZip from 'jszip';
import { WALLPAPER_PRESETS } from '../data/catalog';
import { AioState } from '../types/mzd';
import { generateAllFiles } from './generator';

export async function sha256Hex(content: string | Uint8Array): Promise<string> {
  const bytes =
    typeof content === 'string' ? new TextEncoder().encode(content) : content;
  const normalized = new Uint8Array(bytes);
  const digest = await crypto.subtle.digest('SHA-256', normalized.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function renderWallpaperPngBlob(state: AioState): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (state.theme.customWallpaperDataUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Cover crop into 800x480
        const scale = Math.max(800 / img.width, 480 / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (800 - w) / 2, (480 - h) / 2, w, h);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = state.theme.customWallpaperDataUrl!;
    });
  } else {
    const preset =
      WALLPAPER_PRESETS.find((p) => p.id === state.theme.wallpaperPresetId) ??
      WALLPAPER_PRESETS[0];

    const grad = ctx.createLinearGradient(0, 0, 800, 480);
    grad.addColorStop(0, preset.bgStart);
    grad.addColorStop(0.55, preset.bgMid);
    grad.addColorStop(1, preset.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 480);

    // Subtle radial ambient glow
    const rad = ctx.createRadialGradient(400, 260, 20, 400, 260, 380);
    rad.addColorStop(0, `${preset.glowHex}38`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 800, 480);

    // Horizon line & subtle technical grid
    ctx.strokeStyle = `rgba(255,255,255,${preset.gridAlpha})`;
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
    ctx.strokeStyle = `${state.theme.customAccentHex || preset.glowHex}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.quadraticCurveTo(400, 305, 800, 355);
    ctx.stroke();
  }

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, filename.split('/').pop() || filename);
}

export async function exportUsbZip(
  state: AioState,
  headunitBytes?: Uint8Array | null
): Promise<{
  filename: string;
  fileCount: number;
  shaPreview: string;
  embeddedHeadunit: boolean;
}> {
  const zip = new JSZip();
  const files = generateAllFiles(state).filter((f) => f.group === 'usb');
  const manifestLines: string[] = [];

  for (const file of files) {
    zip.file(file.path, file.content);
    const hash = await sha256Hex(file.content);
    manifestLines.push(`${hash}  ${file.path}`);
  }

  let embeddedHeadunit = false;
  if (state.tweaks.android_auto?.enabled && headunitBytes && headunitBytes.byteLength > 0) {
    zip.file('content/headunit/headunit', headunitBytes, {
      unixPermissions: '755',
    });
    const binHash = await sha256Hex(headunitBytes);
    manifestLines.push(`${binHash}  content/headunit/headunit`);
    embeddedHeadunit = true;
  }

  if (state.theme.enabled) {
    const wallpaperBlob = await renderWallpaperPngBlob(state);
    if (wallpaperBlob) {
      const buf = new Uint8Array(await wallpaperBlob.arrayBuffer());
      zip.file('content/background.png', buf);
      const imgHash = await sha256Hex(buf);
      manifestLines.push(`${imgHash}  content/background.png`);
    }
  }

  const manifest = manifestLines.join('\n') + '\n';
  zip.file('checksums.sha256', manifest);

  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const filename = `${state.safety.usbVolumeLabel || 'MZD_AIO'}_${state.firmwareId}_USB.zip`;
  triggerDownload(blob, filename);

  return {
    filename,
    fileCount: manifestLines.length + 1,
    shaPreview: manifestLines[0]?.slice(0, 16) ?? '',
    embeddedHeadunit,
  };
}

export async function exportRustTauriZip(state: AioState): Promise<{
  filename: string;
  fileCount: number;
}> {
  const zip = new JSZip();
  const files = generateAllFiles(state);
  const rootFolder = (state.projectName || 'mzd-aio-rust').replace(/[^a-z0-9-_]/gi, '-');

  for (const file of files) {
    if (file.group === 'tauri') {
      zip.file(`${rootFolder}/${file.path}`, file.content);
    } else {
      zip.file(`${rootFolder}/templates/usb/${file.path}`, file.content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${rootFolder}-tauri-v2.zip`;
  triggerDownload(blob, filename);

  return {
    filename,
    fileCount: files.length,
  };
}

import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileArchive } from 'lucide-react';
import { downloadTextFile } from '../lib/packager';
import { GeneratedFile } from '../types/mzd';

interface CodeExportViewProps {
  files: GeneratedFile[];
  onCopySuccess: (message: string) => void;
  onOpenExportModal: () => void;
}

export function CodeExportView({
  files,
  onCopySuccess,
  onOpenExportModal,
}: CodeExportViewProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | 'tauri' | 'usb'>('all');
  const [activePath, setActivePath] = useState<string>('src-tauri/src/lib.rs');
  const [copied, setCopied] = useState(false);

  const visibleFiles = useMemo(() => {
    if (groupFilter === 'all') return files;
    return files.filter((f) => f.group === groupFilter);
  }, [files, groupFilter]);

  const activeFile =
    visibleFiles.find((f) => f.path === activePath) ?? visibleFiles[0] ?? files[0];

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      onCopySuccess(`Đã sao chép ${activeFile.path}`);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onCopySuccess('Không thể truy cập clipboard.');
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#151A22] border border-[#252C38] rounded-lg">
          {(
            [
              { id: 'all', label: `Tất cả (${files.length})` },
              {
                id: 'tauri',
                label: `Rust Tauri v2 (${files.filter((f) => f.group === 'tauri').length})`,
              },
              {
                id: 'usb',
                label: `USB Scripts (${files.filter((f) => f.group === 'usb').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setGroupFilter(tab.id);
                const next = files.find((f) => tab.id === 'all' || f.group === tab.id);
                if (next) setActivePath(next.path);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                groupFilter === tab.id
                  ? 'bg-[#C82333] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenExportModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#151A22] hover:bg-[#1B212B] border border-[#252C38] rounded-lg text-[#F1F5F9] transition-colors whitespace-nowrap"
        >
          <FileArchive className="w-3.5 h-3.5 text-[#E03142]" />
          Tải gói ZIP đầy đủ
        </button>
      </div>

      {/* Two-Pane Code Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#151A22] border border-[#252C38] rounded-xl overflow-hidden min-h-[540px]">
        {/* File Tree */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-[#252C38] bg-[#11151C] p-3 space-y-4 overflow-y-auto max-h-[320px] lg:max-h-[680px]">
          {(['tauri', 'usb'] as const).map((grp) => {
            const list = visibleFiles.filter((f) => f.group === grp);
            if (list.length === 0) return null;
            return (
              <div key={grp} className="space-y-1">
                <p className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                  {grp === 'tauri' ? 'Dự án Rust Tauri v2' : 'Gói USB FAT32'}
                </p>
                {list.map((file) => {
                  const selected = file.path === activeFile.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setActivePath(file.path)}
                      className={`w-full text-left px-2.5 py-2 rounded-md text-xs font-mono truncate transition-colors ${
                        selected
                          ? 'bg-[#C82333]/20 text-white'
                          : 'text-[#94A3B8] hover:bg-[#1B212B] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {file.path}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
          <div className="px-4 py-3 border-b border-[#252C38] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-[#F1F5F9] truncate">
                {activeFile.path}
              </p>
              <p className="text-[11px] text-[#64748B] truncate">{activeFile.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0E1116] hover:bg-[#1B212B] border border-[#252C38] rounded-md text-[#F1F5F9] transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    Đã chép
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Sao chép
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFile.path, activeFile.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0E1116] hover:bg-[#1B212B] border border-[#252C38] rounded-md text-[#F1F5F9] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Tải file lẻ
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#0B0E13] max-h-[580px]">
            <pre className="p-4 text-xs leading-6 font-mono text-[#E2E8F0] tabular-nums">
              <code>
                {lines.map((line, i) => (
                  <div key={i} className="flex gap-4 hover:bg-white/[0.03] px-1">
                    <span className="w-8 shrink-0 text-right text-[#475569] select-none">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre">{line || ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

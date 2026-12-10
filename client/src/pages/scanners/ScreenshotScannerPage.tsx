import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { ImageIcon, ScanLine, Sparkles, Upload, X } from '../../components/icons';
import { Button, InlineNote } from '../../components/ui';
import { ScanLayout } from '../../components/scanner/ScanLayout';
import { useScanner } from '../../hooks/useScanner';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { useConfig } from '../../context/ConfigContext';
import { scanApi } from '../../lib/api';
import { cn } from '../../lib/format';

const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function ScreenshotScannerPage() {
  const { locale } = useLocale();
  const { config } = useConfig();
  const scanner = useScanner();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (next: File | null) => {
    setFileError(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (!ACCEPTED.includes(next.type)) {
      setFileError('Upload a PNG, JPEG or WebP image.');
      return;
    }
    if (next.size > MAX_BYTES) {
      setFileError('Images must be smaller than 5 MB.');
      return;
    }
    setFile(next);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) pick(dropped);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!file || scanner.loading) return;
    void scanner.run(() => scanApi.screenshot(file, locale));
  };

  return (
    <ScanLayout
      title="Screenshot scanner"
      description="Upload a screenshot of a suspicious message, notification or payment request. Text is extracted with OCR and analysed by the same explainable engine."
      icon={<ImageIcon className="h-5 w-5" />}
      tips={[
        { title: 'OCR is honest', body: 'Extracted text, engine name and average OCR confidence are shown in the report. Misreads are possible.' },
        { title: 'Files are validated', body: 'Pixel content is checked, not just the file extension. Only real PNG, JPEG and WebP images are accepted.' },
        { title: 'Images are not stored', body: 'Only the extracted text is analysed. The image itself is discarded after processing.' },
        { title: 'Check critical details', body: 'Confirm account numbers, amounts and sender IDs against the original screenshot before acting.' },
      ]}
      result={scanner.result}
      saved={scanner.saved}
      loading={scanner.loading}
      error={scanner.error}
      onReset={scanner.reset}
      sideTop={
        <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <ScanLine className="h-4 w-4 text-blue-300" /> OCR availability
          </p>
          <p className="mt-1.5 text-[0.7rem] leading-relaxed text-slate-500">
            {config?.ocrEnabled
              ? 'OCR is enabled on this server. Extraction runs locally; images are not saved.'
              : 'OCR appears disabled on this server. You will get a clear error instead of a fake result. Try the message scanner in the meantime.'}{' '}
            Output language: {LANGUAGE_LABELS[locale].native}.
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
            dragging ? 'border-blue-400/60 bg-blue-500/10' : 'border-white/12 bg-navy-900/40',
          )}
        >
          <Upload className="h-7 w-7 text-blue-300" />
          <p className="mt-3 text-sm font-semibold text-white">Drop a screenshot here</p>
          <p className="mt-1 text-xs text-slate-500">PNG, JPEG or WebP · max 5 MB</p>
          <Button type="button" variant="ghost" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
            Choose image
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            className="hidden"
            onChange={(e: ChangeEvent<HTMLInputElement>) => pick(e.target.files?.[0] ?? null)}
          />
        </div>

        {preview ? (
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-navy-950/60">
            <img src={preview} alt="Screenshot preview" className="max-h-80 w-full object-contain" />
            <button
              type="button"
              onClick={() => pick(null)}
              className="absolute right-2 top-2 rounded-lg bg-navy-950/80 p-1.5 text-slate-300 transition hover:bg-red-500/30 hover:text-white"
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center justify-between border-t border-white/5 px-3 py-2 text-[0.7rem] text-slate-400">
              <span className="min-w-0 truncate">{file?.name}</span>
              <span className="shrink-0">{file ? (file.size / 1024).toFixed(0) : '0'} KB</span>
            </div>
          </div>
        ) : null}

        {fileError ? <InlineNote tone="warn">{fileError}</InlineNote> : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={scanner.loading} disabled={!file}>
            <Sparkles className="h-4 w-4" /> Extract &amp; analyse
          </Button>
          <span className="text-xs text-slate-500">The image stays in memory and is discarded after extraction.</span>
        </div>

        <div className="divider" />
        <p className="text-[0.7rem] leading-relaxed text-slate-500">
          Screenshots can be edited. Treat a screenshot as a claim to verify, not proof of identity or payment.
        </p>
      </form>
    </ScanLayout>
  );
}

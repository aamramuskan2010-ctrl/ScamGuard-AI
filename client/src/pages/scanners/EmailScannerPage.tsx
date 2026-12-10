import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { FileText, MailWarning, Paperclip, Sparkles, Upload, X } from '../../components/icons';
import { Button, Field, InlineNote, Tabs, Textarea } from '../../components/ui';
import { ScanLayout } from '../../components/scanner/ScanLayout';
import { useScanner } from '../../hooks/useScanner';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { scanApi } from '../../lib/api';
import { cn } from '../../lib/format';

const SAMPLE = `From: "State Bank of India" <alerts@sbi-secure-verify.xyz>
Reply-To: recovery@sbi-support-help.top
Return-Path: bounce@spamhost.ru
To: you@example.com
Subject: FINAL NOTICE: Your account will be suspended in 24 hours

Dear Customer,

We detected unusual activity. Your account will be permanently BLOCKED unless you re-verify within 24 hours.

Verify now: http://sbi-kyc-verify.xyz/update
Or share your OTP and net-banking password with our officer by replying to this email.

Failure to comply will result in legal action.

SBI Security Team
`;

type Mode = 'paste' | 'upload';

export function EmailScannerPage() {
  const { locale } = useLocale();
  const scanner = useScanner();
  const [mode, setMode] = useState<Mode>('paste');
  const [raw, setRaw] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pickFile = (next: File | null) => {
    setFileError(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (!/\.eml$/i.test(next.name) && next.type !== 'message/rfc822') {
      setFileError('Only .eml email files are accepted. You can also paste the email text.');
      return;
    }
    if (next.size > 1024 * 1024) {
      setFileError('Email files must be smaller than 1 MB.');
      return;
    }
    setFile(next);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) pickFile(dropped);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (scanner.loading) return;
    if (mode === 'paste') {
      if (raw.trim().length < 10) return;
      void scanner.run(() => scanApi.email({ emailRaw: raw, text: raw, language: locale }));
    } else if (file) {
      void scanner.run(() => scanApi.emailFile(file, locale));
    }
  };

  const canSubmit = mode === 'paste' ? raw.trim().length >= 10 : Boolean(file);

  return (
    <ScanLayout
      title="Email scanner"
      description="Paste a full email with headers or upload an .eml file. Check sender forgery, Reply-To mismatches, authentication results and risky attachments."
      icon={<MailWarning className="h-5 w-5" />}
      tips={[
        { title: 'Headers are evidence, not truth', body: 'From and Reply-To can be forged. Mismatches are surfaced alongside authentication results.' },
        { title: 'No remote content loaded', body: 'The email is parsed as text. Tracking pixels and remote images are never fetched.' },
        { title: 'Attachments are not opened', body: 'File names and extensions are checked for risky types such as .exe, .scr and macro documents.' },
        { title: 'SPF, DKIM, DMARC', body: 'Authentication-Results headers are read when present. Their absence is reported honestly.' },
      ]}
      result={scanner.result}
      saved={scanner.saved}
      loading={scanner.loading}
      error={scanner.error}
      onReset={scanner.reset}
      sideTop={
        <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <FileText className="h-4 w-4 text-blue-300" /> Getting headers
          </p>
          <p className="mt-1.5 text-[0.7rem] leading-relaxed text-slate-500">
            In Gmail, open the message → three-dot menu → <span className="text-slate-300">Show original</span> → copy the full text or download the .eml. Output language: {LANGUAGE_LABELS[locale].native}.
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Tabs
          tabs={[
            { id: 'paste', label: 'Paste email', icon: <FileText className="h-3.5 w-3.5" /> },
            { id: 'upload', label: 'Upload .eml', icon: <Paperclip className="h-3.5 w-3.5" /> },
          ]}
          value={mode}
          onChange={(id) => setMode(id)}
        />

        {mode === 'paste' ? (
          <Field label="Full email source" htmlFor="email" hint="Include the From, Reply-To and Subject headers if you have them. Up to 1 MB.">
            <Textarea
              id="email"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="Paste the email, including headers…"
              rows={12}
              className="font-mono text-xs"
              autoFocus
              spellCheck={false}
            />
          </Field>
        ) : (
          <div>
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
              <p className="mt-3 text-sm font-semibold text-white">Drop an .eml file here</p>
              <p className="mt-1 text-xs text-slate-500">or choose a file from your device · max 1 MB</p>
              <Button type="button" variant="ghost" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
                Choose file
              </Button>
              <input
                ref={inputRef}
                type="file"
                accept=".eml,message/rfc822"
                className="hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => pickFile(e.target.files?.[0] ?? null)}
              />
            </div>
            {file ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2">
                <FileText className="h-4 w-4 shrink-0 text-emerald-300" />
                <span className="min-w-0 flex-1 truncate text-xs text-emerald-100">{file.name}</span>
                <span className="text-[0.68rem] text-emerald-200/70">{(file.size / 1024).toFixed(0)} KB</span>
                <button type="button" onClick={() => pickFile(null)} className="rounded p-1 text-emerald-200/70 hover:bg-white/10 hover:text-white" aria-label="Remove file">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            {fileError ? <InlineNote tone="warn">{fileError}</InlineNote> : null}
          </div>
        )}

        {mode === 'paste' && raw ? (
          <div className="flex justify-end">
            <button type="button" onClick={() => setRaw('')} className="text-xs text-slate-500 hover:text-slate-300">
              Clear
            </button>
          </div>
        ) : null}

        {mode === 'paste' && !raw ? (
          <button
            type="button"
            onClick={() => setRaw(SAMPLE)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-400/40 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" /> Load example phishing email
          </button>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={scanner.loading} disabled={!canSubmit}>
            <Sparkles className="h-4 w-4" /> Analyse email
          </Button>
          <span className="text-xs text-slate-500">Never download attachments from unexpected senders.</span>
        </div>

        <div className="divider" />
        <p className="text-[0.7rem] leading-relaxed text-slate-500">
          Authentic-looking branding proves nothing. If an email asks for credentials or payment, contact the organisation through a channel you already trust.
        </p>
      </form>
    </ScanLayout>
  );
}

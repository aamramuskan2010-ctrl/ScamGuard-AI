import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe, Languages, MessageSquare, ShieldCheck, Sparkles, Wand2 } from '../../components/icons';
import { Button, Field, InlineNote, Textarea } from '../../components/ui';
import { ScanLayout } from '../../components/scanner/ScanLayout';
import { useScanner } from '../../hooks/useScanner';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { useAuth } from '../../context/AuthContext';
import { scanApi } from '../../lib/api';

const EXAMPLE = `URGENT: Dear customer, your SBI account will be BLOCKED today due to incomplete KYC. Share the OTP sent to your phone and your UPI PIN with our verification officer to keep your account active. Click http://sbi-kyc-verify.xyz/update or call 98xxxxxx21 immediately.`;

export function MessageScannerPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const scanner = useScanner();
  const location = useLocation();
  const [text, setText] = useState('');

  useEffect(() => {
    const draft = (location.state as { draft?: string } | null)?.draft;
    if (draft && draft.trim()) setText(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canSubmit = text.trim().length >= 2;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || scanner.loading) return;
    void scanner.run(() => scanApi.message({ text: text.trim(), language: locale }));
  };

  return (
    <ScanLayout
      title="Message scanner"
      description="Paste an SMS, WhatsApp, Telegram, social-media or chat message. The engine looks for coercion, credential requests, payment demands, impersonation and deceptive links."
      icon={<MessageSquare className="h-5 w-5" />}
      tips={[
        { title: 'Indicators are weighted', body: 'Urgency alone is weak; urgency plus an OTP request or payment is strong.' },
        { title: 'Legitimate warnings count', body: 'If a message tells you not to share an OTP, that pattern is down-weighted, as real banks do this.' },
        { title: 'Links are inspected structurally', body: 'Embedded links are checked for lookalike domains and deception, never opened.' },
        { title: 'Multilingual', body: 'English, Hindi and Telugu — including romanized text — are detected and explained in your chosen language.' },
      ]}
      result={scanner.result}
      saved={scanner.saved}
      loading={scanner.loading}
      error={scanner.error}
      onReset={scanner.reset}
      sideTop={
        <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Languages className="h-4 w-4 text-blue-300" /> Output language
          </p>
          <p className="mt-1.5 text-[0.7rem] leading-relaxed text-slate-500">
            Explanations and actions will be returned in <span className="font-semibold text-slate-300">{LANGUAGE_LABELS[locale].native}</span>. Change it in the top bar.
          </p>
          {!user ? (
            <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-amber-200/80">
              <ShieldCheck className="h-3.5 w-3.5" /> Sign in to save this report.
            </p>
          ) : null}
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Suspicious message"
          htmlFor="message"
          hint="Up to 12,000 characters are analysed. Sensitive values such as OTPs and card numbers are masked in saved previews."
        >
          <Textarea
            id="message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the full message here, including the sender name if you have it…"
            rows={9}
            maxLength={14000}
            autoFocus
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setText(EXAMPLE)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-400/40 hover:text-white"
            >
              <Wand2 className="h-3.5 w-3.5" /> Load example scam
            </button>
            {text ? (
              <button type="button" onClick={() => setText('')} className="text-xs text-slate-500 hover:text-slate-300">
                Clear
              </button>
            ) : null}
          </div>
          <span className={text.length > 12000 ? 'text-xs text-amber-300' : 'text-xs text-slate-500'}>{text.length.toLocaleString()} chars</span>
        </div>

        {text.length > 12000 ? (
          <InlineNote tone="warn">Only the first 12,000 characters will be analysed; the report will note that the input was truncated.</InlineNote>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={scanner.loading} disabled={!canSubmit}>
            <Sparkles className="h-4 w-4" /> Analyse message
          </Button>
          <span className="text-xs text-slate-500">Rate-limited to protect the service.</span>
        </div>

        <div className="divider" />
        <p className="text-[0.7rem] leading-relaxed text-slate-500">
          <Globe className="mr-1 inline h-3.5 w-3.5 text-blue-400" />
          Never reply to a suspicious message or call the number it gives you. Verify through an official app or a number you find yourself.{' '}
          <Link to="/app/awareness" className="text-blue-300 hover:underline">
            Learn the patterns
          </Link>
          .
        </p>
      </form>
    </ScanLayout>
  );
}

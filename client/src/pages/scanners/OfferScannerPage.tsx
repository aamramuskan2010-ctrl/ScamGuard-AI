import { useState, type FormEvent } from 'react';
import { Banknote, Gift, Sparkles, TrendingUp } from '../../components/icons';
import { Button, Field, InlineNote, Textarea } from '../../components/ui';
import { ScanLayout } from '../../components/scanner/ScanLayout';
import { useScanner } from '../../hooks/useScanner';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { scanApi } from '../../lib/api';

const EXAMPLE = `Congratulations! You are selected for a part-time job. Earn Rs 3,000–8,000 per day by completing simple online tasks from your phone. No experience needed. To start, pay a refundable registration fee of Rs 499 and join our Telegram group. After 3 tasks we will transfer your salary and deposit. Hurry, only 10 slots left today! Contact HR on WhatsApp +91 90xxxxxx12.`;

const PATTERNS = [
  { icon: TrendingUp, title: 'Investment & trading', body: 'Guaranteed returns, VIP trading groups, fake SEBI registrations.' },
  { icon: Banknote, title: 'Loan & refund offers', body: 'Instant approval without checks, upfront processing fees.' },
  { icon: Gift, title: 'Lottery & prizes', body: 'You won a draw you never entered, pay a fee to release it.' },
];

export function OfferScannerPage() {
  const { locale } = useLocale();
  const scanner = useScanner();
  const [text, setText] = useState('');

  const canSubmit = text.trim().length >= 10;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || scanner.loading) return;
    void scanner.run(() => scanApi.offer({ text: text.trim(), language: locale }));
  };

  return (
    <ScanLayout
      title="Offer scanner"
      description="Check a job offer, loan, lottery, refund, investment or business proposal for advance-fee, Ponzi, task-scam and fake-recruiter patterns."
      icon={<Gift className="h-5 w-5" />}
      tips={[
        { title: 'Red flags are named', body: 'Advance fees, unrealistic returns and recruitment without an interview are explained, not just scored.' },
        { title: 'Regulator checks are your job', body: 'ScamGuard does not verify registrations. Cross-check companies on SEBI, RBI or the relevant regulator yourself.' },
        { title: 'Links included', body: 'Any links in the offer are inspected like a URL scan, without being opened.' },
        { title: 'Beware recovery fraud', body: 'People who promise to recover lost money for an upfront fee are usually running a second scam.' },
      ]}
      result={scanner.result}
      saved={scanner.saved}
      loading={scanner.loading}
      error={scanner.error}
      onReset={scanner.reset}
      sideTop={
        <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
          <p className="mb-2 text-xs font-semibold text-slate-200">Common offer scams</p>
          <ul className="space-y-2">
            {PATTERNS.map((p) => (
              <li key={p.title} className="flex gap-2">
                <p.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <div>
                  <p className="text-[0.72rem] font-medium text-slate-300">{p.title}</p>
                  <p className="text-[0.68rem] leading-relaxed text-slate-500">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[0.68rem] text-slate-500">Output language: {LANGUAGE_LABELS[locale].native}</p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Offer details" htmlFor="offer" hint="Paste the full offer message, including any salary, fee or return figures and contact details.">
          <Textarea
            id="offer"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the job, loan, lottery, investment or refund offer here…"
            rows={10}
            maxLength={14000}
            autoFocus
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setText(EXAMPLE)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-400/40 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" /> Load example offer
          </button>
          <span className="text-xs text-slate-500">{text.length.toLocaleString()} chars</span>
        </div>

        {text.length > 12000 ? (
          <InlineNote tone="warn">Only the first 12,000 characters will be analysed; the report will note the truncation.</InlineNote>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={scanner.loading} disabled={!canSubmit}>
            <Sparkles className="h-4 w-4" /> Analyse offer
          </Button>
          <span className="text-xs text-slate-500">Never pay a fee to receive a job, prize or refund.</span>
        </div>

        <div className="divider" />
        <p className="text-[0.7rem] leading-relaxed text-slate-500">
          If you already paid, call your bank immediately, then report at cybercrime.gov.in or dial 1930. Keep payment receipts and the scammer&apos;s details.
        </p>
      </form>
    </ScanLayout>
  );
}

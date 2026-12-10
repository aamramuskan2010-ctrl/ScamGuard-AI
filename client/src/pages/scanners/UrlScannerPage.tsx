import { useState, type FormEvent } from 'react';
import { Globe, Link2, Lock, ShieldCheck, Sparkles } from '../../components/icons';
import { Button, Field, InlineNote, Input } from '../../components/ui';
import { ScanLayout } from '../../components/scanner/ScanLayout';
import { useScanner } from '../../hooks/useScanner';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { useConfig } from '../../context/ConfigContext';
import { scanApi } from '../../lib/api';
import { looksLikeHttpUrl } from '../../lib/format';

const EXAMPLES = ['http://sbi-kyc-verify.xyz/update', 'https://paytm-rewards-offer.top/claim', 'https://amaz0n.in.account-check.net/login'];

export function UrlScannerPage() {
  const { locale } = useLocale();
  const { config } = useConfig();
  const scanner = useScanner();
  const [url, setUrl] = useState('');

  const canSubmit = looksLikeHttpUrl(url.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || scanner.loading) return;
    void scanner.run(() => scanApi.url({ text: url.trim(), language: locale }));
  };

  return (
    <ScanLayout
      title="URL scanner"
      description="Inspect a suspicious link without opening it. ScamGuard analyses structure, hostname impersonation, redirects and threat-intelligence records."
      icon={<Link2 className="h-5 w-5" />}
      tips={[
        { title: 'Nothing is loaded', body: 'The page is never fetched, so a malicious link cannot run code in your browser or expose your IP to the attacker.' },
        { title: 'Private targets rejected', body: 'Localhost, private IP ranges and internal hostnames are blocked to prevent server-side request forgery.' },
        { title: 'Lookalikes detected', body: 'Character substitutions, punycode and brand names on unrelated domains are flagged with the exact pattern.' },
        { title: 'DNS and TLS', body: config?.dnsLookup ? 'DNS resolution runs server-side. TLS inspection is ' + (config.tlsInspection ? 'enabled.' : 'disabled on this server.') : 'Optional DNS/TLS lookups are disabled on this server; structure checks still run.' },
      ]}
      result={scanner.result}
      saved={scanner.saved}
      loading={scanner.loading}
      error={scanner.error}
      onReset={scanner.reset}
      sideTop={
        <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Lock className="h-4 w-4 text-emerald-300" /> Safe inspection
          </p>
          <p className="mt-1.5 text-[0.7rem] leading-relaxed text-slate-500">
            Output language: <span className="font-semibold text-slate-300">{LANGUAGE_LABELS[locale].native}</span>. We never visit the URL or submit any form on it.
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Suspicious URL" htmlFor="url" hint="Include the full address, e.g. https://example.com/login?ref=123">
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              className="pl-9 font-mono text-sm"
              autoFocus
              spellCheck={false}
              maxLength={2048}
            />
          </div>
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Try:</span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setUrl(example)}
              className="max-w-full truncate rounded-md border border-white/10 bg-white/5 px-2 py-1 font-mono text-[0.7rem] text-slate-400 transition hover:border-violet-400/40 hover:text-white"
            >
              {example}
            </button>
          ))}
        </div>

        {url && !canSubmit ? <InlineNote tone="warn">That does not look like a full web address. A URL needs a domain such as example.com.</InlineNote> : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={scanner.loading} disabled={!canSubmit}>
            <Sparkles className="h-4 w-4" /> Analyse URL
          </Button>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5" /> No page fetch
          </span>
        </div>

        <div className="divider" />
        <p className="text-[0.7rem] leading-relaxed text-slate-500">
          A low score does not prove a site is safe. If you need to reach a bank or government service, open it from an app or type the official address yourself.
        </p>
      </form>
    </ScanLayout>
  );
}

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Bot,
  CircleHelp,
  ExternalLink,
  Info,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from '../components/icons';
import { Button, Card, Textarea } from '../components/ui';
import { useLocale, LANGUAGE_LABELS } from '../context/LocaleContext';
import { useToast } from '../context/ToastContext';
import { assistantApi, ApiError } from '../lib/api';
import { cn } from '../lib/format';
import type { AssistantReply } from '../lib/types';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  reply?: AssistantReply;
  pending?: boolean;
  error?: boolean;
}

const SUGGESTIONS = [
  'I received an OTP request claiming my account will be blocked. Is it a scam?',
  'Someone offered me a work-from-home job but asked for a registration fee. What should I do?',
  'I think I lost money to a UPI scam. What are the first steps in India?',
  'How can I check if a website is a lookalike of my bank?',
];

function BotIcon() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/80 to-violet-600/80 text-white">
      <Bot className="h-4 w-4" />
    </span>
  );
}

function UserIcon() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300">
      <User className="h-4 w-4" />
    </span>
  );
}

/** Render a small, safe subset of markdown: line breaks, bullets and **bold**. */
function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  const nodes: ReactNode[] = [];
  let list: string[] = [];

  const flush = (key: string) => {
    if (list.length === 0) return;
    nodes.push(
      <ul key={`ul-${key}`} className="my-1.5 space-y-1 pl-1">
        {list.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>,
    );
    list = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const bullet = /^[-*•]\s+/.exec(trimmed);
    const numbered = /^\d+[.)]\s+/.exec(trimmed);
    if (bullet) {
      list.push(trimmed.replace(/^[-*•]\s+/, ''));
      return;
    }
    if (numbered) {
      list.push(trimmed.replace(/^\d+[.)]\s+/, ''));
      return;
    }
    flush(String(index));
    if (!trimmed) {
      nodes.push(<div key={`sp-${index}`} className="h-1.5" />);
    } else if (/^#{1,4}\s/.test(trimmed)) {
      nodes.push(
        <p key={index} className="mt-2 text-sm font-semibold text-white">
          {inline(trimmed.replace(/^#+\s/, ''))}
        </p>,
      );
    } else {
      nodes.push(
        <p key={index} className="text-sm leading-relaxed text-slate-200">
          {inline(trimmed)}
        </p>,
      );
    }
  });
  flush('end');

  return <div className="space-y-1">{nodes}</div>;
}

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.78em] text-blue-200">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function AssistantPage() {
  const { locale } = useLocale();
  const toast = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const counter = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || sending) return;
    counter.current += 1;
    const userMsg: ChatMessage = { id: counter.current, role: 'user', content: text };
    counter.current += 1;
    const pendingId = counter.current;
    setMessages((prev) => [...prev, userMsg, { id: pendingId, role: 'assistant', content: '', pending: true }]);
    setInput('');
    setSending(true);
    try {
      const history = [...messages.filter((m) => !m.pending && !m.error), userMsg]
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));
      const reply = await assistantApi.send(history, locale);
      setMessages((prev) =>
        prev.map((m) => (m.id === pendingId ? { id: pendingId, role: 'assistant', content: reply.reply, reply } : m)),
      );
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'The assistant could not respond. Please try again.';
      setMessages((prev) =>
        prev.map((m) => (m.id === pendingId ? { id: pendingId, role: 'assistant', content: message, error: true } : m)),
      );
      toast.error('Assistant unavailable', message);
    } finally {
      setSending(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-4xl flex-col">
      <div className="mb-4 flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/20 to-blue-600/20 text-violet-300">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">Safety assistant</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ask what to do next about a suspicious message or a loss. Guidance is general safety information, not legal or financial advice.
          </p>
        </div>
      </div>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-violet-300">
                <CircleHelp className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-white">What would you like to check?</h2>
              <p className="mt-1 text-sm text-slate-400">
                Describe what happened in your own words — English, Hindi or Telugu. I can suggest evidence to keep and official steps to take.
              </p>
              <div className="mt-5 grid gap-2 text-left">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="group flex items-start gap-2.5 rounded-xl border border-white/8 bg-navy-900/40 p-3 text-left text-sm text-slate-300 transition hover:border-violet-400/35 hover:text-white"
                  >
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-violet-300 transition group-hover:translate-x-0.5" />
                    {s}
                  </button>
                ))}
              </div>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[0.7rem] text-slate-500">
                <Info className="h-3.5 w-3.5" /> Assistant output is labelled when it is AI-generated or rule-guided.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                {m.role === 'user' ? <UserIcon /> : <BotIcon />}
                <div className={cn('min-w-0 max-w-[85%]', m.role === 'user' && 'text-right')}>
                  <div
                    className={cn(
                      'inline-block rounded-2xl px-3.5 py-2.5 text-left',
                      m.role === 'user'
                        ? 'bg-gradient-to-br from-blue-600/70 to-violet-600/70 text-white'
                        : m.error
                          ? 'border border-red-400/25 bg-red-500/10'
                          : 'border border-white/8 bg-navy-900/60',
                    )}
                  >
                    {m.pending ? (
                      <div className="flex items-center gap-2 py-0.5 text-sm text-slate-400">
                        <span className="flex gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.2s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.1s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400" />
                        </span>
                        Thinking…
                      </div>
                    ) : m.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
                    ) : m.error ? (
                      <p className="text-sm leading-relaxed text-red-200">{m.content}</p>
                    ) : (
                      <RichText text={m.content} />
                    )}
                  </div>

                  {m.reply ? (
                    <div className="mt-2 space-y-2 text-left">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'badge border',
                            m.reply.mode === 'ai'
                              ? 'border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-300'
                              : 'border-sky-400/30 bg-sky-500/10 text-sky-300',
                          )}
                        >
                          {m.reply.mode === 'ai' ? 'AI-assisted' : 'Guided guidance'}
                        </span>
                        {m.reply.analysis ? (
                          <span className="badge border border-white/10 bg-white/5 text-slate-300">
                            risk {m.reply.analysis.riskScore}/100
                          </span>
                        ) : null}
                      </div>

                      {m.reply.analysis ? (
                        <div className="rounded-lg border border-white/8 bg-navy-950/40 p-2.5 text-xs text-slate-400">
                          <p className="font-medium text-slate-200">{m.reply.analysis.verdict}</p>
                          {m.reply.analysis.topSignals.length > 0 ? (
                            <p className="mt-1 text-[0.7rem]">{m.reply.analysis.topSignals.join(' · ')}</p>
                          ) : null}
                        </div>
                      ) : null}

                      {m.reply.sources.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {m.reply.sources.map((source) => (
                            <a
                              key={source.url}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-blue-400/20 bg-blue-500/10 px-2 py-1 text-[0.68rem] font-medium text-blue-200 hover:text-white"
                            >
                              {source.label} <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      ) : null}

                      <p className="flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-slate-500">
                        <Info className="mt-0.5 h-3 w-3 shrink-0" /> {m.reply.disclaimer}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>

        {messages.length > 0 ? (
          <div className="border-t border-white/5 bg-red-500/5 px-4 py-2.5">
            <p className="flex flex-wrap items-center gap-1.5 text-[0.68rem] text-red-200/80">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              In India, report financial cyber-fraud at{' '}
              <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                cybercrime.gov.in
              </a>{' '}
              or call <span className="font-bold">1930</span>. For immediate danger, call <span className="font-bold">112</span>.
            </p>
          </div>
        ) : null}

        <form onSubmit={submit} className="border-t border-white/8 p-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder={`Ask in ${LANGUAGE_LABELS[locale].english}… (Shift+Enter for a new line)`}
              rows={2}
              maxLength={4000}
              className="min-h-[2.75rem] resize-none"
              aria-label="Message the safety assistant"
            />
            <Button type="submit" loading={sending} disabled={!input.trim()} className="h-11 shrink-0 px-4">
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.65rem] text-slate-500">
            <span className="flex items-center gap-1.5">
              <BadgeCheck className="h-3.5 w-3.5" /> Do not share OTPs, PINs, passwords or card CVVs here.
            </span>
            <Link to="/app/awareness" className="flex items-center gap-1 hover:text-slate-300">
              <BookOpen className="h-3.5 w-3.5" /> Awareness hub
            </Link>
          </div>
        </form>
      </Card>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.68rem] text-slate-600">
        <span className="flex items-center gap-1.5">
          <Phone className="h-3 w-3" /> Helplines: 1930 (cyber-fraud) · 112 (emergency)
        </span>
        <span>Assistant answers are not a substitute for official advice.</span>
      </div>
    </div>
  );
}

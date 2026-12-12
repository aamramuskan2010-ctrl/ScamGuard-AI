import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Info,
  LifeBuoy,
  ListChecks,
  PhoneCall,
  Shield,
  ShieldAlert,
} from '../components/icons';
import { Badge, Card, InlineNote, SectionHeading } from '../components/ui';

interface Channel {
  name: string;
  operator: string;
  href: string;
  phone?: string;
  bestFor: string;
  steps: string[];
  tone: 'blue' | 'green' | 'violet';
  icon: typeof PhoneCall;
}

const PRIMARY_CHANNELS: Channel[] = [
  {
    name: 'Helpline 1930',
    operator: 'National Cyber Crime Financial Fraud Helpline · Ministry of Home Affairs',
    href: 'https://cybercrime.gov.in/Webform/Helpline.aspx',
    phone: '1930',
    bestFor: 'Money already debited — UPI, card, net-banking or wallet fraud.',
    steps: [
      'Call 1930 as soon as you notice the loss — the first 24 hours matter most.',
      'Keep the transaction ID, UPI reference, amount, time and the scammer’s number or handle ready.',
      'Ask your bank to flag the transaction as unauthorised and request a freeze on the receiving account.',
    ],
    tone: 'blue',
    icon: PhoneCall,
  },
  {
    name: 'cybercrime.gov.in',
    operator: 'National Cyber Crime Reporting Portal',
    href: 'https://cybercrime.gov.in',
    bestFor: 'Filing a formal complaint for financial fraud, phishing, sextortion, social-media and other cybercrimes.',
    steps: [
      'Open the portal and choose “Report Financial Fraud” for money-related scams.',
      'Upload screenshots, the transaction reference and the scammer’s contact details.',
      'Save your acknowledgement / complaint number so you can track the case.',
    ],
    tone: 'green',
    icon: ShieldAlert,
  },
  {
    name: 'Chakshu — Sanchar Saathi',
    operator: 'Department of Telecommunications · Government of India',
    href: 'https://sancharsaathi.gov.in',
    bestFor: 'Reporting fraudulent calls, SMS, WhatsApp messages, fake links and spoofed numbers; checking IMEI and lost phones.',
    steps: [
      'Open the portal and go to “Chakshu” to report suspected fraud communication.',
      'Attach the screenshot, sender number and the date you received it.',
      'Use Sanchar Saathi to verify an IMEI, block a lost/stolen handset or check connections issued in your name.',
    ],
    tone: 'violet',
    icon: Building2,
  },
];

const ADDITIONAL_RESOURCES = [
  {
    name: 'RBI — unauthorised transactions & ombudsman',
    href: 'https://www.rbi.org.in',
    note: 'Bank had no response? Escalate to the RBI Integrated Ombudsman and check the “Zero Liability” rules.',
  },
  {
    name: 'SEBI — verify an investment adviser',
    href: 'https://www.sebi.gov.in',
    note: 'Confirm a trading, portfolio or advisory entity is registered before sending money.',
  },
  {
    name: 'CERT-In — cyber security incidents',
    href: 'https://www.cert-in.org.in',
    note: 'Report malware, hacking, data leaks and other national cyber-security incidents.',
  },
];

const CONTAINMENT_STEPS = [
  {
    title: 'Contain the damage first',
    body: 'If money left your account, call your bank now to freeze the card/account and stop further debits. Then call 1930 and file at cybercrime.gov.in. Doing both gives the best chance of holding the funds.',
    icon: PhoneCall,
  },
  {
    title: 'Secure credentials you shared',
    body: 'Change your bank, UPI, email and social-media passwords. Turn on two-factor authentication, log out other sessions, and revoke any OTP or app permissions the scammer convinced you to grant.',
    icon: Shield,
  },
  {
    title: 'Preserve the evidence',
    body: 'Screenshot the chats, messages, caller IDs, payment receipts and links before blocking. Note exact times, amounts and reference numbers — these make or break a complaint.',
    icon: ListChecks,
  },
  {
    title: 'Protect your identity',
    body: 'If Aadhaar, PAN, KYC or a selfie was exposed, report it and watch your credit activity. Never pay a “recovery agent” who asks for an upfront fee — that is usually a second scam.',
    icon: ShieldAlert,
  },
];

function ChannelCard({ channel }: { channel: Channel }) {
  const Icon = channel.icon;
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-blue-300">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-white">{channel.name}</h3>
            {channel.phone ? (
              <Badge tone={channel.tone}>
                <PhoneCall className="mr-1 h-3 w-3" /> {channel.phone}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-[0.7rem] leading-relaxed text-slate-500">{channel.operator}</p>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        <span className="font-semibold text-slate-200">Best for: </span>
        {channel.bestFor}
      </p>

      <ol className="mt-3 flex-1 space-y-2">
        {channel.steps.map((step, i) => (
          <li key={i} className="flex gap-2.5 text-[0.8rem] leading-relaxed text-slate-400">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[0.65rem] font-bold text-slate-300">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap gap-2">
        {channel.phone ? (
          <a
            href={`tel:${channel.phone}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-400/30 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-100 transition hover:border-blue-400/50 hover:bg-blue-500/25"
          >
            <PhoneCall className="h-3.5 w-3.5" /> Call {channel.phone}
          </a>
        ) : null}
        <a
          href={channel.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-blue-400/40 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Open official site
        </a>
      </div>
    </Card>
  );
}

export function EmergencyDirectoryPage({ standalone = false }: { standalone?: boolean }) {
  const content = (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-red-400/25 bg-gradient-to-br from-red-500/20 to-amber-500/20 text-red-300">
            <LifeBuoy className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-red-300">Emergency response</p>
            <h1 className="mt-0.5 text-2xl font-bold text-white sm:text-3xl">Scam response &amp; reporting directory</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              If you have lost money or shared credentials, act now. Every step below links to an official Indian
              government or regulator channel — ScamGuard never files or pays on your behalf.
            </p>
          </div>
        </div>
        {standalone ? (
          <Link to="/" className="btn btn-ghost text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        ) : null}
      </div>

      <Card className="border-red-400/25 bg-red-500/5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/20 text-red-300">
            <Clock className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">The “golden hour” matters</p>
            <p className="text-[0.8rem] leading-relaxed text-slate-300">
              Report a financial fraud within the first 24 hours — ideally within minutes. Fast action lets banks and
              the cybercrime portal freeze the receiving account before the money is moved again.
            </p>
          </div>
          <a
            href="tel:1930"
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-2 text-xs font-bold text-red-100 transition hover:bg-red-500/30"
          >
            <PhoneCall className="h-3.5 w-3.5" /> Call 1930
          </a>
        </div>
      </Card>

      <section>
        <SectionHeading
          eyebrow="Official reporting channels"
          title="Where to report, in order"
          description="These are first-party Government of India channels. Use the helpline for money lost and the portals for the written complaint."
        />
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {PRIMARY_CHANNELS.map((channel) => (
            <ChannelCard key={channel.name} channel={channel} />
          ))}
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Rapid containment"
          title="Steps to take in the first hour"
          description="Work through these while your complaint is being registered. Containment limits the loss; it does not replace an official report."
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CONTAINMENT_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-blue-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{step.title}</p>
                    <p className="mt-1 text-[0.8rem] leading-relaxed text-slate-400">{step.body}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Escalation &amp; verification"
          title="Other official resources"
          description="Use these when a bank, broker or incident needs escalation or verification."
        />
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {ADDITIONAL_RESOURCES.map((resource) => (
            <a
              key={resource.href}
              href={resource.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col rounded-xl border border-white/8 bg-navy-900/40 p-4 transition hover:border-blue-400/35"
            >
              <span className="flex items-center justify-between gap-2 text-sm font-semibold text-white group-hover:text-blue-200">
                <span className="min-w-0">{resource.name}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-blue-300" />
              </span>
              <span className="mt-1.5 text-[0.75rem] leading-relaxed text-slate-500">{resource.note}</span>
            </a>
          ))}
        </div>
      </section>

      <InlineNote tone="warn">
        <span className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Official agencies never ask you to pay a fee to “recover” money, never request OTPs, and never ask you to
            install a remote-access app. If someone offers instant recovery for an upfront payment, treat it as a scam.
          </span>
        </span>
      </InlineNote>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Not sure if something is a scam?</p>
              <p className="text-[0.8rem] text-slate-400">Run it through the scanner first, then report if it is confirmed.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/scan/message" className="btn btn-primary px-3 py-2 text-xs">
              Scan a message <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to={standalone ? '/awareness' : '/app/awareness'} className="btn btn-ghost px-3 py-2 text-xs">
              <Globe className="h-3.5 w-3.5" /> Awareness hub
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );

  if (standalone) {
    return <div className="app-bg min-h-screen px-4 py-8 sm:px-6">{content}</div>;
  }
  return content;
}

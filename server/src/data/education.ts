export interface ArticleSection {
  heading: string;
  body: string;
}

export interface Article {
  id: string;
  title: string;
  category: string;
  readMinutes: number;
  summary: string;
  sections: ArticleSection[];
  takeaways: string[];
}

export const SCAM_CATEGORIES = [
  {
    id: 'phishing',
    name: 'Phishing messages',
    icon: 'Mail',
    description:
      'Messages that imitate a bank, employer, delivery company or government office to make you click a link, call a number or share a code.',
    redFlags: ['Unexpected link', 'Urgent deadline', 'Request for OTP/PIN', 'Lookalike domain'],
  },
  {
    id: 'fake-offers',
    name: 'Fake offers & giveaways',
    icon: 'Gift',
    description:
      'Prizes, free phones, lottery wins and unbelievable discounts that require a fee, a form or a "verification" payment.',
    redFlags: ['Prize you never entered for', 'Upfront fee', 'Too-cheap price', 'Countdown pressure'],
  },
  {
    id: 'job-scams',
    name: 'Job & task scams',
    icon: 'Briefcase',
    description:
      'Work-from-home, part-time typing, review or "task" jobs that ask for a registration deposit or move you to Telegram groups.',
    redFlags: ['Pay-to-work', 'Daily earning promises', 'No interview', 'Telegram-only contact'],
  },
  {
    id: 'investment',
    name: 'Investment fraud',
    icon: 'TrendingUp',
    description:
      'Guaranteed-return schemes, trading signal groups and crypto "doubling" platforms, often with fake dashboards showing profits.',
    redFlags: ['Guaranteed returns', 'Pressure to invest fast', 'Unregistered adviser', 'Withdrawal fees'],
  },
  {
    id: 'impersonation',
    name: 'Impersonation & fake support',
    icon: 'UserX',
    description:
      'Someone pretends to be a relative, police officer, bank official or tech-support agent to extract money or remote access.',
    redFlags: ['New number', 'Secrecy request', 'Remote-access app', 'Payment only by gift card/crypto'],
  },
  {
    id: 'otp-fraud',
    name: 'OTP & banking fraud',
    icon: 'KeyRound',
    description:
      'Calls or messages that ask for an OTP, UPI PIN or card details, or send a "collect request" disguised as a refund.',
    redFlags: ['OTP request', 'QR to receive money', 'Collect request', 'App installation'],
  },
  {
    id: 'delivery',
    name: 'Delivery & customs scams',
    icon: 'Package',
    description:
      'Fake courier messages about a held parcel, unpaid customs duty or failed delivery that lead to a small payment page.',
    redFlags: ['Small clearance fee', 'Tracking link from SMS', 'Unknown courier', 'Address confirmation form'],
  },
  {
    id: 'romance',
    name: 'Romance & emergency scams',
    icon: 'Heart',
    description:
      'Long-built relationships or sudden emergencies that end with a request for money, gift cards or crypto.',
    redFlags: ['Never meets in person', 'Emergency money request', 'Gift cards', 'Deployed abroad story'],
  },
];

export const ARTICLES: Article[] = [
  {
    id: 'spot-phishing',
    title: 'How to spot a phishing message in under 30 seconds',
    category: 'phishing',
    readMinutes: 4,
    summary:
      'Phishing works by combining a believable sender with urgency and a single action. A quick four-question check defeats most attempts.',
    sections: [
      {
        heading: '1. Did I expect this?',
        body: 'A bank, courier or employer you did not contact is a weak source. Unexpected messages should be treated as unverified until you confirm them through an app or number you already have.',
      },
      {
        heading: '2. What is it asking me to do?',
        body: 'Click, call, pay or share a code. Any message that combines more than one of these under time pressure deserves suspicion. Real organisations rarely require an instant decision by SMS.',
      },
      {
        heading: '3. Where does the link really go?',
        body: 'Long-press or hover a link to preview the destination. Compare the registered domain, not the words in the path. "sbi.secure-login.xyz" is not sbi.co.in. Short links hide the destination entirely.',
      },
      {
        heading: '4. Can I verify it independently?',
        body: 'Open the official app, type the official domain yourself, or call the number printed on your card. If independent verification is impossible, do not act on the message.',
      },
    ],
    takeaways: [
      'Unexpected + urgent + one action = stop and verify.',
      'Never use contact details supplied inside a suspicious message.',
      'No genuine bank asks for an OTP or PIN.',
    ],
  },
  {
    id: 'otp-safety',
    title: 'OTP, UPI PIN and the "collect request" trick',
    category: 'otp-fraud',
    readMinutes: 3,
    summary:
      'A UPI collect request is a payment request, not a refund. Approving it sends money out of your account. Receiving money never requires a PIN.',
    sections: [
      {
        heading: 'What an OTP actually authorises',
        body: 'An OTP is a one-time key that authorises an action, often a payment or login. Whoever has the OTP can complete that action. Sharing it is equivalent to handing over your signature.',
      },
      {
        heading: 'The "receive money" lie',
        body: 'Scammers tell victims to scan a QR code or approve a collect request to "receive" a refund. In UPI, scanning or approving a collect request authorises an outgoing payment. There is no legitimate flow where you must enter your PIN to receive money.',
      },
      {
        heading: 'If you already approved it',
        body: 'Call your bank immediately, report the transaction as unauthorised, and file a complaint at cybercrime.gov.in or on 1930 in India. Speed matters because banks can sometimes freeze the receiving account.',
      },
    ],
    takeaways: [
      'Never share an OTP, not even with someone claiming to be from your bank.',
      'Approving a collect request sends money; it does not receive it.',
      'Receiving money never needs your PIN.',
    ],
  },
  {
    id: 'fake-jobs',
    title: 'Why "pay a deposit to start work" is always a scam',
    category: 'job-scams',
    readMinutes: 3,
    summary:
      'Legitimate employers pay you. Any job that requires a registration, training, kit or security deposit before you start is monetising the applicant, not hiring them.',
    sections: [
      {
        heading: 'The task-scam funnel',
        body: 'A typical script starts with a small paid task to build trust, then offers a "premium task" that requires a deposit and promises a larger payout. Withdrawals are blocked until you pay more. Each payment is the actual product.',
      },
      {
        heading: 'Warning signs',
        body: 'Interviews conducted only on WhatsApp or Telegram, no verifiable company domain, salary described per day rather than per month, and any request for money, gift cards or crypto.',
      },
      {
        heading: 'What to do',
        body: 'Do not pay. Verify the company through its official website and registered address. Report the recruiter to the platform. In India, you can also report to the cybercrime portal.',
      },
    ],
    takeaways: [
      'Real jobs never charge candidates.',
      'Small early payouts are bait, not proof.',
      'Verify the company domain and registration independently.',
    ],
  },
  {
    id: 'lookalike-domains',
    title: 'Lookalike domains: why HTTPS is not a safety badge',
    category: 'phishing',
    readMinutes: 4,
    summary:
      'A padlock means the connection is encrypted, not that the site is honest. Attackers can obtain certificates for misspelled domains in minutes.',
    sections: [
      {
        heading: 'Common tricks',
        body: 'Character swaps (rn for m, 0 for o), extra hyphens, brand names in subdomains, unusual top-level domains, and punycode characters that render like Latin letters.',
      },
      {
        heading: 'Read from the right',
        body: 'The registered domain is the last two labels before the path (or three for suffixes like co.in). "paytm.com.verify-user.xyz" belongs to verify-user.xyz, not Paytm.',
      },
      {
        heading: 'What actually helps',
        body: 'Type the official address yourself, use a bookmark or the official app, and avoid links from messages. ScamGuard’s URL Scanner flags structural deception and checks blocklists without opening the page.',
      },
    ],
    takeaways: [
      'HTTPS encrypts traffic; it does not verify honesty.',
      'Judge the registered domain, not the subdomain.',
      'Open official sites from your own bookmark or app.',
    ],
  },
  {
    id: 'investment-fraud',
    title: 'Guaranteed returns, fake dashboards and withdrawal fees',
    category: 'investment',
    readMinutes: 4,
    summary:
      'Investment fraud relies on early withdrawals to build trust, a dashboard showing fictional profits, and a "tax" or "fee" demanded before the final payout.',
    sections: [
      {
        heading: 'No guaranteed high returns',
        body: 'Markets carry risk. Anyone promising fixed daily or monthly percentage returns is describing a Ponzi structure, not an investment. Early investors are paid with later deposits.',
      },
      {
        heading: 'Check registration',
        body: 'In India, verify intermediaries with SEBI and banks with the RBI. A WhatsApp group administrator is not a registered adviser. Check the entity name, not just a logo on a website.',
      },
      {
        heading: 'Withdrawal traps',
        body: 'When you try to withdraw, you may be told to pay a tax, conversion fee or "liquidity" charge. Legitimate platforms deduct tax at source; they do not demand separate transfers to release your money.',
      },
    ],
    takeaways: [
      'Guaranteed high returns are a fraud marker.',
      'Check SEBI/RBI registration independently.',
      'Never pay a fee to withdraw your own money.',
    ],
  },
  {
    id: 'after-fraud',
    title: 'What to do in the first hour after losing money',
    category: 'otp-fraud',
    readMinutes: 3,
    summary:
      'Speed is the only lever you control. Banks and police can sometimes freeze funds if they are notified before the money is layered away.',
    sections: [
      {
        heading: 'Step 1 — Bank',
        body: 'Call the bank’s official number (printed on your card or on the bank’s website) and ask to block the card/account and mark the transaction as unauthorised. Note the complaint reference number.',
      },
      {
        heading: 'Step 2 — Report',
        body: 'In India, file a financial-fraud complaint at cybercrime.gov.in and call 1930. Keep transaction IDs, UPI references, screenshots and the scammer’s contact details ready.',
      },
      {
        heading: 'Step 3 — Contain',
        body: 'Change passwords and UPI PIN from a trusted device, sign out of sessions, and watch for follow-up "recovery agent" scams. No legitimate agency charges a fee to recover money.',
      },
    ],
    takeaways: [
      'Call the bank first, then report on 1930 / cybercrime.gov.in.',
      'Keep every reference number and screenshot.',
      'Recovery-fee offers are a second scam.',
    ],
  },
  {
    id: 'social-engineering',
    title: 'Social engineering: the six levers scammers pull',
    category: 'impersonation',
    readMinutes: 4,
    summary:
      'Most fraud scripts use authority, urgency, fear, reward, liking or isolation. Naming the lever makes it easier to resist.',
    sections: [
      {
        heading: 'Authority and fear',
        body: 'Police, tax, customs and bank impersonators use the threat of arrest, account blocking or legal action. Real agencies communicate in writing and never demand instant payment through chat.',
      },
      {
        heading: 'Reward and urgency',
        body: 'Prizes and limited-time offers create excitement and compress your decision time. A real prize does not require an upfront fee or your banking credentials.',
      },
      {
        heading: 'Liking and isolation',
        body: 'A friendly voice or a "wrong number" conversation can build rapport over days. Requests to keep things secret, or to avoid telling family, are a serious warning sign.',
      },
    ],
    takeaways: [
      'Name the emotional lever being used.',
      'Slow the interaction down deliberately.',
      'Secrecy requests are a red flag, not a compliment.',
    ],
  },
  {
    id: 'protect-accounts',
    title: 'A practical account-hardening checklist',
    category: 'phishing',
    readMinutes: 5,
    summary:
      'Strong unique passwords, two-factor authentication and a separate email for banking reduce the damage from any single mistake.',
    sections: [
      {
        heading: 'Passwords and 2FA',
        body: 'Use a password manager and unique passwords. Prefer an authenticator app or passkey over SMS codes, which can be phished. Never reuse your banking password anywhere else.',
      },
      {
        heading: 'SIM and number safety',
        body: 'Set a SIM-porting PIN with your mobile operator. Unexpected loss of signal can indicate SIM-swap fraud, which is used to intercept OTPs.',
      },
      {
        heading: 'Reduce your data trail',
        body: 'Remove old accounts, limit what you share publicly, and be sceptical of forms asking for Aadhaar, PAN or card details. Share documents only through verified official portals.',
      },
    ],
    takeaways: [
      'Unique passwords plus app-based 2FA.',
      'Set a SIM-port PIN.',
      'Share identity documents only through official portals.',
    ],
  },
];

export const QUIZ = [
  {
    id: 'q1',
    category: 'otp-fraud',
    question: 'Your bank calls and says an OTP is needed to "cancel a fraudulent transaction". What should you do?',
    options: [
      'Share the OTP quickly to stop the fraud',
      'Hang up and call the bank’s official number yourself',
      'Send the OTP by SMS but not WhatsApp',
      'Share only the first four digits',
    ],
    correctIndex: 1,
    explanation: 'No bank needs your OTP. Hang up and call the number printed on your card or official website.',
  },
  {
    id: 'q2',
    category: 'phishing',
    question: 'A link reads https://sbi.co.in.secure-login.xyz/verify. Which domain actually owns it?',
    options: ['sbi.co.in', 'secure-login.xyz', 'co.in', 'verify'],
    correctIndex: 1,
    explanation: 'The registered domain is the last two labels: secure-login.xyz. The trusted name is only a subdomain.',
  },
  {
    id: 'q3',
    category: 'job-scams',
    question: 'A work-from-home employer asks for a ₹999 registration fee before your first task. This is…',
    options: ['Normal onboarding', 'A scam pattern — real employers do not charge candidates', 'Acceptable if the salary is high', 'Required for tax purposes'],
    correctIndex: 1,
    explanation: 'Legitimate employers pay you. Any upfront fee is a strong fraud indicator.',
  },
  {
    id: 'q4',
    category: 'otp-fraud',
    question: 'Someone sends a UPI collect request and says "approve it to receive your refund". Approving it will…',
    options: ['Credit money to you', 'Send money from your account', 'Do nothing', 'Block your account'],
    correctIndex: 1,
    explanation: 'A collect request is a payment request. Approving it authorises an outgoing payment.',
  },
  {
    id: 'q5',
    category: 'phishing',
    question: 'Which is the strongest sign that a website is trustworthy?',
    options: ['It shows a padlock and HTTPS', 'It looks exactly like the real brand', 'You typed the official domain yourself', 'It has a countdown timer'],
    correctIndex: 2,
    explanation: 'HTTPS only encrypts traffic. Navigation you initiate to the official domain is far stronger evidence.',
  },
  {
    id: 'q6',
    category: 'investment',
    question: 'An investment group guarantees 3% daily returns. What is the most likely explanation?',
    options: ['A regulated high-yield fund', 'A Ponzi-style fraud', 'A government scheme', 'A normal stock market return'],
    correctIndex: 1,
    explanation: 'Guaranteed high daily returns are not credible in real markets and are a classic Ponzi marker.',
  },
  {
    id: 'q7',
    category: 'otp-fraud',
    question: 'In India, which official channels should you use immediately after a financial cyber-fraud?',
    options: ['Only social media', 'cybercrime.gov.in and helpline 1930, plus your bank', 'A recovery agent found online', 'Wait a week for the bank to notice'],
    correctIndex: 1,
    explanation: 'Report at cybercrime.gov.in or call 1930, and notify your bank immediately. Recovery agents charging fees are usually a second scam.',
  },
  {
    id: 'q8',
    category: 'impersonation',
    question: 'A caller claiming to be Microsoft support asks you to install AnyDesk. You should…',
    options: ['Install it so they can fix the issue', 'Install it but watch the screen', 'Refuse and hang up', 'Give them your password instead'],
    correctIndex: 2,
    explanation: 'Remote-access tools give an attacker control of your device. Real support does not cold-call you.',
  },
  {
    id: 'q9',
    category: 'fake-offers',
    question: 'You receive a message that you won a lottery you never entered, but must pay a "processing fee". This is…',
    options: ['A legitimate lottery rule', 'An advance-fee scam', 'A tax requirement', 'Safe if the amount is small'],
    correctIndex: 1,
    explanation: 'Advance-fee fraud asks you to pay to unlock a promised benefit that does not exist.',
  },
  {
    id: 'q10',
    category: 'phishing',
    question: 'A message creates urgency and asks you to keep it secret from your family. These techniques are used to…',
    options: ['Protect your privacy', 'Speed up a legitimate process', 'Prevent you from verifying and getting help', 'Comply with banking rules'],
    correctIndex: 2,
    explanation: 'Urgency plus isolation is a social-engineering pattern designed to stop independent verification.',
  },
];

export const SAFETY_CHECKLIST = [
  'I never share OTPs, PINs, passwords or full card details with anyone.',
  'I verify unexpected requests through an official app or number I find myself.',
  'I check the registered domain of a link before entering any information.',
  'I do not install remote-access or screen-sharing apps for callers.',
  'I use unique passwords and app-based two-factor authentication.',
  'I set a SIM-porting PIN with my mobile operator.',
  'I never pay a fee to receive a prize, refund, job or investment payout.',
  'I keep my banking app and phone operating system updated.',
  'I review bank statements and transaction alerts regularly.',
  'I know to call my bank and report at cybercrime.gov.in or 1930 in India after fraud.',
  'I do not let anyone rush me into a financial decision.',
  'I talk to someone I trust before acting on an unusual request.',
];

export const AWARENESS_STATS = [
  {
    figure: 'US$16.6 billion',
    label: 'Losses reported to the FBI Internet Crime Complaint Center in 2024',
    source: 'FBI IC3, 2024 Internet Crime Report',
    url: 'https://www.ic3.gov/AnnualReport/Reports/2024_IC3Report.pdf',
    year: 2024,
  },
  {
    figure: 'US$12.5 billion',
    label: 'Consumer fraud losses reported to the US Federal Trade Commission in 2024',
    source: 'FTC Consumer Sentinel Network Data Book 2024',
    url: 'https://www.ftc.gov/reports/consumer-sentinel-network-data-book-2024',
    year: 2024,
  },
  {
    figure: 'No fee, ever',
    label: 'Official guidance: genuine banks and government agencies never demand OTPs or instant payments to release money',
    source: 'RBI awareness guidance and cybercrime.gov.in advisories',
    url: 'https://cybercrime.gov.in',
    year: 2025,
  },
];

export const IMPORTANT_LINKS = [
  { label: 'National Cyber Crime Reporting Portal', url: 'https://cybercrime.gov.in', note: 'Report financial cyber-fraud in India. Time-sensitive.' },
  { label: 'Helpline 1930', url: 'https://cybercrime.gov.in/Webform/Helpline.aspx', note: 'National financial-fraud helpline in India.' },
  { label: 'Chakshu — Sanchar Saathi (DoT)', url: 'https://sancharsaathi.gov.in', note: 'Report fraud calls, SMS and WhatsApp messages; check IMEI and lost devices.' },
  { label: 'RBI — complaint and awareness', url: 'https://www.rbi.org.in', note: 'Banking ombudsman and unauthorised-transaction guidance.' },
  { label: 'SEBI — check registration', url: 'https://www.sebi.gov.in', note: 'Verify investment advisers and intermediaries.' },
  { label: 'CERT-In', url: 'https://www.cert-in.org.in', note: 'National cyber-security incident reporting in India.' },
];

import { config } from '../config.js';
import type { Language } from '../types.js';
import { analyzeContent } from './analysis/analyze.js';
import { LEVEL_LABEL, VERDICT } from './analysis/i18n.js';

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantReply {
  reply: string;
  mode: 'ai' | 'guided';
  sources: { label: string; url: string }[];
  disclaimer: string;
  analysis?: {
    riskScore: number;
    riskLevel: string;
    verdict: string;
    topSignals: string[];
    reportId: string;
  };
}

const LANG_NAME: Record<Language, string> = { en: 'English', hi: 'Hindi', te: 'Telugu' };

const SOURCES = {
  cybercrime: { label: 'National Cyber Crime Reporting Portal (India)', url: 'https://cybercrime.gov.in' },
  helpline: { label: 'Cyber crime financial-fraud helpline 1930 (India)', url: 'https://cybercrime.gov.in/Webform/Helpline.aspx' },
  rbi: { label: 'Reserve Bank of India — report unauthorised transactions', url: 'https://www.rbi.org.in' },
  sebi: { label: 'SEBI — check registered intermediaries', url: 'https://www.sebi.gov.in' },
  certin: { label: 'CERT-In — incident reporting', url: 'https://www.cert-in.org.in' },
};

const DISCLAIMER: Record<Language, string> = {
  en: 'ScamGuard gives general safety guidance, not legal or financial advice. For money lost, contact your bank and official authorities immediately.',
  hi: 'स्कैमगार्ड सामान्य सुरक्षा मार्गदर्शन देता है, कानूनी या वित्तीय सलाह नहीं। पैसे गए हों तो तुरंत अपने बैंक और आधिकारिक अधिकारियों से संपर्क करें।',
  te: 'ScamGuard సాధారణ భద్రతా మార్గదర్శనం ఇస్తుంది, చట్టపరమైన లేదా ఆర్థిక సలహా కాదు. డబ్బు పోయినట్లయితే వెంటనే మీ బ్యాంకు మరియు అధికారులను సంప్రదించండి.',
};

const SYSTEM = `You are ScamGuard Assistant, a calm digital-safety adviser for internet users, with particular knowledge of India.
Rules:
- Never ask for, repeat, or store OTPs, PINs, passwords, CVV numbers or full card/bank numbers. If a user shares one, tell them to change it and contact their bank.
- Never claim you opened, scanned or verified a link, website, email sender or phone number. You cannot browse. Recommend the URL Scanner or manual verification through official channels.
- Do not invent threat intelligence, statistics, company identities or government procedures.
- If money was lost or an account was compromised in India: tell them to contact their bank immediately to block the card/account, report at cybercrime.gov.in or call 1930, and keep transaction IDs and screenshots. Mention this is time-sensitive.
- Be concise: at most 180 words, short bullet steps. No markdown tables or code.
- Respond in {LANGUAGE}.
- You may discuss scam patterns, verification steps, privacy, and recovery steps. Do not provide instructions that help someone commit fraud.`;

interface Intent {
  id: 'lost_money' | 'shared_secret' | 'clicked_link' | 'verify' | 'never_share' | 'suspicious_content' | 'general';
}

function detectIntent(text: string): Intent {
  const lower = text.toLowerCase();
  if (
    /(lost|debited|deducted|transferred|fraud|scammed|money gone|paisa kat|paise kat|डब्बु|డబ్బు పోయ|నష్టం|पैसे कट|पैसा गया)/i.test(
      lower,
    ) ||
    /(unauthori[sz]ed|unauthorised)\s+(transaction|debit)/i.test(lower)
  ) {
    return { id: 'lost_money' };
  }
  if (/(otp|pin|password|cvv|card number).{0,40}(shared|gave|sent|told|entered)|(shared|gave|sent|entered).{0,40}(otp|pin|password|cvv)/i.test(lower)) {
    return { id: 'shared_secret' };
  }
  if (/(clicked|opened).{0,30}(link|url|message|email)/i.test(lower)) return { id: 'clicked_link' };
  if (/(verify|check).{0,30}(company|bank|website|link|number|offer|job)|official (website|number|app)/i.test(lower)) {
    return { id: 'verify' };
  }
  if (/(never share|what.*(share|information).*(safe|secret)|sensitive)/i.test(lower)) return { id: 'never_share' };
  return { id: 'general' };
}

function guidedReply(intent: Intent['id'], lang: Language): { text: string; sources: { label: string; url: string }[] } {
  if (intent === 'lost_money') {
    return {
      text: {
        en: [
          'Act now — the first hour matters most.',
          '1. Call your bank’s official number (printed on your card) and ask them to block the card/account and flag the transaction as unauthorised.',
          '2. In India, report the financial fraud at cybercrime.gov.in or call the national helpline 1930. Keep the transaction ID ready.',
          '3. Save screenshots, the sender’s number/ID and transaction references.',
          '4. Change your banking password and UPI PIN from a different, trusted device.',
          'Do not pay anyone who promises to "recover" your money — recovery scams target victims twice.',
        ].join('\n'),
        hi: [
          'तुरंत कार्रवाई करें — पहला घंटा सबसे महत्वपूर्ण है।',
          '1. अपने बैंक के आधिकारिक नंबर (कार्ड पर छपे) पर कॉल करें और कार्ड/खाता ब्लॉक करने तथा लेन-देन को अनधिकृत बताने को कहें।',
          '2. भारत में cybercrime.gov.in पर वित्तीय ठगी की शिकायत करें या राष्ट्रीय हेल्पलाइन 1930 पर कॉल करें। ट्रांजैक्शन आईडी तैयार रखें।',
          '3. स्क्रीनशॉट, प्रेषक का नंबर/आईडी और ट्रांजैक्शन संदर्भ सुरक्षित रखें।',
          '4. किसी दूसरे भरोसेमंद डिवाइस से बैंकिंग पासवर्ड और यूपीआई पिन बदलें।',
          'पैसे "वापस दिलाने" का वादा करने वाले किसी को भुगतान न करें — रिकवरी ठगी पीड़ितों को दोबारा निशाना बनाती है।',
        ].join('\n'),
        te: [
          'వెంటనే చర్య తీసుకోండి — మొదటి గంట చాలా ముఖ్యం.',
          '1. మీ కార్డుపై ఉన్న బ్యాంకు అధికారిక నంబర్కు కాల్ చేసి కార్డు/ఖాతా బ్లాక్ చేయమని, లావాదేవీ అనధికారికమని తెలియజేయండి.',
          '2. భారతదేశంలో cybercrime.gov.in లో ఆర్థిక మోసాన్ని రిపోర్ట్ చేయండి లేదా జాతీయ హెల్ప్లైన్ 1930కు కాల్ చేయండి. ట్రాన్జాక్షన్ ఐడీ సిద్ధంగా ఉంచుకోండి.',
          '3. స్క్రీన్షాట్లు, పంపినవారి నంబర్/ఐడీ, ట్రాన్జాక్షన్ రిఫరెన్స్లు భద్రపరచండి.',
          '4. వేరే నమ్మకమైన పరికరం నుండి బ్యాంకింగ్ పాస్వర్డ్ మరియు UPI PIN మార్చుకోండి.',
          '"డబ్బు తిరిగి ఇప్పిస్తాం" అనే వారికి చెల్లించవద్దు — రికవరీ మోసాలు బాధితులను మళ్లీ లక్ష్యంగా చేసుకుంటాయి.',
        ].join('\n'),
      }[lang],
      sources: [SOURCES.helpline, SOURCES.cybercrime, SOURCES.rbi],
    };
  }
  if (intent === 'shared_secret') {
    return {
      text: {
        en: [
          'Treat the secret as compromised and act immediately.',
          '1. Change the password/PIN from a trusted device and enable two-factor authentication.',
          '2. Call your bank’s official number to block the card and dispute any unknown transactions.',
          '3. If the OTP was for a login, sign out of all sessions and check for new devices.',
          '4. Report at cybercrime.gov.in or call 1930 in India, even if no money is missing yet.',
          'Never share an OTP again — a genuine bank, delivery agent or support agent will not ask for it.',
        ].join('\n'),
        hi: [
          'उस जानकारी को लीक मानें और तुरंत कदम उठाएँ।',
          '1. भरोसेमंद डिवाइस से पासवर्ड/पिन बदलें और दो-चरणीय प्रमाणीकरण चालू करें।',
          '2. बैंक के आधिकारिक नंबर पर कॉल करके कार्ड ब्लॉक कराएँ और अनजान लेन-देन पर आपत्ति दर्ज करें।',
          '3. अगर ओटीपी लॉगिन के लिए था, सभी सत्रों से साइन आउट करें और नए डिवाइस जाँचें।',
          '4. भारत में cybercrime.gov.in पर रिपोर्ट करें या 1930 पर कॉल करें, चाहे अभी पैसे न कटे हों।',
          'फिर कभी ओटीपी साझा न करें — असली बैंक, डिलीवरी एजेंट या सहायता कर्मी इसकी माँग नहीं करते।',
        ].join('\n'),
        te: [
          'ఆ సమాచారం లీక్ అయిందని భావించి వెంటనే చర్య తీసుకోండి.',
          '1. నమ్మకమైన పరికరం నుండి పాస్వర్డ్/PIN మార్చి రెండు-దశల ధృవీకరణ ఆన్ చేయండి.',
          '2. బ్యాంకు అధికారిక నంబర్కు కాల్ చేసి కార్డు బ్లాక్ చేయించి, తెలియని లావాదేవీలపై ఆక్షేపణ చేయండి.',
          '3. OTP లాగిన్ కోసం అయితే అన్ని సెషన్ల నుండి సైన్ అవుట్ చేసి కొత్త పరికరాలు తనిఖీ చేయండి.',
          '4. డబ్బు మినహాయించనప్పటికీ భారతదేశంలో cybercrime.gov.in లో రిపోర్ట్ చేయండి లేదా 1930కు కాల్ చేయండి.',
          'మళ్లీ OTP పంచుకోవద్దు — నిజమైన బ్యాంకు, డెలివరీ ఏజెంట్ లేదా సపోర్ట్ ఏజెంట్ దాన్ని అడగరు.',
        ].join('\n'),
      }[lang],
      sources: [SOURCES.cybercrime, SOURCES.helpline, SOURCES.rbi],
    };
  }
  if (intent === 'clicked_link') {
    return {
      text: {
        en: [
          'Do not panic, but do not ignore it either.',
          '1. Close the page. Do not download anything, approve permissions or install an app.',
          '2. If you entered a password or OTP, change the password now and contact your bank.',
          '3. Run a security scan on your phone/computer using built-in protection.',
          '4. Watch your bank statements and messages for unfamiliar activity for the next few days.',
          '5. Report the link in your messaging app and at cybercrime.gov.in if you shared details.',
          'Opening a link alone does not always compromise a device, but never continue on that page.',
        ].join('\n'),
        hi: [
          'घबराएँ नहीं, लेकिन नज़रअंदाज़ भी न करें।',
          '1. पेज बंद करें। कुछ डाउनलोड न करें, अनुमति स्वीकार न करें और कोई ऐप इंस्टॉल न करें।',
          '2. अगर पासवर्ड या ओटीपी डाला है, तो अभी पासवर्ड बदलें और बैंक से संपर्क करें।',
          '3. फोन/कंप्यूटर पर बिल्ट-इन सुरक्षा से स्कैन चलाएँ।',
          '4. अगले कुछ दिनों तक बैंक स्टेटमेंट और संदेशों में अनजान गतिविधि देखें।',
          '5. लिंक को मैसेजिंग ऐप में रिपोर्ट करें और जानकारी दी हो तो cybercrime.gov.in पर शिकायत करें।',
          'सिर्फ लिंक खोलने से डिवाइस हमेशा खराब नहीं होता, पर उस पेज पर आगे कुछ न करें।',
        ].join('\n'),
        te: [
          'భయపడకండి, కానీ నిర్లక్ష్యం కూడా చేయకండి.',
          '1. పేజీ మూసేయండి. ఏదీ డౌన్లోడ్ చేయవద్దు, అనుమతులు ఇవ్వవద్దు, యాప్ ఇన్స్టాల్ చేయవద్దు.',
          '2. పాస్వర్డ్ లేదా OTP నమోదు చేసిఉంటే ఇప్పుడే పాస్వర్డ్ మార్చి బ్యాంకును సంప్రదించండి.',
          '3. ఫోన్/కంప్యూటర్పై బిల్ట్-ఇన్ భద్రతతో స్కాన్ నడపండి.',
          '4. వచ్చే కొన్ని రోజులు బ్యాంకు స్టేట్మెంట్లు, సందేశాల్లో తెలియని కార్యకలాపాలు గమనించండి.',
          '5. లింక్ను మెసేజింగ్ యాప్లో రిపోర్ట్ చేయండి, వివరాలు ఇచ్చి ఉంటే cybercrime.gov.in లో ఫిర్యాదు చేయండి.',
          'లింక్ తెరవడం మాత్రమే ఎప్పుడూ పరికరాన్ని దెబ్బతీయదు, కానీ ఆ పేజీలో ముందుకు కొనసాగవద్దు.',
        ].join('\n'),
      }[lang],
      sources: [SOURCES.certin, SOURCES.cybercrime],
    };
  }
  if (intent === 'verify') {
    return {
      text: {
        en: [
          'Verify by a route you control, never one supplied by the message.',
          '• Open the organisation’s official app or type its domain manually in the address bar.',
          '• Search for the official customer-care number on the company’s own website; do not use numbers from SMS, WhatsApp or ads.',
          '• For investments, check SEBI registration. For banks, use the RBI list of regulated entities.',
          '• Ask for the caller’s employee ID and call back on the official number.',
          '• A website using HTTPS is only encrypted, not automatically genuine.',
          'If the claim cannot be verified through an independent official source, treat it as unsafe.',
        ].join('\n'),
        hi: [
          'उसी रास्ते से जाँचें जो आप नियंत्रित करते हैं, संदेश में दिए रास्ते से नहीं।',
          '• संस्था का आधिकारिक ऐप खोलें या उसका डोमेन खुद एड्रेस बार में टाइप करें।',
          '• आधिकारिक ग्राहक सेवा नंबर कंपनी की अपनी वेबसाइट पर खोजें; एसएमएस, व्हाट्सएप या विज्ञापन वाले नंबर न इस्तेमाल करें।',
          '• निवेश के लिए सेबी पंजीकरण जाँचें। बैंकों के लिए आरबीआई की विनियमित सूची देखें।',
          '• कॉल करने वाले से कर्मचारी आईडी माँगें और आधिकारिक नंबर पर वापस कॉल करें।',
          '• एचटीटीपीएस वाली वेबसाइट केवल एन्क्रिप्टेड होती है, अपने आप असली नहीं।',
          'अगर स्वतंत्र आधिकारिक स्रोत से पुष्टि न हो, तो इसे असुरक्षित मानें।',
        ].join('\n'),
        te: [
          'సందేశం ఇచ్చిన మార్గం కాదు, మీరు నియంత్రించే మార్గం ద్వారానే నిర్ధారించుకోండి.',
          '• సంస్థ అధికారిక యాప్ తెరవండి లేదా దాని డొమైన్ను మీరే అడ్రస్ బార్లో టైప్ చేయండి.',
          '• అధికారిక కస్టమర్ కేర్ నంబర్ను కంపెనీ స్వంత వెబ్సైట్లో వెతకండి; SMS, WhatsApp లేదా ప్రకటనల నంబర్లు వాడవద్దు.',
          '• పెట్టుబడులకు SEBI నమోదు తనిఖీ చేయండి. బ్యాంకులకు RBI నియంత్రిత జాబితా చూడండి.',
          '• కాల్ చేసినవారి ఉద్యోగి ఐడీ అడిగి అధికారిక నంబర్కు తిరిగి కాల్ చేయండి.',
          '• HTTPS ఉన్న వెబ్సైట్ కేవలం ఎన్క్రిప్టెడ్, అది నిజమైనదని కాదు.',
          'స్వతంత్ర అధికారిక మూలం ద్వారా నిర్ధారించలేకపోతే దాన్ని అసురక్షితంగా పరిగణించండి.',
        ].join('\n'),
      }[lang],
      sources: [SOURCES.sebi, SOURCES.rbi],
    };
  }
  if (intent === 'never_share') {
    return {
      text: {
        en: [
          'Information that must never be shared with an incoming caller or message:',
          '• OTPs, UPI PIN, ATM PIN, CVV, card expiry, net-banking passwords.',
          '• Full card numbers, bank account numbers, Aadhaar/PAN copies or passwords.',
          '• Remote-access app installation or screen sharing on your device.',
          '• Gift-card codes, crypto wallet seed phrases or private keys.',
          'A genuine bank, government office, employer or delivery company will not demand these through SMS, WhatsApp or an unsolicited call. If someone pressures you, hang up and call the official number yourself.',
        ].join('\n'),
        hi: [
          'आने वाली कॉल या संदेश के साथ कभी साझा न करने वाली जानकारी:',
          '• ओटीपी, यूपीआई पिन, एटीएम पिन, सीवीवी, कार्ड की समाप्ति तिथि, नेट-बैंकिंग पासवर्ड।',
          '• पूरा कार्ड नंबर, बैंक खाता संख्या, आधार/पैन की कॉपी या पासवर्ड।',
          '• अपने डिवाइस पर रिमोट-एक्सेस ऐप इंस्टॉल करना या स्क्रीन शेयर करना।',
          '• गिफ्ट-कार्ड कोड, क्रिप्टो वॉलेट सीड फ्रेज या प्राइवेट की।',
          'असली बैंक, सरकारी दफ्तर, नियोक्ता या डिलीवरी कंपनी एसएमएस, व्हाट्सएप या अचानक कॉल पर ये नहीं माँगती। दबाव बने तो कॉल काटें और खुद आधिकारिक नंबर पर कॉल करें।',
        ].join('\n'),
        te: [
          'వచ్చిన కాల్ లేదా సందేశంతో ఎప్పుడూ పంచుకోకూడని సమాచారం:',
          '• OTP, UPI PIN, ATM PIN, CVV, కార్డు గడువు తేదీ, నెట్-బ్యాంకింగ్ పాస్వర్డ్.',
          '• పూర్తి కార్డు నంబర్, బ్యాంకు ఖాతా నంబర్, ఆధార్/పాన్ కాపీలు లేదా పాస్వర్డ్లు.',
          '• మీ పరికరంలో రిమోట్ యాక్సెస్ యాప్ ఇన్స్టాల్ చేయడం లేదా స్క్రీన్ షేర్ చేయడం.',
          '• గిఫ్ట్-కార్డు కోడ్లు, క్రిప్టో వాలెట్ సీడ్ ఫ్రేజ్ లేదా ప్రైవేట్ కీలు.',
          'నిజమైన బ్యాంకు, ప్రభుత్వ కార్యాలయం, యజమాని లేదా డెలివరీ కంపెనీ SMS, WhatsApp లేదా అకస్మాత్తు కాల్ ద్వారా వీటిని అడగవు. ఒత్తిడి తెచ్చినట్లయితే కాల్ కట్ చేసి మీరే అధికారిక నంబర్కు కాల్ చేయండి.',
        ].join('\n'),
      }[lang],
      sources: [SOURCES.rbi, SOURCES.cybercrime],
    };
  }
  return {
    text: {
      en: [
        'I can help you reason about a message, offer, email or link.',
        '• Paste the suspicious text here and I will point out the manipulative parts.',
        '• For a link, use the URL Scanner — it checks structure, domain look-alikes and threat-intelligence records without opening the page.',
        '• Never share OTPs, PINs, passwords or card details. Verify through an official app or number you find yourself.',
        'If money was already lost, call your bank now and report at cybercrime.gov.in or 1930 (India).',
      ].join('\n'),
      hi: [
        'मैं संदेश, ऑफर, ईमेल या लिंक के बारे में सोचने में मदद कर सकता हूँ।',
        '• संदिग्ध टेक्स्ट यहाँ चिपकाएँ, मैं हेरफेर वाले हिस्से बताऊँगा।',
        '• लिंक के लिए यूआरएल स्कैनर इस्तेमाल करें — यह पेज खोले बिना संरचना, नकली डोमेन और थ्रेट-इंटेलिजेंस जाँचता है।',
        '• ओटीपी, पिन, पासवर्ड या कार्ड विवरण कभी साझा न करें। अपने आप खोजे आधिकारिक ऐप या नंबर से जाँचें।',
        'अगर पैसे जा चुके हैं, अभी बैंक को कॉल करें और भारत में cybercrime.gov.in या 1930 पर रिपोर्ट करें।',
      ].join('\n'),
      te: [
        'సందేశం, ఆఫర్, ఇమెయిల్ లేదా లింక్ గురించి ఆలోచించడంలో నేను సహాయం చేయగలను.',
        '• అనుమానాస్పద టెక్స్ట్ను ఇక్కడ పేస్ట్ చేయండి, మానిప్యులేషన్ భాగాలను చూపిస్తాను.',
        '• లింక్ కోసం URL స్కానర్ వాడండి — పేజీ తెరవకుండా నిర్మాణం, నకిలీ డొమైన్లు, థ్రెట్-ఇంటెలిజెన్స్ తనిఖీ చేస్తుంది.',
        '• OTP, PIN, పాస్వర్డ్ లేదా కార్డు వివరాలు ఎప్పుడూ పంచుకోవద్దు. మీరే కనుగొన్న అధికారిక యాప్ లేదా నంబర్ ద్వారా నిర్ధారించుకోండి.',
        'డబ్బు పోయి ఉంటే ఇప్పుడే బ్యాంకుకు కాల్ చేయండి, భారతదేశంలో cybercrime.gov.in లేదా 1930లో రిపోర్ట్ చేయండి.',
      ].join('\n'),
    }[lang],
    sources: [SOURCES.cybercrime],
  };
}

export async function assistantRespond(input: {
  messages: AssistantMessage[];
  locale: Language;
}): Promise<AssistantReply> {
  const lang = input.locale;
  const lastUser = [...input.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const intent = detectIntent(lastUser);

  let analysis: AssistantReply['analysis'];
  const looksLikeContent =
    lastUser.length >= 80 ||
    /https?:\/\//i.test(lastUser) ||
    /\b(otp|upi|kyc|lottery|winner|prize|₹|rs\.)\b/i.test(lastUser);
  if (looksLikeContent && intent.id !== 'lost_money' && intent.id !== 'shared_secret') {
    try {
      const report = await analyzeContent({
        kind: 'message',
        text: lastUser,
        language: lang,
        enableAi: false,
      });
      analysis = {
        riskScore: report.riskScore,
        riskLevel: report.riskLevel,
        verdict: report.verdict,
        topSignals: report.evidence.slice(0, 3).map((e) => e.label),
        reportId: report.id,
      };
    } catch {
      analysis = undefined;
    }
  }

  if (!config.gemini.apiKey) {
    const guided = guidedReply(intent.id, lang);
    const analysisLine = analysis
      ? {
          en: `\n\nQuick rule-based check: ${analysis.riskScore}/100 — ${VERDICT[analysis.riskLevel as 'low' | 'medium' | 'high' | 'critical'][lang]}. Strongest signals: ${analysis.topSignals.join('; ') || 'none'}. This used the on-device rule engine, not a live AI model.`,
          hi: `\n\nत्वरित नियम-आधारित जाँच: ${analysis.riskScore}/100 — ${VERDICT[analysis.riskLevel as 'low' | 'medium' | 'high' | 'critical'][lang]}। सबसे मजबूत संकेत: ${analysis.topSignals.join('; ') || 'कोई नहीं'}। यह नियम-आधारित इंजन से हुआ, लाइव एआई मॉडल से नहीं।`,
          te: `\n\nత్వరిత నియమ-ఆధారిత తనిఖీ: ${analysis.riskScore}/100 — ${VERDICT[analysis.riskLevel as 'low' | 'medium' | 'high' | 'critical'][lang]}. బలమైన సంకేతాలు: ${analysis.topSignals.join('; ') || 'ఏవీ లేవు'}. ఇది నియమ-ఆధారిత ఇంజిన్, ప్రత్యక్ష AI మోడల్ కాదు.`,
        }[lang]
      : '';
    return {
      reply: `${guided.text}${analysisLine}`,
      mode: 'guided',
      sources: guided.sources,
      disclaimer: DISCLAIMER[lang],
      analysis,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(config.gemini.timeoutMs, 20000));
    const history = input.messages.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.slice(0, 2000) }],
    }));
    const extra = analysis
      ? `\nScanner context (deterministic, not AI): risk ${analysis.riskScore}/100, level ${analysis.riskLevel}, signals: ${analysis.topSignals.join('; ') || 'none'}. Reference it if relevant, and say it came from ScamGuard's rule engine.`
      : '';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': config.gemini.apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${SYSTEM.replace('{LANGUAGE}', LANG_NAME[lang])}${extra}` }],
          },
          contents: history,
          generationConfig: { temperature: 0.4, maxOutputTokens: 700, topP: 0.9 },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
          ],
        }),
      },
    );
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      promptFeedback?: { blockReason?: string };
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
    if (!text) throw new Error('empty AI response');
    const guided = guidedReply(intent.id, lang);
    return {
      reply: text.slice(0, 4000),
      mode: 'ai',
      sources: intent.id === 'general' ? [] : guided.sources,
      disclaimer: DISCLAIMER[lang],
      analysis,
    };
  } catch {
    // Never fabricate an AI answer: fall back to the documented guided response.
    const guided = guidedReply(intent.id, lang);
    return {
      reply: `${guided.text}\n\n${
        {
          en: '(The AI service is currently unavailable, so this is ScamGuard’s built-in guidance.)',
          hi: '(एआई सेवा अभी उपलब्ध नहीं है, इसलिए यह स्कैमगार्ड का अंतर्निहित मार्गदर्शन है।)',
          te: '(AI సేవ ప్రస్తుతం అందుబాటులో లేదు, కాబట్టి ఇది ScamGuard అంతర్నిర్మిత మార్గదర్శనం.)',
        }[lang]
      }`,
      mode: 'guided',
      sources: guided.sources,
      disclaimer: DISCLAIMER[lang],
      analysis,
    };
  }
}

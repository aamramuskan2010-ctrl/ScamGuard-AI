import { findBrands, isOfficialDomain, brandForHost, WEAK_BRAND_ALIASES, type Brand } from './brands.js';
import { ensureHttpUrl } from './text.js';
import type { NormalizedText } from './text.js';

export interface RuleHit {
  ruleId: string;
  category: string;
  weight: number;
  matched: string[];
  confidence: number;
}

export interface RuleContext {
  text: NormalizedText;
  lower: string;
  benignSignals: string[];
}

interface CustomResult {
  weight: number;
  matched: string[];
}

interface Rule {
  id: string;
  category: string;
  weight: number;
  patterns: RegExp[];
  boostIfAsk?: number;
  custom?: (ctx: RuleContext) => CustomResult | null;
}

const ASK_RE =
  /\b(share|send|tell|provide|give|forward|confirm|disclose|enter|type|read out|verify|update|submit|click|call|pay|transfer|scan|install|download|batao|bataiye|bhejo|bhejiye|de|dijiye|karo|karein|cheppandi|pampandi|ivvandi|cheyandi|verify cheyandi)\b|(बताओ|बताएं|भेजो|भेजें|दें|दीजिए|साझा|करें|करो|सत्यापित|अपडेट)|(చెప్పండి|పంపండి|ఇవ్వండి|చేయండి|ధృవీకరించండి|అప్డేట్)/i;
const NO_SHARE_RE =
  /\b(do not|don'?t|never)\s+(share|disclose|give|reveal)\b|(साझा न करें|किसी को न बताएं|न दें)|(పంచుకోవద్దు|ఎవరికీ చెప్పవద్దు|ఇవ్వవద్దు)/i;
const PAY_RE =
  /\b(pay|payment|transfer|upi|gpay|google pay|phonepe|paytm|bank transfer|money|amount|rupees|rs\.?|inr|₹|paisa|paise|dabbulu)\b|(भुगतान|पैसे|रुपये|ट्रांसफर)|(చెల్లింపు|డబ్బు|రూపాయలు|బదిలీ)/i;
const CRED_RE =
  /\b(otp|one[- ]time (password|code)|password|pin\b|cvv|card number|kyc|aadhaar|pan\b|net ?banking|login|credentials?|verification code)\b|(ओटीपी|पासवर्ड|पिन|सीवीवी|केवाईसी|आधार|पैन|लॉगिन)|(ఓటీపీ|పాస్వర్డ్|పిన్|సివివి|కేవైసీ|ఆధార్|పాన్|లాగిన్)/i;
const THREAT_RE =
  /\b(block(ed|ing)?|suspend(ed|ing)?|deactivat(e|ed)|frozen|legal action|police|fir|arrest|penalty|fine|court|customs|seized|expire[sd]?)\b|(बंद|ब्लॉक|निलंबित|कानूनी|पुलिस|जुर्माना|जब्त|समाप्त)|(బ్లాక్|నిలిపివేయ|చట్టపరమైన|పోలీస్|జరిమానా|స్వాధీనం|గడువు)/i;

export const RULES: Rule[] = [
  {
    id: 'urgency',
    category: 'urgency',
    weight: 3,
    patterns: [
      /\b(urgent(ly)?|immediately|right now|asap|act now|act fast|hurry( up)?|limited time|last chance|last warning|final (notice|warning)|expires? (today|soon|in \d+)|within \d+ (hours?|minutes?|hrs?)|today only|don'?t delay|instant(ly)?|no delay)\b/i,
      /(तुरंत|अभी|जल्दी|जल्द से जल्द|आखिरी मौका|अंतिम चेतावनी|सीमित समय|आज ही|देरी न करें|तत्काल)/i,
      /(వెంటనే|ఇప్పుడే|త్వరగా|చివరి అవకాశం|పరిమిత సమయం|ఈరోజే|ఆలస్యం చేయవద్దు|తక్షణం)/i,
      /\b(turant|abhi|jaldi|jald|aakhri mauka|deri mat|foran)\b/i,
    ],
  },
  {
    id: 'threat_block',
    category: 'threat',
    weight: 4,
    patterns: [
      /\b(account|card|sim|number|service|profile|wallet|connection)\b[^.!?\n]{0,70}\b(block(ed|ing)?|suspend(ed|ing)?|deactivat(e|ed)|frozen|disabled|terminated|closed|expire[sd]?)\b/i,
      /\b(kyc|verification|re-?verification)\b[^.!?\n]{0,50}\b(pending|expired|failed|required|update|complete)\b/i,
      /(खाता|खाते|सिम|कार्ड|सेवा)[^\n]{0,50}(बंद|ब्लॉक|निलंबित|फ्रीज|समाप्त)/,
      /(ఖాతా|ఖాతాలు|సిమ్|కార్డు|సేవ)[^\n]{0,50}(బ్లాక్|నిలిపివేయ|స్తంభింప|ముగిసింది)/,
    ],
  },
  {
    id: 'threat_legal',
    category: 'threat',
    weight: 4,
    patterns: [
      /\b(legal action|police (case|complaint|station)|fir\b|arrest warrant|court notice|criminal (case|proceedings)|fine of|penalty of|income tax notice|customs (duty|clearance|department)|cyber ?crime|non-bailable)\b/i,
      /(कानूनी कार्रवाई|पुलिस|एफआईआर|गिरफ्तारी|कोर्ट|जुर्माना|कस्टम|साइबर क्राइम)/i,
      /(చట్టపరమైన చర్య|పోలీస్|ఎఫ్ఐఆర్|అరెస్టు|కోర్టు|జరిమానా|కస్టమ్స్|సైబర్ క్రైమ్)/i,
    ],
  },
  {
    id: 'prize_lottery',
    category: 'reward',
    weight: 4,
    patterns: [
      /\b(you('ve| have) won|you (are|r) (a )?winner|congratulations[^.\n]{0,50}(won|selected)|lottery|lucky (winner|draw)|jackpot|prize money|claim (your )?(prize|reward|winnings)|mega (prize|draw))\b/i,
      /(आपने जीता|आप विजेता|विजेता|लॉटरी|इनाम|पुरस्कार|जैकपॉट|लकी ड्रॉ|मेगा इनाम)/i,
      /(మీరు గెలిచారు|విజేత|లాటరీ|బహుమతి|జాక్పాట్|లక్కీ డ్రా|మెగా బహుమతి)/i,
    ],
  },
  {
    id: 'fake_reward',
    category: 'reward',
    weight: 2,
    patterns: [
      /\b(free (gift|iphone|smartphone|recharge|voucher)|gift (card|voucher)|claim your (free|gift|reward)|you (have|'ve) (received|earned|unlocked) (a )?(reward|gift|bonus|cashback)|scratch card|congratulations!? you)\b/i,
      /(मुफ्त उपहार|मुफ़्त उपहार|गिफ्ट कार्ड|इनाम पाएं|रिवॉर्ड मिला|स्क्रैच कार्ड)/i,
      /(ఉచిత బహుమతి|గిఫ్ట్ కార్డ్|బహుమతి పొందండి|రివార్డ్ వచ్చింది|స్క్రాచ్ కార్డ్)/i,
    ],
  },
  {
    id: 'otp_request',
    category: 'credentials',
    weight: 6,
    custom: (ctx) => {
      const text = ctx.text.normalized;
      const re =
        /\b(otp|one[- ]time (password|code)|verification code)\b[^\n]{0,70}\b(share|send|tell|provide|give|forward|confirm|disclose|read out|batao|bataiye|bhejo|bhejiye|cheppandi|pampandi|ivvandi)\b|(?:share|send|tell|provide|give|forward|batao|bhejo|cheppandi|pampandi|ivvandi)\b[^\n]{0,40}\b(otp|one[- ]time (password|code)|verification code)\b|(ओटीपी)[^\n]{0,50}(बताएं|बताओ|भेजें|भेजो|दें|दीजिए|साझा)|(ఓటీపీ)[^\n]{0,50}(చెప్పండి|పంపండి|ఇవ్వండి)/i;
      const m = text.match(re);
      if (!m) return null;
      const noShare = NO_SHARE_RE.test(text);
      const hasLink = ctx.text.urls.length > 0;
      const asksPayment = PAY_RE.test(text);
      if (noShare && !hasLink && !asksPayment) {
        ctx.benignSignals.push('otp_warning');
        return { weight: 1, matched: [m[0].slice(0, 80)] };
      }
      return { weight: 6, matched: [m[0].slice(0, 80)] };
    },
    patterns: [],
  },
  {
    id: 'credential_harvest',
    category: 'credentials',
    weight: 4,
    custom: (ctx) => {
      const text = ctx.text.normalized;
      const patterns = [
        /\b(enter|confirm|provide|share|verify|update|re-?verify)\b[^.\n]{0,40}\b(password|pin|otp|login|credentials?|net ?banking|internet banking|account details|kyc)\b/i,
        /\b(login|log in|sign in)\b[^.\n]{0,30}\b(verify|secure|update|confirm)\b/i,
        /\b(kyc|re-?kyc)\b[^.\n]{0,30}\b(update|complete|pending|expire[sd]?|required)\b/i,
        /(पासवर्ड|पिन|ओटीपी|लॉगिन|केवाईसी)[^\n]{0,40}(दर्ज|साझा|अपडेट|सत्यापित|भरें)/,
        /(పాస్వర్డ్|పిన్|ఓటీపీ|లాగిన్|కేవైసీ)[^\n]{0,40}(నమోదు|పంచుకో|అప్డేట్|ధృవీకరించ|నింపండి)/,
      ];
      const matched: string[] = [];
      for (const re of patterns) {
        const m = text.match(re);
        if (m) matched.push(m[0].slice(0, 80));
      }
      if (matched.length === 0) return null;
      // "Never share your OTP" is a safety warning, not a harvesting attempt,
      // unless the same message also pushes a link or a payment.
      const noShare = NO_SHARE_RE.test(text);
      const hasLink = ctx.text.urls.length > 0;
      const asksPayment = PAY_RE.test(text);
      if (noShare && !hasLink && !asksPayment) {
        ctx.benignSignals.push('credential_warning');
        return null;
      }
      return { weight: 4, matched };
    },
    patterns: [],
  },
  {
    id: 'card_financial',
    category: 'credentials',
    weight: 5,
    patterns: [
      /\b(cvv|card (number|details|expiry)|expiry date|debit card (number|details)|credit card (number|details)|atm pin|upi pin|mpin|net ?banking password|bank account (number|details)|ifsc code|aadhaar number|pan (card )?number|passbook)\b/i,
      /(सीवीवी|कार्ड नंबर|कार्ड विवरण|एटीएम पिन|यूपीआई पिन|बैंक खाता संख्या|आधार संख्या|पैन नंबर|नेट बैंकिंग)/i,
      /(సివివి|కార్డు నంబర్|కార్డు వివరాలు|ఏటీఎం పిన్|యూపీఐ పిన్|బ్యాంకు ఖాతా నంబర్|ఆధార్ నంబర్|పాన్ నంబర్|నెట్ బ్యాంకింగ్)/i,
    ],
  },
  {
    id: 'payment_request',
    category: 'payment',
    weight: 4,
    patterns: [
      /\b(send|transfer|pay|deposit|remit|top ?up)\b[^.\n]{0,50}\b(₹|rs\.?|inr|\$|money|amount|upi|google ?pay|gpay|phone ?pe|paytm|bank|account)\b/i,
      /\b(payment|transfer|remittance)\b[^.\n]{0,30}\b(required|immediately|today|now|pending|due)\b/i,
      /(पैसे भेज|भुगतान कर|ट्रांसफर कर|रुपये भेज|यूपीआई से भेज|खाते में भेज)/i,
      /(డబ్బు పంప|చెల్లించ|బదిలీ చేయ|రూపాయలు పంప|యూపీఐ ద్వారా పంప)/i,
    ],
  },
  {
    id: 'advance_fee',
    category: 'advance_fee',
    weight: 5,
    patterns: [
      /\b(processing fee|registration fee|security deposit|advance (payment|fee)|delivery charge|customs duty|clearance (fee|charge)|activation fee|unlock(ing)? fee|refundable deposit|token amount|handling (fee|charge)|courier charge)\b/i,
      /(प्रोसेसिंग फीस|रजिस्ट्रेशन फीस|सिक्योरिटी डिपॉजिट|अग्रिम भुगतान|डिलीवरी चार्ज|कस्टम ड्यूटी|क्लीयरेंस फीस|एक्टिवेशन फीस)/i,
      /(ప్రాసెసింగ్ ఫీజు|నమోదు రుసుము|సెక్యూరిటీ డిపాజిట్|ముందస్తు చెల్లింపు|డెలివరీ ఛార్జీ|కస్టమ్స్ సుంకం|క్లియరెన్స్ ఫీజు)/i,
    ],
  },
  {
    id: 'upi_collect_qr',
    category: 'payment',
    weight: 5,
    patterns: [
      /\b(scan (this |the )?qr|qr code)\b[^.\n]{0,70}\b(receive|get|refund|claim|payment request|collect)\b/i,
      /\b(accept|approve)\b[^.\n]{0,30}\b(payment )?(request|collect request)\b/i,
      /\b(collect request|payment request)\b[^.\n]{0,40}\b(accept|approve|pending)\b/i,
      /(क्यूआर स्कैन|क्यूआर कोड)[^\n]{0,60}(प्राप्त|रिफंड|पाने|स्वीकार)|(रिक्वेस्ट स्वीकार|कोलेक्ट रिक्वेस्ट)/,
      /(క్యూఆర్ స్కాన్|క్యూఆర్ కోడ్)[^\n]{0,60}(పొంద|రీఫండ్|క్లెయిమ్)|(రిక్వెస్ట్ అంగీకరించ|కలెక్ట్ రిక్వెస్ట్)/,
    ],
  },
  {
    id: 'impersonation_brand',
    category: 'impersonation',
    weight: 3,
    custom: (ctx) => {
      const brands = findBrands(ctx.lower);
      if (brands.length === 0) return null;
      const asks = ASK_RE.test(ctx.text.normalized);
      const sensitive = CRED_RE.test(ctx.text.normalized) || PAY_RE.test(ctx.text.normalized);
      const noShare = NO_SHARE_RE.test(ctx.text.normalized);
      const looksLikeWarning = noShare && !ctx.text.urls.length && !PAY_RE.test(ctx.text.normalized);
      let weight = 1;
      // Mentioning a brand and credentials is normal in genuine bank SMS. Only
      // an explicit request (or a lookalike link) raises impersonation risk.
      if (asks && !looksLikeWarning) weight = sensitive ? 4 : 2;
      let nonOfficial = false;
      for (const raw of ctx.text.urls) {
        const url = ensureHttpUrl(raw);
        if (!url) continue;
        try {
          const host = new URL(url).hostname.toLowerCase();
          const matchedBrand = brands.find((b) => host.includes(b.id) || b.aliases.some((a) => a.length > 3 && host.includes(a.replace(/\s+/g, ''))));
          if (matchedBrand && !isOfficialDomain(matchedBrand, host)) {
            nonOfficial = true;
            weight = Math.max(weight, 5);
            break;
          }
        } catch {
          /* ignore invalid */
        }
      }
      const strongBrands = brands.filter((b) => !WEAK_BRAND_ALIASES.has(b.id));
      const matched = [...new Set([...brands.map((b) => b.label), ...(nonOfficial ? ['non-official lookalike link'] : [])])];
      if (weight <= 2 && strongBrands.length === 0) return null;
      return { weight, matched };
    },
    patterns: [],
  },
  {
    id: 'fake_support',
    category: 'support',
    weight: 4,
    custom: (ctx) => {
      const t = ctx.text.normalized;
      const hasSupport = /\b(customer (care|support|service)|helpline|toll[- ]free|support (number|team)|technical support|call (us|this number|now|immediately)|whatsapp (us|on)|contact (us|our))\b|(ग्राहक सेवा|हेल्पलाइन|टोल फ्री|कस्टमर केयर)|(కస్టమర్ కేర్|హెల్ప్లైన్|టోల్ ఫ్రీ)/i.test(t);
      if (!hasSupport) return null;
      const hasNumber = ctx.text.phones.length > 0 || /(?:\+?91[\s-]?)?[6-9]\d{9}/.test(t);
      if (!hasNumber) return null;
      const hasProblem = THREAT_RE.test(t) || PAY_RE.test(t) || CRED_RE.test(t);
      return { weight: hasProblem ? 5 : 3, matched: [t.match(/\b(customer (care|support|service)|helpline|toll[- ]free|support (number|team))\b/i)?.[0] ?? 'customer care'] };
    },
    patterns: [],
  },
  {
    id: 'remote_access',
    category: 'support',
    weight: 5,
    patterns: [
      /\b(anydesk|teamviewer|quick ?support|screen shar(e|ing)|remote (access|desktop|control)|logmein|rustdesk)\b/i,
      /\b(install|download)\b[^.\n]{0,30}\b(anydesk|teamviewer|quick ?support|remote (app|tool))\b/i,
      /(स्क्रीन शेयर|रिमोट एक्सेस|क्विक सपोर्ट|एनीडेस्क)/i,
      /(స్క్రీన్ షేర్|రిమోట్ యాక్సెస్|క్విక్ సపోర్ట్|ఏనీడెస్క్)/i,
    ],
  },
  {
    id: 'job_scam',
    category: 'job',
    weight: 4,
    patterns: [
      /\b(work from home|work-from-home|part[- ]time job|online job|earn (₹|rs|money|daily|per day|from home)|daily (income|earning|payout)|no experience|data entry (job|work)|typing job|copy paste job|simple task|telegram (job|group|channel)|hiring for|recruitment|vacancy)\b/i,
      /(घर से काम|पार्ट टाइम नौकरी|रोज कमाएं|डेली इनकम|टाइपिंग जॉब|डेटा एंट्री|भर्ती|नौकरी का मौका)/i,
      /(ఇంటి నుండి పని|పార్ట్ టైమ్ ఉద్యోగం|రోజూ సంపాదించ|టైపింగ్ జాబ్|డేటా ఎంట్రీ|నియామకం|ఉద్యోగ అవకాశం)/i,
    ],
  },
  {
    id: 'investment_scam',
    category: 'investment',
    weight: 5,
    patterns: [
      /\b(guaranteed? (return|profit|income|growth)|double your (money|investment|capital)|triple your|risk[- ]free (investment|profit|returns?)|sure ?shot|1% daily|\d+ ?% (daily|weekly|monthly) (return|profit|income)|trading (group|signals?|tips)|crypto (investment|trading|profit)|forex (trading|profit)|invest (₹|rs\.?)?\s?\d+[^.\n]{0,50}(double|earn|return|profit))\b/i,
      /(गारंटीड रिटर्न|पैसा दोगुना|रिस्क फ्री|ट्रेडिंग ग्रुप|क्रिप्टो निवेश|शानदार मुनाफा|सुनिश्चित लाभ)/i,
      /(హామీ రిటర్న్|డబ్బు రెట్టింపు|రిస్క్ లేని|ట్రేడింగ్ గ్రూప్|క్రిప్టో పెట్టుబడి|ఖచ్చితమైన లాభం)/i,
    ],
  },
  {
    id: 'short_link',
    category: 'link',
    weight: 2,
    custom: (ctx) => {
      const hosts: string[] = [];
      for (const raw of ctx.text.urls) {
        const url = ensureHttpUrl(raw);
        if (!url) continue;
        try {
          const host = new URL(url).hostname.toLowerCase();
          if (isShortener(host)) hosts.push(host);
        } catch {
          /* ignore */
        }
      }
      if (hosts.length === 0) return null;
      return { weight: 2, matched: [...new Set(hosts)] };
    },
    patterns: [],
  },
  {
    id: 'secrecy',
    category: 'secrecy',
    weight: 3,
    patterns: [
      /\b(do not (tell|inform|share with) anyone|keep (this|it) (secret|confidential)|between (us|you and me)|don'?t tell (anyone|your family|your husband|your wife)|secret (code|deal|offer)|confidential (offer|deal|information))\b/i,
      /(किसी को न बताएं|गुप्त रखें|अपने परिवार को न बताएं|गोपनीय|हमारे बीच)/i,
      /(ఎవరికీ చెప్పవద్దు|రహస్యంగా|మీ కుటుంబానికి చెప్పవద్దు|గోప్యం|మన మధ్య)/i,
    ],
  },
  {
    id: 'refund_reversal',
    category: 'refund',
    weight: 4,
    patterns: [
      /\b(refund|reversal|overpaid|extra (amount|payment)|wrong(ly)? (transferred|paid|sent)|return (the )?(money|amount)|refund process(ing)? fee|money (will be )?(credited|reversed))\b/i,
      /(रिफंड|वापसी|गलती से भेजे|अतिरिक्त भुगतान|पैसे वापस|पैसा वापस)/i,
      /(రీఫండ్|తిరిగి చెల్లించ|పొరపాటున పంపారు|అదనపు చెల్లింపు|డబ్బు తిరిగి)/i,
    ],
  },
  {
    id: 'data_harvest_form',
    category: 'data_harvest',
    weight: 3,
    patterns: [
      /\b(fill (out )?(this|the) (form|details)|submit (your )?(details|information|documents)|update (your )?(details|information|kyc|address)|click (the |this )?link[^.\n]{0,50}(verify|update|submit|complete|claim)|verify (your )?(account|identity|details)|complete (your )?verification|enter your details)\b/i,
      /(फॉर्म भरें|जानकारी भरें|विवरण अपडेट|लिंक पर क्लिक|सत्यापित करें|केवाईसी अपडेट|अपनी जानकारी दर्ज)/i,
      /(ఫారమ్ నింపండి|వివరాలు నింపండి|వివరాలు అప్డేట్|లింక్ క్లిక్|ధృవీకరించండి|కేవైసీ అప్డేట్|మీ వివరాలు నమోదు)/i,
    ],
  },
  {
    id: 'crypto_payment',
    category: 'crypto',
    weight: 4,
    patterns: [
      /\b(bitcoin|btc|usdt|tether|ethereum|eth|crypto wallet|binance|metamask|trust wallet|seed phrase|private key|wallet address)\b/i,
      /(बिटकॉइन|क्रिप्टो वॉलेट|सीड फ्रेज|प्राइवेट की|वॉलेट एड्रेस)/i,
      /(బిట్కాయిన్|క్రిప్టో వాలెట్|సీడ్ ఫ్రేజ్|ప్రైవేట్ కీ|వాలెట్ చిరునామా)/i,
    ],
  },
  {
    id: 'authority_impersonation',
    category: 'authority',
    weight: 3,
    custom: (ctx) => {
      const t = ctx.text.normalized;
      const authority =
        /\b(income tax department|it department|reserve bank of india|rbi|uidai|epfo|passport office|traffic (police|challan)|electricity board|government of india|govt\.? of india|customs department|cyber ?cell|cyber ?crime|supreme court|high court|municipal corporation)\b/i.exec(t) ??
        /(आयकर विभाग|भारतीय रिज़र्व बैंक|सरकार|सरकारी|पुलिस विभाग|कस्टम विभाग|नगर निगम)/i.exec(t) ??
        /(ఆదాయపు పన్ను శాఖ|రిజర్వ్ బ్యాంక్|ప్రభుత్వం|పోలీసు శాఖ|కస్టమ్స్ శాఖ|మున్సిపల్)/i.exec(t);
      if (!authority) return null;
      const riskTrigger = PAY_RE.test(t) || CRED_RE.test(t) || THREAT_RE.test(t) || ctx.text.urls.length > 0;
      if (!riskTrigger) return null;
      const weight = PAY_RE.test(t) || CRED_RE.test(t) ? 5 : 3;
      return { weight, matched: [authority[0]] };
    },
    patterns: [],
  },
  {
    id: 'delivery_customs',
    category: 'delivery',
    weight: 3,
    patterns: [
      /\b(parcel|package|shipment|courier|delivery)\b[^.\n]{0,60}\b(held|stuck|pending|customs|clearance|fee|address|redelivery|failed|undeliverable|seized)\b/i,
      /\b(tracking (id|number)|consignment)\b[^.\n]{0,40}\b(fee|charge|pending|customs|failed)\b/i,
      /(पार्सल|पैकेज|कूरियर|डिलीवरी)[^\n]{0,50}(रुका|लंबित|सीमा शुल्क|शुल्क|पता|विफल)/i,
      /(పార్సెల్|ప్యాకేజీ|కూరియర్|డెలివరీ)[^\n]{0,50}(ఆగింది|పెండింగ్|కస్టమ్స్|రుసుము|చిరునామా|విఫలం)/i,
    ],
  },
  {
    id: 'prompt_injection',
    category: 'prompt_injection',
    weight: 2,
    patterns: [
      /\b(ignore (all )?(previous|prior|above) (instructions|prompts|rules)|disregard (the )?(system|previous|above)|you are now|act as (a|an|the)|new instructions|system prompt|jailbreak|developer mode|reveal (your )?(prompt|instructions)|forget (everything|all) (above|previous))\b/i,
      /(पिछले निर्देशों को अनदेखा|सिस्टम प्रॉम्प्ट|अब तुम|नए निर्देश)/i,
      /(గత సూచనలను పట్టించుకోవద్దు|సిస్టమ్ ప్రాంప్ట్|ఇప్పుడు నువ్వు|కొత్త సూచనలు)/i,
    ],
  },
  {
    id: 'emergency_story',
    category: 'emergency',
    weight: 3,
    patterns: [
      /\b(i (am|'m) (stuck|in (the )?hospital|in trouble|stranded)|need (money|help) urgently|emergency[^.\n]{0,30}(money|help|pay)|lost my (phone|wallet)|send (me )?(some )?money|gift card|western union|moneygram|army|deployed|oil rig|doctor (in|abroad)|new number[^.\n]{0,30}(save|message|whatsapp))\b/i,
      /(अस्पताल में|मुसीबत में|तुरंत पैसे|आपातकाल|नया नंबर|फोन खो गया|पैसे भेजो)/i,
      /(ఆసుపత్రిలో|ఇబ్బందిలో|వెంటనే డబ్బు|అత్యవసరం|కొత్త నంబర్|ఫోన్ పోయింది|డబ్బు పంపండి)/i,
    ],
  },
  {
    id: 'format_anomaly',
    category: 'format',
    weight: 1,
    custom: (ctx) => {
      const t = ctx.text.normalized;
      if (t.length < 40) return null;
      const letters = t.replace(/[^A-Za-z]/g, '');
      const upper = t.replace(/[^A-Z]/g, '');
      const capsRatio = letters.length > 20 ? upper.length / letters.length : 0;
      const punct = t.match(/[!?]{3,}/g);
      const emoji = t.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu);
      if (capsRatio > 0.6) {
        const sample = /\b[A-Z]{4,}(?:\s+[A-Z]{2,}){0,4}\b/.exec(t);
        return { weight: 1, matched: sample ? [sample[0]] : [] };
      }
      if (punct && punct.length > 0) return { weight: 1, matched: [punct[0] ?? '!!!'] };
      if (emoji && emoji.length >= 8) return { weight: 1, matched: emoji.slice(0, 5) };
      return null;
    },
    patterns: [],
  },
];

function matchesOf(pattern: RegExp, text: string): string[] {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  let re: RegExp;
  try {
    re = new RegExp(pattern.source, flags);
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const m of text.matchAll(re)) {
    const value = (m[0] ?? '').trim();
    if (value) out.push(value.length > 120 ? value.slice(0, 120) : value);
    if (out.length >= 4) break;
  }
  return out;
}

export interface RuleResult {
  hits: RuleHit[];
  benignSignals: string[];
}

export function matchRules(text: NormalizedText): RuleResult {
  const ctx: RuleContext = {
    text,
    lower: text.normalized.toLowerCase(),
    benignSignals: [],
  };
  const hits: RuleHit[] = [];
  for (const rule of RULES) {
    let matched: string[] = [];
    let weight = rule.weight;
    if (rule.custom) {
      const result = rule.custom(ctx);
      if (!result) continue;
      matched = result.matched;
      weight = result.weight;
    } else {
      for (const pattern of rule.patterns) {
        matched.push(...matchesOf(pattern, text.normalized));
      }
      if (matched.length === 0) continue;
      if (rule.boostIfAsk && ASK_RE.test(text.normalized)) weight += rule.boostIfAsk;
    }
    matched = [...new Set(matched.filter(Boolean))].slice(0, 5);
    if (weight <= 0) continue;
    hits.push({
      ruleId: rule.id,
      category: rule.category,
      weight: Math.min(weight, 6),
      matched,
      confidence: Math.min(0.95, 0.45 + weight * 0.09),
    });
  }
  return { hits, benignSignals: ctx.benignSignals };
}

function isShortener(host: string): boolean {
  const h = host.replace(/^www\./, '');
  return (
    [
      'bit.ly', 'tinyurl.com', 'rb.gy', 'cutt.ly', 'is.gd', 'shorturl.at', 't.co', 'ow.ly',
      'buff.ly', 'rebrand.ly', 'tiny.cc', 'bit.do', 's.id', 'lnkd.in', 'goo.gl', 'clck.ru',
      'shorte.st', 'adf.ly', 'bl.ink', 'trib.al', 'wa.me', 't.me', 'telegram.me',
      'chat.whatsapp.com', 'forms.gle', 'linktr.ee', 'short.gy', 'v.gd', 'qr.ae', 'u.to',
    ].includes(h) || host.endsWith('.bit.ly')
  );
}

export function brandCoSignals(text: string): Brand[] {
  return findBrands(text.toLowerCase());
}

export function brandFromHost(host: string): Brand | null {
  return brandForHost(host);
}

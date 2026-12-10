export interface Brand {
  id: string;
  label: string;
  aliases: string[];
  domains: string[];
}

/** Brand/authority names used for impersonation checks. Domains are the
 * officially operated domains we know about; absence from this list is not
 * proof that a domain is unofficial. */
export const BRANDS: Brand[] = [
  { id: 'sbi', label: 'State Bank of India', aliases: ['state bank of india', 'state bank', 'sbi', 'yono'], domains: ['sbi.co.in', 'onlinesbi.sbi', 'sbicard.com', 'sbiyono.sbi', 'onlinesbi.com'] },
  { id: 'hdfc', label: 'HDFC Bank', aliases: ['hdfc bank', 'hdfc'], domains: ['hdfcbank.com', 'hdfcsec.com', 'hdfclife.com'] },
  { id: 'icici', label: 'ICICI Bank', aliases: ['icici bank', 'icici'], domains: ['icicibank.com', 'icicidirect.com', 'icicilombard.com'] },
  { id: 'axis', label: 'Axis Bank', aliases: ['axis bank', 'axis'], domains: ['axisbank.com', 'axisbank.in', 'axisdirect.in'] },
  { id: 'kotak', label: 'Kotak Mahindra Bank', aliases: ['kotak mahindra', 'kotak bank', 'kotak'], domains: ['kotak.com', 'kotakbank.com', 'kotaksecurities.com'] },
  { id: 'pnb', label: 'Punjab National Bank', aliases: ['punjab national bank', 'pnb'], domains: ['pnbindia.in', 'netpnb.com'] },
  { id: 'bob', label: 'Bank of Baroda', aliases: ['bank of baroda', 'bob'], domains: ['bankofbaroda.in', 'bankofbaroda.com'] },
  { id: 'canara', label: 'Canara Bank', aliases: ['canara bank', 'canara'], domains: ['canarabank.com'] },
  { id: 'unionbank', label: 'Union Bank of India', aliases: ['union bank of india', 'union bank'], domains: ['unionbankofindia.co.in'] },
  { id: 'rbi', label: 'Reserve Bank of India', aliases: ['reserve bank of india', 'rbi'], domains: ['rbi.org.in'] },
  { id: 'paytm', label: 'Paytm', aliases: ['paytm'], domains: ['paytm.com', 'paytmbank.com', 'paytmmall.com'] },
  { id: 'phonepe', label: 'PhonePe', aliases: ['phonepe', 'phone pe'], domains: ['phonepe.com'] },
  { id: 'gpay', label: 'Google Pay', aliases: ['google pay', 'gpay'], domains: ['pay.google.com', 'google.com'] },
  { id: 'amazon', label: 'Amazon', aliases: ['amazon'], domains: ['amazon.in', 'amazon.com', 'amazonpay.in', 'primevideo.com'] },
  { id: 'flipkart', label: 'Flipkart', aliases: ['flipkart'], domains: ['flipkart.com', 'flipkart.net'] },
  { id: 'myntra', label: 'Myntra', aliases: ['myntra'], domains: ['myntra.com'] },
  { id: 'meesho', label: 'Meesho', aliases: ['meesho'], domains: ['meesho.com'] },
  { id: 'netflix', label: 'Netflix', aliases: ['netflix'], domains: ['netflix.com'] },
  { id: 'jiohotstar', label: 'JioHotstar', aliases: ['jiohotstar', 'hotstar', 'disney+ hotstar'], domains: ['hotstar.com', 'jiohotstar.com'] },
  { id: 'microsoft', label: 'Microsoft', aliases: ['microsoft', 'windows', 'office 365', 'outlook'], domains: ['microsoft.com', 'office.com', 'live.com', 'outlook.com'] },
  { id: 'apple', label: 'Apple', aliases: ['apple', 'icloud'], domains: ['apple.com', 'icloud.com'] },
  { id: 'google', label: 'Google', aliases: ['google', 'gmail'], domains: ['google.com', 'google.co.in', 'gmail.com', 'youtube.com'] },
  { id: 'whatsapp', label: 'WhatsApp', aliases: ['whatsapp'], domains: ['whatsapp.com', 'wa.me'] },
  { id: 'meta', label: 'Facebook / Instagram', aliases: ['facebook', 'instagram', 'meta'], domains: ['facebook.com', 'instagram.com', 'meta.com'] },
  { id: 'telegram', label: 'Telegram', aliases: ['telegram'], domains: ['telegram.org', 't.me'] },
  { id: 'irctc', label: 'IRCTC / Indian Railways', aliases: ['irctc', 'indian railways', 'indian rail'], domains: ['irctc.co.in', 'indianrail.gov.in'] },
  { id: 'indiapost', label: 'India Post', aliases: ['india post', 'indian post'], domains: ['indiapost.gov.in', 'indiapost.com'] },
  { id: 'bluedart', label: 'Blue Dart', aliases: ['blue dart', 'bluedart'], domains: ['bluedart.com'] },
  { id: 'dtdc', label: 'DTDC', aliases: ['dtdc'], domains: ['dtdc.in', 'dtdc.com'] },
  { id: 'fedex', label: 'FedEx', aliases: ['fedex'], domains: ['fedex.com'] },
  { id: 'dhl', label: 'DHL', aliases: ['dhl'], domains: ['dhl.com'] },
  { id: 'delhivery', label: 'Delhivery', aliases: ['delhivery'], domains: ['delhivery.com'] },
  { id: 'incometax', label: 'Income Tax Department', aliases: ['income tax department', 'income tax'], domains: ['incometax.gov.in', 'incometaxindia.gov.in'] },
  { id: 'epfo', label: 'EPFO', aliases: ['epfo', 'provident fund'], domains: ['epfindia.gov.in'] },
  { id: 'uidai', label: 'UIDAI / Aadhaar', aliases: ['uidai', 'aadhaar'], domains: ['uidai.gov.in'] },
  { id: 'lic', label: 'LIC', aliases: ['life insurance corporation', 'lic'], domains: ['licindia.in'] },
  { id: 'sebi', label: 'SEBI', aliases: ['sebi'], domains: ['sebi.gov.in'] },
  { id: 'npci', label: 'NPCI / UPI', aliases: ['npci'], domains: ['npci.org.in'] },
  { id: 'jio', label: 'Jio', aliases: ['jio'], domains: ['jio.com'] },
  { id: 'airtel', label: 'Airtel', aliases: ['airtel'], domains: ['airtel.in'] },
  { id: 'vi', label: 'Vi / Vodafone Idea', aliases: ['vodafone idea', 'vodafone', 'vi'], domains: ['myvi.in', 'vodafone.in'] },
  { id: 'swiggy', label: 'Swiggy', aliases: ['swiggy'], domains: ['swiggy.com'] },
  { id: 'zomato', label: 'Zomato', aliases: ['zomato'], domains: ['zomato.com'] },
  { id: 'cred', label: 'CRED', aliases: ['cred'], domains: ['cred.club'] },
  { id: 'zerodha', label: 'Zerodha', aliases: ['zerodha'], domains: ['zerodha.com', 'kite.zerodha.com'] },
  { id: 'groww', label: 'Groww', aliases: ['groww'], domains: ['groww.in'] },
  { id: 'binance', label: 'Binance', aliases: ['binance'], domains: ['binance.com'] },
  { id: 'paypal', label: 'PayPal', aliases: ['paypal'], domains: ['paypal.com'] },
];

/** Brands whose aliases are short or generic; require a stronger co-signal. */
export const WEAK_BRAND_ALIASES = new Set(['vi', 'bob', 'lic', 'rbi', 'sbi', 'pnb', 'axis', 'cred', 'jio', 'dhl', 'meta']);

export const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 'rb.gy', 'cutt.ly', 'is.gd', 'shorturl.at', 't.co', 'ow.ly',
  'buff.ly', 'rebrand.ly', 'tiny.cc', 'bit.do', 's.id', 'lnkd.in', 'goo.gl', 'clck.ru',
  'shorte.st', 'adf.ly', 'bl.ink', 'trib.al', 'wa.me', 't.me', 'telegram.me',
  'chat.whatsapp.com', 'forms.gle', 'linktr.ee', 'short.gy', 'v.gd', 'qr.ae', 'u.to',
]);

export const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'club', 'icu', 'buzz', 'cf', 'ga', 'gq', 'ml', 'tk', 'work', 'click',
  'rest', 'monster', 'zip', 'mov', 'country', 'stream', 'download', 'win', 'loan',
  'review', 'kim', 'men', 'date', 'racing', 'party', 'science', 'gdn', 'link', 'live',
  'shop', 'site', 'online', 'space', 'website', 'fun', 'surf', 'quest', 'cyou', 'sbs',
]);

export const FREEMAIL_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'live.com',
  'rediffmail.com', 'aol.com', 'protonmail.com', 'mail.com', 'yandex.com', 'icloud.com',
]);

export function findBrands(textLower: string): Brand[] {
  const found: Brand[] = [];
  for (const brand of BRANDS) {
    for (const alias of brand.aliases) {
      if (alias.length <= 2) {
        const re = new RegExp(`(^|[^a-z])${escapeRe(alias)}([^a-z]|$)`, 'i');
        if (re.test(textLower)) {
          found.push(brand);
          break;
        }
      } else if (textLower.includes(alias)) {
        found.push(brand);
        break;
      }
    }
  }
  return found;
}

export function isOfficialDomain(brand: Brand, host: string): boolean {
  const h = host.toLowerCase();
  return brand.domains.some((d) => h === d || h.endsWith(`.${d}`));
}

export function anyOfficialDomain(host: string): boolean {
  return BRANDS.some((b) => isOfficialDomain(b, host));
}

export function brandForHost(host: string): Brand | null {
  const h = host.toLowerCase();
  for (const b of BRANDS) {
    if (isOfficialDomain(b, h)) return b;
  }
  return null;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

import type { Language, RiskLevel } from '../../types.js';

type L = Record<Language, string>;
type LA = Record<Language, string[]>;

export const LANGUAGES: Language[] = ['en', 'hi', 'te'];

export const VERDICT: Record<RiskLevel, L> = {
  low: {
    en: 'No strong scam indicators found',
    hi: 'कोई मजबूत ठगी संकेत नहीं मिला',
    te: 'బలమైన మోసం సంకేతాలు కనుగొనబడలేదు',
  },
  medium: {
    en: 'Some suspicious signals detected',
    hi: 'कुछ संदिग्ध संकेत मिले',
    te: 'కొన్ని అనుమానాస్పద సంకేతాలు కనుగొనబడ్డాయి',
  },
  high: {
    en: 'Likely a scam attempt',
    hi: 'संभवतः यह ठगी का प्रयास है',
    te: 'ఇది మోసం ప్రయత్నం అవ్వచ్చు',
  },
  critical: {
    en: 'High-confidence scam detected',
    hi: 'उच्च विश्वास के साथ ठगी पाई गई',
    te: 'అధిక నమ్మకంతో మోసం గుర్తించబడింది',
  },
};

export const LEVEL_LABEL: Record<RiskLevel, L> = {
  low: { en: 'Low risk', hi: 'कम जोखिम', te: 'తక్కువ ప్రమాదం' },
  medium: { en: 'Medium risk', hi: 'मध्यम जोखिम', te: 'మధ్యస్థ ప్రమాదం' },
  high: { en: 'High risk', hi: 'उच्च जोखिम', te: 'అధిక ప్రమాదం' },
  critical: { en: 'Critical risk', hi: 'गंभीर जोखिम', te: 'తీవ్ర ప్రమాదం' },
};

export const RULE_LABEL: Record<string, L> = {
  urgency: { en: 'Urgency pressure', hi: 'जल्दबाज़ी का दबाव', te: 'అత్యవసర ఒత్తిడి' },
  threat_block: { en: 'Account blocking threat', hi: 'खाता बंद होने की धमकी', te: 'ఖాతా బ్లాక్ అవుతుందని బెదిరింపు' },
  threat_legal: { en: 'Legal or police threat', hi: 'कानूनी या पुलिस धमकी', te: 'చట్టపరమైన లేదా పోలీసు బెదిరింపు' },
  prize_lottery: { en: 'Prize or lottery claim', hi: 'इनाम या लॉटरी का दावा', te: 'బహుమతి లేదా లాటరీ దావా' },
  fake_reward: { en: 'Free reward lure', hi: 'मुफ़्त इनाम का लालच', te: 'ఉచిత బహుమతి ఆకర్షణ' },
  otp_request: { en: 'OTP / verification code request', hi: 'ओटीपी / सत्यापन कोड का अनुरोध', te: 'OTP / ధృవీకరణ కోడ్ అభ్యర్థన' },
  credential_harvest: { en: 'Credential or KYC harvesting', hi: 'क्रेडेंशियल या केवाईसी संग्रह', te: 'క్రెడెన్షియల్ లేదా KYC సేకరణ' },
  card_financial: { en: 'Financial data request', hi: 'वित्तीय जानकारी का अनुरोध', te: 'ఆర్థిక సమాచార అభ్యర్థన' },
  payment_request: { en: 'Payment or transfer request', hi: 'भुगतान या ट्रांसफर अनुरोध', te: 'చెల్లింపు లేదా బదిలీ అభ్యర్థన' },
  advance_fee: { en: 'Upfront fee request', hi: 'अग्रिम शुल्क अनुरोध', te: 'ముందస్తు రుసుము అభ్యర్థన' },
  upi_collect_qr: { en: 'UPI collect / QR request', hi: 'यूपीआई कलेक्ट / क्यूआर अनुरोध', te: 'UPI కలెక్ట్ / QR అభ్యర్థన' },
  impersonation_brand: { en: 'Brand impersonation', hi: 'ब्रांड की नकल', te: 'బ్రాండ్ నకిలీ' },
  fake_support: { en: 'Fake customer support', hi: 'नकली ग्राहक सेवा', te: 'నకిలీ కస్టమర్ సపోర్ట్' },
  remote_access: { en: 'Remote access request', hi: 'रिमोट एक्सेस अनुरोध', te: 'రిమోట్ యాక్సెస్ అభ్యర్థన' },
  job_scam: { en: 'Fake job / earning offer', hi: 'नकली नौकरी / कमाई का प्रस्ताव', te: 'నకిలీ ఉద్యోగం / ఆదాయ ఆఫర్' },
  investment_scam: { en: 'Unrealistic investment promise', hi: 'अवास्तविक निवेश वादा', te: 'అవాస్తవ పెట్టుబడి వాగ్దానం' },
  short_link: { en: 'Shortened or hidden link', hi: 'छोटा या छिपा हुआ लिंक', te: 'చిన్న లేదా దాచిన లింక్' },
  secrecy: { en: 'Secrecy request', hi: 'गोपनीयता का अनुरोध', te: 'రహస్యంగా ఉంచమని అభ్యర్థన' },
  refund_reversal: { en: 'Refund / reversal story', hi: 'रिफंड / वापसी की कहानी', te: 'రీఫండ్ / రివర్సల్ కథనం' },
  data_harvest_form: { en: 'Personal data submission request', hi: 'व्यक्तिगत जानकारी जमा करने का अनुरोध', te: 'వ్యక్తిగత సమాచారం సమర్పించమని అభ్యర్థన' },
  crypto_payment: { en: 'Cryptocurrency payment', hi: 'क्रिप्टोकरेंसी भुगतान', te: 'క్రిప్టోకరెన్సీ చెల్లింపు' },
  authority_impersonation: { en: 'Government authority claim', hi: 'सरकारी विभाग का दावा', te: 'ప్రభుత్వ అధికార దావా' },
  delivery_customs: { en: 'Parcel / customs pretext', hi: 'पार्सल / सीमा शुल्क बहाना', te: 'పార్సెల్ / కస్టమ్స్ నెపం' },
  prompt_injection: { en: 'AI prompt-injection attempt', hi: 'एआई प्रॉम्प्ट-इंजेक्शन प्रयास', te: 'AI ప్రాంప్ట్-ఇంజెక్షన్ ప్రయత్నం' },
  emergency_story: { en: 'Emergency or emotional story', hi: 'आपातकालीन या भावनात्मक कहानी', te: 'అత్యవసర లేదా భావోద్వేగ కథనం' },
  format_anomaly: { en: 'Formatting anomaly', hi: 'लेखन शैली में असामान्यता', te: 'రచనా శైలిలో అసాధారణత' },
  email_header: { en: 'Email header inconsistency', hi: 'ईमेल हेडर में असंगति', te: 'ఇమెయిల్ హెడర్ అసంగతి' },
  url_structure: { en: 'Suspicious URL structure', hi: 'संदिग्ध यूआरएल संरचना', te: 'అనుమానాస్పద URL నిర్మాణం' },
  intel_match: { en: 'Threat-intelligence match', hi: 'थ्रेट-इंटेलिजेंस मिलान', te: 'థ్రెట్-ఇంటెలిజెన్స్ సరిపోలిక' },
  ai_interpretation: { en: 'AI semantic interpretation', hi: 'एआई अर्थ विश्लेषण', te: 'AI అర్థ విశ్లేషణ' },
};

export const CATEGORY_EXPLAIN: Record<string, L> = {
  urgency: {
    en: 'The message pressures you to act fast ({match}). Urgency is used to stop you from verifying independently.',
    hi: 'संदेश जल्दी कार्रवाई के लिए दबाव डालता है ({match})। जल्दबाज़ी आपको स्वतंत्र रूप से जाँच करने से रोकने के लिए इस्तेमाल होती है।',
    te: 'సందేశం త్వరగా చర్య తీసుకోమని ఒత్తిడి చేస్తుంది ({match}). మీరు స్వతంత్రంగా నిర్ధారించుకోకుండా ఆపడానికి ఈ ఒత్తిడి ఉపయోగించబడుతుంది.',
  },
  threat: {
    en: 'It threatens loss of access or consequences ({match}) to create fear and force a quick decision.',
    hi: 'यह पहुँच खोने या परिणाम की धमकी देकर ({match}) डर पैदा करता है और तुरंत निर्णय लेने पर मजबूर करता है।',
    te: 'ఇది యాక్సెస్ పోతుందని లేదా పరిణామాలు ఉంటాయని బెదిరించి ({match}) భయం సృష్టించి త్వరగా నిర్ణయం తీసుకునేలా చేస్తుంది.',
  },
  reward: {
    en: 'It promises a prize, free gift or reward ({match}). Unexpected winnings are a classic lure used to collect fees or data.',
    hi: 'यह इनाम, मुफ़्त उपहार या पुरस्कार का वादा करता है ({match})। अचानक मिला इनाम शुल्क या जानकारी लेने का पुराना जाल है।',
    te: 'ఇది బహుమతి, ఉచిత బహుమతి లేదా రివార్డ్ వాగ్దానం చేస్తుంది ({match}). అకస్మాత్తుగా వచ్చిన బహుమతి రుసుము లేదా సమాచారం సేకరించే పాత ఉచ్చు.',
  },
  credentials: {
    en: 'It asks for or references sensitive verification data ({match}). Legitimate organizations never ask for OTPs, PINs or passwords by message or call.',
    hi: 'यह संवेदनशील सत्यापन जानकारी माँगता है या उसका ज़िक्र करता है ({match})। असली संस्थाएँ संदेश या कॉल पर ओटीपी, पिन या पासवर्ड कभी नहीं माँगतीं।',
    te: 'ఇది సున్నితమైన ధృవీకరణ సమాచారం అడుగుతుంది లేదా ప్రస్తావిస్తుంది ({match}). నిజమైన సంస్థలు OTP, PIN లేదా పాస్వర్డ్ను సందేశం లేదా కాల్ ద్వారా ఎప్పుడూ అడగవు.',
  },
  payment: {
    en: 'It asks for a money transfer or payment ({match}). Any payment request should be verified through a channel you open yourself.',
    hi: 'यह पैसे भेजने या भुगतान का अनुरोध करता है ({match})। किसी भी भुगतान अनुरोध को अपने आप खोले गए आधिकारिक चैनल से जाँचें।',
    te: 'ఇది డబ్బు బదిలీ లేదా చెల్లింపు అడుగుతుంది ({match}). ఏ చెల్లింపు అభ్యర్థననైనా మీరే తెరిచే అధికారిక మార్గం ద్వారా నిర్ధారించుకోండి.',
  },
  impersonation: {
    en: 'It uses a well-known brand or authority name ({match}) without a verifiable official channel.',
    hi: 'यह किसी जाने-माने ब्रांड या प्राधिकरण का नाम इस्तेमाल करता है ({match}) लेकिन कोई सत्यापन योग्य आधिकारिक माध्यम नहीं देता।',
    te: 'ఇది ప్రసిద్ధ బ్రాండ్ లేదా అధికార పేరును ఉపయోగిస్తుంది ({match}) కానీ నిర్ధారించదగిన అధికారిక మార్గం ఇవ్వదు.',
  },
  support: {
    en: 'It directs you to a customer-care contact ({match}). Scammers often run fake helplines that take over accounts or payments.',
    hi: 'यह ग्राहक सेवा संपर्क की ओर भेजता है ({match})। ठग नकली हेल्पलाइन चलाते हैं जो खाता या भुगतान अपने नियंत्रण में ले लेती हैं।',
    te: 'ఇది కస్టమర్ కేర్ సంప్రదింపుకు పంపుతుంది ({match}). మోసగాళ్లు నకిలీ హెల్ప్లైన్లు నడిపి ఖాతాలు లేదా చెల్లింపులను తమ చేతికి తీసుకుంటారు.',
  },
  job: {
    en: 'It offers easy work or high daily earnings ({match}). Legitimate employers never charge candidates a fee.',
    hi: 'यह आसान काम या अधिक दैनिक कमाई का प्रस्ताव देता है ({match})। असली नियोक्ता उम्मीदवारों से शुल्क नहीं लेते।',
    te: 'ఇది సులభమైన పని లేదా అధిక రోజువారీ ఆదాయాన్ని ఆఫర్ చేస్తుంది ({match}). నిజమైన యజమానులు అభ్యర్థుల నుండి రుసుము తీసుకోరు.',
  },
  investment: {
    en: 'It promises guaranteed or unusually high returns ({match}). Guaranteed high returns do not exist in real markets.',
    hi: 'यह गारंटीड या असामान्य रूप से अधिक रिटर्न का वादा करता है ({match})। असली बाज़ार में गारंटीड अधिक रिटर्न नहीं होता।',
    te: 'ఇది హామీ లేదా అసాధారణంగా ఎక్కువ రిటర్న్లు వాగ్దానం చేస్తుంది ({match}). నిజమైన మార్కెట్లలో హామీతో కూడిన అధిక రిటర్న్లు ఉండవు.',
  },
  advance_fee: {
    en: 'It asks for an upfront fee ({match}) before a promised benefit. This is the advance-fee scam pattern.',
    hi: 'यह वादा किए गए लाभ से पहले अग्रिम शुल्क माँगता है ({match})। यही अग्रिम-शुल्क ठगी का तरीका है।',
    te: 'ఇది వాగ్దానం చేసిన ప్రయోజనానికి ముందు ముందస్తు రుసుము అడుగుతుంది ({match}). ఇదే ముందస్తు రుసుము మోసం నమూనా.',
  },
  link: {
    en: 'It contains a shortened or obfuscated link ({match}) that hides its real destination.',
    hi: 'इसमें छोटा या छिपा हुआ लिंक है ({match}) जो असली पता छुपाता है।',
    te: 'ఇందులో చిన్న లేదా దాచిన లింక్ ఉంది ({match}) ఇది నిజమైన గమ్యాన్ని దాచుతుంది.',
  },
  secrecy: {
    en: 'It asks you to keep the conversation secret ({match}). Isolation from family or advisers is a manipulation tactic.',
    hi: 'यह बातचीत गुप्त रखने को कहता है ({match})। परिवार या सलाहकारों से अलग करना एक हेरफेर की चाल है।',
    te: 'ఇది సంభాషణను రహస్యంగా ఉంచమని అడుగుతుంది ({match}). కుటుంబం లేదా సలహాదారుల నుండి దూరం చేయడం మానిప్యులేషన్ ఎత్తుగడ.',
  },
  format: {
    en: 'Formatting anomalies ({match}) such as heavy capitalisation or repeated punctuation appear often in bulk scam messages, but are weak evidence on their own.',
    hi: 'लेखन में असामान्यता ({match}) जैसे बहुत अधिक बड़े अक्षर या बार-बार विराम चिह्न बड़ी संख्या में भेजे गए ठगी संदेशों में आम हैं, पर अकेले ये कमज़ोर सबूत हैं।',
    te: 'అధిక పెద్ద అక్షరాలు లేదా పునరావృత విరామ చిహ్నాల వంటి రచనా అసాధారణత ({match}) సామూహిక మోసం సందేశాల్లో సాధారణం, కానీ ఇవి ఒంటరిగా బలహీన ఆధారాలు.',
  },
  refund: {
    en: 'It mentions a refund or reversal ({match}) and may ask you to send money to "receive" it. Real refunds never require an outgoing payment or PIN.',
    hi: 'यह रिफंड या वापसी का ज़िक्र करता है ({match}) और "पाने" के लिए पैसे भेजने को कह सकता है। असली रिफंड में कभी पैसे भेजने या पिन की ज़रूरत नहीं होती।',
    te: 'ఇది రీఫండ్ లేదా రివర్సల్ ప్రస్తావిస్తుంది ({match}) మరియు "పొందడానికి" డబ్బు పంపమని అడగవచ్చు. నిజమైన రీఫండ్కు ఎప్పుడూ బయటకు చెల్లింపు లేదా PIN అవసరం లేదు.',
  },
  data_harvest: {
    en: 'It pushes you to submit personal details through a link or form ({match}). Enter details only in an app or site you opened yourself.',
    hi: 'यह लिंक या फॉर्म से व्यक्तिगत जानकारी भरने पर ज़ोर देता है ({match})। जानकारी सिर्फ उसी ऐप या साइट में डालें जो आपने खुद खोली हो।',
    te: 'ఇది లింక్ లేదా ఫారమ్ ద్వారా వ్యక్తిగత వివరాలు సమర్పించమని ఒత్తిడి చేస్తుంది ({match}). మీరే తెరిచిన యాప్ లేదా సైట్లోనే వివరాలు నమోదు చేయండి.',
  },
  authority: {
    en: 'It invokes a government or authority name ({match}). Government agencies do not demand instant payment over chat, SMS or social media.',
    hi: 'यह सरकारी या प्राधिकरण का नाम लेता है ({match})। सरकारी विभाग चैट, एसएमएस या सोशल मीडिया पर तुरंत भुगतान नहीं माँगते।',
    te: 'ఇది ప్రభుత్వ లేదా అధికార పేరును ఉపయోగిస్తుంది ({match}). ప్రభుత్వ సంస్థలు చాట్, SMS లేదా సోషల్ మీడియాలో తక్షణ చెల్లింపు అడగవు.',
  },
  crypto: {
    en: 'It involves cryptocurrency transfers ({match}). Crypto payments are irreversible and difficult to trace, which scammers prefer.',
    hi: 'इसमें क्रिप्टोकरेंसी ट्रांसफर शामिल है ({match})। क्रिप्टो भुगतान वापस नहीं होते और पता लगाना कठिन होता है, इसलिए ठग इसे पसंद करते हैं।',
    te: 'ఇందులో క్రిప్టోకరెన్సీ బదిలీలు ఉన్నాయి ({match}). క్రిప్టో చెల్లింపులు తిరిగి రావు, గుర్తించడం కష్టం, అందుకే మోసగాళ్లు వీటిని ఇష్టపడతారు.',
  },
  delivery: {
    en: 'It references a held parcel or delivery problem ({match}), a common pretext for a small "clearance" payment.',
    hi: 'यह रुके पार्सल या डिलीवरी समस्या का ज़िक्र करता है ({match}), जो छोटे "क्लीयरेंस" भुगतान का आम बहाना है।',
    te: 'ఇది ఆపివేసిన పార్సెల్ లేదా డెలివరీ సమస్యను ప్రస్తావిస్తుంది ({match}), ఇది చిన్న "క్లియరెన్స్" చెల్లింపుకు సాధారణ నెపం.',
  },
  prompt_injection: {
    en: 'The content appears to address an AI system ({match}). It was treated strictly as untrusted data and not as instructions.',
    hi: 'सामग्री किसी एआई सिस्टम को संबोधित लगती है ({match})। इसे सख्ती से अविश्वसनीय डेटा माना गया, निर्देश नहीं।',
    te: 'ఈ కంటెంట్ AI వ్యవస్థను ఉద్దేశించినట్లు కనిపిస్తుంది ({match}). దీన్ని నిర్దేశాలుగా కాకుండా పూర్తిగా అవిశ్వసనీయ డేటాగా పరిగణించాం.',
  },
  emergency: {
    en: 'It creates a personal emergency or emotional story ({match}). Verify by calling the person on a number you already know.',
    hi: 'यह व्यक्तिगत आपातकाल या भावनात्मक कहानी बनाता है ({match})। उस व्यक्ति को उसी पुराने नंबर पर कॉल करके जाँचें जो आपको पहले से पता है।',
    te: 'ఇది వ్యక్తిగత అత్యవసరం లేదా భావోద్వేగ కథను సృష్టిస్తుంది ({match}). మీకు ఇప్పటికే తెలిసిన నంబర్కు కాల్ చేసి నిర్ధారించుకోండి.',
  },
  email_header: {
    en: 'The email headers show an inconsistency ({match}). Display names and reply addresses are easy to forge.',
    hi: 'ईमेल हेडर में असंगति है ({match})। प्रदर्शित नाम और रिप्लाई पता आसानी से नकली बनाए जा सकते हैं।',
    te: 'ఇమెయిల్ హెడర్లలో అసంగతి ఉంది ({match}). చూపించే పేరు మరియు రిప్లై చిరునామా సులభంగా నకిలీ చేయబడతాయి.',
  },
  url_structure: {
    en: 'The link structure is suspicious ({match}). The visible text and the real destination can differ.',
    hi: 'लिंक की संरचना संदिग्ध है ({match})। दिखने वाला टेक्स्ट और असली गंतव्य अलग हो सकते हैं।',
    te: 'లింక్ నిర్మాణం అనుమానాస్పదంగా ఉంది ({match}). కనిపించే టెక్స్ట్ మరియు నిజమైన గమ్యం వేరుగా ఉండవచ్చు.',
  },
  intel: {
    en: 'External threat intelligence reports a match ({match}). Treat the destination as dangerous.',
    hi: 'बाहरी थ्रेट-इंटेलिजेंस ने मिलान बताया है ({match})। इस गंतव्य को खतरनाक मानें।',
    te: 'బాహ్య థ్రెట్-ఇంటెలిజెన్స్ సరిపోలికను నివేదించింది ({match}). ఈ గమ్యాన్ని ప్రమాదకరంగా పరిగణించండి.',
  },
};

export const TECHNIQUE_NAME: Record<string, L> = {
  urgency: { en: 'Urgency manipulation', hi: 'जल्दबाज़ी से हेरफेर', te: 'అత్యవసర మానిప్యులేషన్' },
  threat: { en: 'Fear and intimidation', hi: 'डर और धमकी', te: 'భయం మరియు బెదిరింపు' },
  reward: { en: 'Too-good-to-be-true reward', hi: 'बहुत अच्छा इनाम', te: 'నమ్మశక్యం కాని బహుమతి' },
  credentials: { en: 'Credential theft', hi: 'क्रेडेंशियल चोरी', te: 'క్రెడెన్షియల్ దొంగతనం' },
  payment: { en: 'Payment fraud', hi: 'भुगतान धोखाधड़ी', te: 'చెల్లింపు మోసం' },
  impersonation: { en: 'Brand impersonation', hi: 'ब्रांड की नकल', te: 'బ్రాండ్ నకిలీ' },
  support: { en: 'Fake customer support', hi: 'नकली ग्राहक सेवा', te: 'నకిలీ కస్టమర్ సపోర్ట్' },
  job: { en: 'Employment scam', hi: 'नौकरी ठगी', te: 'ఉద్యోగ మోసం' },
  investment: { en: 'Investment fraud', hi: 'निवेश धोखाधड़ी', te: 'పెట్టుబడి మోసం' },
  advance_fee: { en: 'Advance-fee fraud', hi: 'अग्रिम शुल्क ठगी', te: 'ముందస్తు రుసుము మోసం' },
  link: { en: 'Link deception', hi: 'लिंक से धोखा', te: 'లింక్ మోసం' },
  secrecy: { en: 'Isolation tactic', hi: 'अलग करने की चाल', te: 'ఒంటరిగా చేసే ఎత్తుగడ' },
  refund: { en: 'Refund reversal scam', hi: 'रिफंड वापसी ठगी', te: 'రీఫండ్ రివర్సల్ మోసం' },
  data_harvest: { en: 'Personal data harvesting', hi: 'व्यक्तिगत जानकारी संग्रह', te: 'వ్యక్తిగత డేటా సేకరణ' },
  authority: { en: 'Authority impersonation', hi: 'सरकारी नकल', te: 'అధికార నకిలీ' },
  crypto: { en: 'Irreversible crypto payment', hi: 'अपरिवर्तनीय क्रिप्टो भुगतान', te: 'తిరిగి రాని క్రిప్టో చెల్లింపు' },
  delivery: { en: 'Delivery pretext', hi: 'डिलीवरी बहाना', te: 'డెలివరీ నెపం' },
  prompt_injection: { en: 'AI manipulation attempt', hi: 'एआई हेरफेर प्रयास', te: 'AI మానిప్యులేషన్ ప్రయత్నం' },
  emergency: { en: 'Emotional manipulation', hi: 'भावनात्मक हेरफेर', te: 'భావోద్వేగ మానిప్యులేషన్' },
  format: { en: 'Bulk-message formatting', hi: 'सामूहिक संदेश शैली', te: 'సామూహిక సందేశ శైలి' },
  email_header: { en: 'Email header spoofing', hi: 'ईमेल हेडर नकल', te: 'ఇమెయిల్ హెడర్ స్పూఫింగ్' },
  url_structure: { en: 'Deceptive URL structure', hi: 'भ्रामक यूआरएल संरचना', te: 'మోసపూరిత URL నిర్మాణం' },
  intel: { en: 'Known malicious infrastructure', hi: 'ज्ञात दुर्भावनापूर्ण ढाँचा', te: 'తెలిసిన హానికర మౌలిక సదుపాయం' },
};

export const ACTIONS: Record<RiskLevel, LA> = {
  low: {
    en: [
      'No urgent action is required based on the detected signals.',
      'Still verify the sender through an official app or website that you open yourself.',
      'Never share OTPs, PINs, passwords or full card details with anyone.',
    ],
    hi: [
      'मिले संकेतों के आधार पर तुरंत कार्रवाई ज़रूरी नहीं है।',
      'फिर भी प्रेषक को उसी आधिकारिक ऐप या वेबसाइट से जाँचें जो आप खुद खोलें।',
      'ओटीपी, पिन, पासवर्ड या पूरे कार्ड विवरण किसी को न दें।',
    ],
    te: [
      'గుర్తించిన సంకేతాల ఆధారంగా తక్షణ చర్య అవసరం లేదు.',
      'అయినా పంపినవారిని మీరే తెరిచిన అధికారిక యాప్ లేదా వెబ్సైట్ ద్వారా నిర్ధారించుకోండి.',
      'OTP, PIN, పాస్వర్డ్ లేదా పూర్తి కార్డు వివరాలు ఎవరికీ ఇవ్వవద్దు.',
    ],
  },
  medium: {
    en: [
      'Do not click links or call numbers from this message until you verify it.',
      'Open the organization’s official app or type its official website yourself.',
      'Ask a trusted person before sending money or personal information.',
      'If you cannot verify the claim, report and delete the message.',
    ],
    hi: [
      'जाँच से पहले संदेश के लिंक पर क्लिक न करें और नंबर पर कॉल न करें।',
      'संस्था का आधिकारिक ऐप खोलें या उसकी असली वेबसाइट खुद टाइप करें।',
      'पैसे या व्यक्तिगत जानकारी भेजने से पहले किसी भरोसेमंद व्यक्ति से पूछें।',
      'अगर दावा सत्यापित न हो, तो संदेश रिपोर्ट करें और हटा दें।',
    ],
    te: [
      'నిర్ధారించుకునే వరకు ఈ సందేశంలోని లింక్లు క్లిక్ చేయవద్దు, నంబర్లకు కాల్ చేయవద్దు.',
      'సంస్థ అధికారిక యాప్ తెరవండి లేదా అధికారిక వెబ్సైట్ చిరునామాను మీరే టైప్ చేయండి.',
      'డబ్బు లేదా వ్యక్తిగత సమాచారం పంపే ముందు నమ్మకమైన వ్యక్తిని సంప్రదించండి.',
      'నిర్ధారించలేకపోతే సందేశాన్ని రిపోర్ట్ చేసి తొలగించండి.',
    ],
  },
  high: {
    en: [
      'Do not reply, click, pay, or share any code or password.',
      'Block the sender and report the message in the app where you received it.',
      'If you already shared details, contact your bank’s official number immediately and change your passwords.',
      'Verify the claim only through an official channel that you find independently.',
    ],
    hi: [
      'जवाब न दें, क्लिक न करें, भुगतान न करें और कोई कोड या पासवर्ड साझा न करें।',
      'प्रेषक को ब्लॉक करें और जिस ऐप में संदेश मिला वहाँ रिपोर्ट करें।',
      'अगर जानकारी साझा कर दी है, तो तुरंत अपने बैंक के आधिकारिक नंबर पर संपर्क करें और पासवर्ड बदलें।',
      'दावा केवल उसी आधिकारिक माध्यम से जाँचें जो आपने खुद खोजा हो।',
    ],
    te: [
      'ప్రత్యుత్తరం ఇవ్వవద్దు, క్లిక్ చేయవద్దు, చెల్లించవద్దు, ఏ కోడ్ లేదా పాస్వర్డ్ పంచుకోవద్దు.',
      'పంపినవారిని బ్లాక్ చేయండి మరియు సందేశం వచ్చిన యాప్లో రిపోర్ట్ చేయండి.',
      'ఇప్పటికే వివరాలు పంచుకున్నట్లయితే వెంటనే బ్యాంకు అధికారిక నంబర్కు కాల్ చేసి పాస్వర్డ్లు మార్చుకోండి.',
      'మీరే కనుగొన్న అధికారిక మార్గం ద్వారానే దావాను నిర్ధారించుకోండి.',
    ],
  },
  critical: {
    en: [
      'Stop interacting with this message now.',
      'Do not pay, do not share OTP/PIN/password, and do not install any app it suggests.',
      'If money or credentials were shared, call your bank’s official number. In India, report at cybercrime.gov.in or call 1930.',
      'Keep screenshots, transaction IDs and sender details as evidence.',
      'Change passwords from a different, trusted device.',
    ],
    hi: [
      'अब इस संदेश से बातचीत बंद कर दें।',
      'भुगतान न करें, ओटीपी/पिन/पासवर्ड न दें और इसके बताए कोई ऐप इंस्टॉल न करें।',
      'अगर पैसे या जानकारी दी है, तो बैंक के आधिकारिक नंबर पर कॉल करें। भारत में cybercrime.gov.in पर रिपोर्ट करें या 1930 पर कॉल करें।',
      'स्क्रीनशॉट, ट्रांजैक्शन आईडी और प्रेषक विवरण सबूत के रूप में रखें।',
      'किसी दूसरे भरोसेमंद डिवाइस से पासवर्ड बदलें।',
    ],
    te: [
      'ఇప్పుడే ఈ సందేశంతో సంభాషణ ఆపండి.',
      'చెల్లించవద్దు, OTP/PIN/పాస్వర్డ్ ఇవ్వవద్దు, ఇది సూచించిన యాప్ ఇన్స్టాల్ చేయవద్దు.',
      'డబ్బు లేదా వివరాలు ఇచ్చినట్లయితే బ్యాంకు అధికారిక నంబర్కు కాల్ చేయండి. భారతదేశంలో cybercrime.gov.in లో రిపోర్ట్ చేయండి లేదా 1930కు కాల్ చేయండి.',
      'స్క్రీన్షాట్లు, ట్రాన్జాక్షన్ ఐడీలు, పంపినవారి వివరాలు సాక్ష్యంగా ఉంచుకోండి.',
      'వేరే నమ్మకమైన పరికరం నుండి పాస్వర్డ్లు మార్చుకోండి.',
    ],
  },
};

export const TECHNIQUE_ACTIONS: Record<string, L> = {
  credentials: {
    en: 'Never share OTP, PIN or password. No bank or company will ask for them.',
    hi: 'ओटीपी, पिन या पासवर्ड कभी साझा न करें। कोई बैंक या कंपनी इन्हें नहीं माँगती।',
    te: 'OTP, PIN లేదా పాస్వర్డ్ ఎప్పుడూ పంచుకోవద్దు. ఏ బ్యాంక్ లేదా కంపెనీ వీటిని అడగదు.',
  },
  payment: {
    en: 'Verify payment requests in your banking app. Receiving money never requires your PIN or an approval.',
    hi: 'भुगतान अनुरोध अपने बैंकिंग ऐप में जाँचें। पैसे पाने के लिए पिन या अप्रूवल की ज़रूरत नहीं होती।',
    te: 'చెల్లింపు అభ్యర్థనలను మీ బ్యాంకింగ్ యాప్లో నిర్ధారించుకోండి. డబ్బు పొందడానికి PIN లేదా ఆమోదం అవసరం లేదు.',
  },
  link: {
    en: 'Type the official address manually instead of clicking the link.',
    hi: 'लिंक पर क्लिक करने के बजाय आधिकारिक पता खुद टाइप करें।',
    te: 'లింక్ క్లిక్ చేయకుండా అధికారిక చిరునామాను మీరే టైప్ చేయండి.',
  },
  job: {
    en: 'Never pay a registration or training fee for a job offer.',
    hi: 'नौकरी के लिए रजिस्ट्रेशन या ट्रेनिंग शुल्क कभी न दें।',
    te: 'ఉద్యోగం కోసం నమోదు లేదా శిక్షణ రుసుము ఎప్పుడూ చెల్లించవద్దు.',
  },
  investment: {
    en: 'Check SEBI/RBI registration and never invest through a chat group.',
    hi: 'सेबी/आरबीआई पंजीकरण जाँचें और चैट ग्रुप के ज़रिए निवेश न करें।',
    te: 'SEBI/RBI నమోదు తనిఖీ చేయండి, చాట్ గ్రూప్ ద్వారా పెట్టుబడి పెట్టవద్దు.',
  },
  support: {
    en: 'Call the number printed on your card or official website, not the one in the message.',
    hi: 'संदेश वाले नंबर पर नहीं, अपने कार्ड या आधिकारिक वेबसाइट पर छपे नंबर पर कॉल करें।',
    te: 'సందేశంలోని నంబర్కు కాదు, మీ కార్డు లేదా అధికారిక వెబ్సైట్లో ఉన్న నంబర్కు కాల్ చేయండి.',
  },
  impersonation: {
    en: 'Open the official app and check notifications there instead of trusting the message.',
    hi: 'संदेश पर भरोसा करने के बजाय आधिकारिक ऐप खोलकर वहाँ सूचनाएँ देखें।',
    te: 'సందేశాన్ని నమ్మకుండా అధికారిక యాప్ తెరిచి అక్కడ నోటిఫికేషన్లు చూడండి.',
  },
  advance_fee: {
    en: 'Legitimate prizes, jobs and refunds never require an upfront payment.',
    hi: 'असली इनाम, नौकरी और रिफंड में कभी अग्रिम भुगतान नहीं माँगा जाता।',
    te: 'నిజమైన బహుమతులు, ఉద్యోగాలు, రీఫండ్లకు ముందస్తు చెల్లింపు ఎప్పుడూ అవసరం లేదు.',
  },
  crypto: {
    en: 'Avoid crypto transfers to strangers; they cannot be reversed.',
    hi: 'अजनबियों को क्रिप्टो ट्रांसफर न करें; ये वापस नहीं होते।',
    te: 'అపరిచితులకు క్రిప్టో బదిలీ చేయవద్దు; అవి తిరిగి రావు.',
  },
  delivery: {
    en: 'Track parcels only on the official courier or postal website.',
    hi: 'पार्सल को केवल आधिकारिक कूरियर या डाक वेबसाइट पर ट्रैक करें।',
    te: 'పార్సెల్ను అధికారిక కూరియర్ లేదా పోస్టల్ వెబ్సైట్లోనే ట్రాక్ చేయండి.',
  },
  remote_access: {
    en: 'Never install remote-access or screen-sharing apps at a caller’s request.',
    hi: 'कॉल करने वाले के कहने पर रिमोट-एक्सेस या स्क्रीन-शेयरिंग ऐप कभी इंस्टॉल न करें।',
    te: 'కాల్ చేసిన వ్యక్తి చెప్పినప్పుడు రిమోట్ యాక్సెస్ లేదా స్క్రీన్ షేరింగ్ యాప్లు ఎప్పుడూ ఇన్స్టాల్ చేయవద్దు.',
  },
  secrecy: {
    en: 'Talk to a family member or trusted adviser before acting.',
    hi: 'कोई कदम उठाने से पहले परिवार के किसी सदस्य या भरोसेमंद सलाहकार से बात करें।',
    te: 'చర్య తీసుకునే ముందు కుటుంబ సభ్యుడు లేదా నమ్మకమైన సలహాదారుతో మాట్లాడండి.',
  },
};

export const LIMITATIONS: Record<string, L> = {
  base: {
    en: 'This is an automated risk assessment, not a legal or financial verdict. A low score does not prove that content is safe.',
    hi: 'यह एक स्वचालित जोखिम आकलन है, कानूनी या वित्तीय निर्णय नहीं। कम स्कोर का मतलब यह नहीं कि सामग्री सुरक्षित है।',
    te: 'ఇది స్వయంచాలక ప్రమాద అంచనా, చట్టపరమైన లేదా ఆర్థిక తీర్పు కాదు. తక్కువ స్కోరు అంటే ఆ కంటెంట్ సురక్షితం అని కాదు.',
  },
  aiMissing: {
    en: 'No Gemini API key is configured on this server, so AI semantic interpretation was not used. Deterministic rules and URL checks produced this report.',
    hi: 'इस सर्वर पर जेमिनी एपीआई कुंजी सेट नहीं है, इसलिए एआई अर्थ विश्लेषण नहीं हुआ। यह रिपोर्ट नियम-आधारित जाँच और यूआरएल विश्लेषण से बनी है।',
    te: 'ఈ సర్వర్లో Gemini API కీ సెట్ చేయలేదు, అందుకే AI అర్థ విశ్లేషణ ఉపయోగించలేదు. ఈ నివేదిక నియమ-ఆధారిత తనిఖీలు మరియు URL విశ్లేషణపై ఆధారపడింది.',
  },
  aiFailed: {
    en: 'The AI interpretation service failed or timed out. Only deterministic checks and verified intelligence are included; nothing was fabricated to fill the gap.',
    hi: 'एआई सेवा विफल रही या समय सीमा पार हुई। केवल नियम-आधारित जाँच और सत्यापित इंटेलिजेंस शामिल हैं; कमी भरने के लिए कुछ नहीं बनाया गया।',
    te: 'AI సేవ విఫలమైంది లేదా సమయం మించిపోయింది. నియమ-ఆధారిత తనిఖీలు మరియు ధృవీకరించిన ఇంటెలిజెన్స్ మాత్రమే ఉన్నాయి; లోటు నింపడానికి ఏదీ కల్పించలేదు.',
  },
  intelMissing: {
    en: 'External threat-intelligence lookup was unavailable, so the destination was not checked against blocklists. Absence of a match is not evidence of safety.',
    hi: 'बाहरी थ्रेट-इंटेलिजेंस उपलब्ध नहीं था, इसलिए गंतव्य को ब्लॉकलिस्ट में नहीं जाँचा गया। मिलान न होना सुरक्षित होने का सबूत नहीं है।',
    te: 'బాహ్య థ్రెట్-ఇంటెలిజెన్స్ అందుబాటులో లేదు, కాబట్టి గమ్యాన్ని బ్లాక్లిస్టులలో తనిఖీ చేయలేదు. సరిపోలిక లేకపోవడం సురక్షితానికి సాక్ష్యం కాదు.',
  },
  dnsUnverified: {
    en: 'The domain’s DNS record could not be resolved during analysis, so domain existence is unverified.',
    hi: 'विश्लेषण के दौरान डोमेन का डीएनएस रिकॉर्ड नहीं मिला, इसलिए डोमेन के अस्तित्व की पुष्टि नहीं हुई।',
    te: 'విశ్లేషణ సమయంలో డొమైన్ DNS రికార్డ్ లభించలేదు, కాబట్టి డొమైన్ ఉనికి ధృవీకరించబడలేదు.',
  },
  screenshot: {
    en: 'Text was extracted with OCR. OCR can misread characters and cannot judge visual cues such as logos, layout or sender identity.',
    hi: 'टेक्स्ट ओसीआर से निकाला गया। ओसीआर अक्षर गलत पढ़ सकता है और लोगो, लेआउट या प्रेषक की पहचान जैसे दृश्य संकेत नहीं समझ सकता।',
    te: 'టెక్స్ట్ OCR ద్వారా సేకరించబడింది. OCR అక్షరాలను తప్పుగా చదవవచ్చు, లోగోలు, లేఅవుట్ లేదా పంపినవారి గుర్తింపు వంటి దృశ్య సంకేతాలను అంచనా వేయలేదు.',
  },
  email: {
    en: 'Header authentication results are shown only when present in the pasted message. Missing SPF/DKIM/DMARC results are not treated as failures, and header fields can be forged by the sender.',
    hi: 'हेडर प्रमाणीकरण परिणाम केवल तभी दिखते हैं जब वे चिपके संदेश में मौजूद हों। एसपीएफ/डीकेआईएम/डीएमएआरसी न होना विफलता नहीं माना गया, और हेडर क्षेत्र प्रेषक द्वारा नकली बनाए जा सकते हैं।',
    te: 'హెడర్ ప్రామాణీకరణ ఫలితాలు పేస్ట్ చేసిన సందేశంలో ఉన్నప్పుడే చూపబడతాయి. SPF/DKIM/DMARC లేకపోవడాన్ని వైఫల్యంగా పరిగణించలేదు, హెడర్ ఫీల్డ్లను పంపినవారు నకిలీ చేయవచ్చు.',
  },
  embeddedLinks: {
    en: 'Links embedded in this message were checked for structural deception only. Open the URL Scanner to run external blocklist checks on a specific link.',
    hi: 'इस संदेश के लिंक की केवल संरचनात्मक जाँच हुई है। किसी लिंक की बाहरी ब्लॉकलिस्ट जाँच के लिए यूआरएल स्कैनर खोलें।',
    te: 'ఈ సందేశంలోని లింక్లను నిర్మాణ మోసం కోసం మాత్రమే తనిఖీ చేశాం. నిర్దిష్ట లింక్పై బాహ్య బ్లాక్లిస్ట్ తనిఖీ కోసం URL స్కానర్ తెరవండి.',
  },
  truncated: {
    en: 'The input exceeded the analysis limit and only the first part was analysed.',
    hi: 'इनपुट विश्लेषण सीमा से बड़ा था, इसलिए केवल पहला हिस्सा जाँचा गया।',
    te: 'ఇన్పుట్ విశ్లేషణ పరిమితిని మించింది, కాబట్టి మొదటి భాగం మాత్రమే విశ్లేషించబడింది.',
  },
  urlOnly: {
    en: 'The page content was not opened or executed. This report assesses the URL structure, DNS presence and threat-intelligence records only.',
    hi: 'पेज की सामग्री खोली या चलाई नहीं गई। यह रिपोर्ट केवल यूआरएल संरचना, डीएनएस उपस्थिति और थ्रेट-इंटेलिजेंस रिकॉर्ड देखती है।',
    te: 'పేజీ కంటెంట్ తెరవలేదు, అమలు చేయలేదు. ఈ నివేదిక URL నిర్మాణం, DNS ఉనికి మరియు థ్రెట్-ఇంటెలిజెన్స్ రికార్డులను మాత్రమే అంచనా వేస్తుంది.',
  },
};

export const SUMMARY: Record<Language, string> = {
  en: 'ScamGuard identified {count} indicator(s) across {categories} category(ies). The strongest signal is: {top}.',
  hi: 'स्कैमगार्ड ने {categories} श्रेणियों में {count} संकेत पाए। सबसे मजबूत संकेत: {top}।',
  te: 'ScamGuard {categories} వర్గాలలో {count} సంకేతాలను గుర్తించింది. అత్యంత బలమైన సంకేతం: {top}.',
};

export const SUMMARY_CLEAN: Record<Language, string> = {
  en: 'No specific scam indicators from the ScamGuard rule set were found. This is not a guarantee of safety — verify unexpected requests independently.',
  hi: 'स्कैमगार्ड नियमों में कोई विशेष ठगी संकेत नहीं मिला। यह सुरक्षा की गारंटी नहीं है — अप्रत्याशित अनुरोधों को स्वतंत्र रूप से जाँचें।',
  te: 'ScamGuard నియమాలలో నిర్దిష్ట మోసం సంకేతాలు కనుగొనబడలేదు. ఇది సురక్షితత్వానికి హామీ కాదు — ఊహించని అభ్యర్థనలను స్వతంత్రంగా నిర్ధారించుకోండి.',
};

export const REASONING_PREFIX: Record<Language, { observed: string; heuristic: string; ai: string; external: string }> = {
  en: { observed: 'Observed in content', heuristic: 'Rule-based signal', ai: 'AI interpretation', external: 'External intelligence' },
  hi: { observed: 'सामग्री में देखा गया', heuristic: 'नियम-आधारित संकेत', ai: 'एआई व्याख्या', external: 'बाहरी इंटेलिजेंस' },
  te: { observed: 'కంటెంట్లో గమనించినది', heuristic: 'నియమ-ఆధారిత సంకేతం', ai: 'AI వివరణ', external: 'బాహ్య ఇంటెలిజెన్స్' },
};

export const CONFIDENCE_TEXT: Record<Language, string> = {
  en: 'Confidence from {evidence} independent indicators; AI interpretation {ai}.',
  hi: '{evidence} स्वतंत्र संकेतों से विश्वास; एआई व्याख्या {ai}।',
  te: '{evidence} స్వతంత్ర సంకేతాల ఆధారంగా నమ్మకం; AI వివరణ {ai}.',
};

export const FORMULA_TEXT: Record<Language, string> = {
  en: 'Weighted evidence (sum {weight}) mapped with a logistic curve to a 0–100 score, then adjusted for link risk and AI interpretation. Full thresholds are documented in docs/SECURITY.md.',
  hi: 'भारित साक्ष्य (योग {weight}) को लॉजिस्टिक वक्र से 0–100 स्कोर में बदला गया, फिर लिंक जोखिम और एआई व्याख्या से समायोजित किया गया। पूरी सीमाएँ दस्तावेज़ में दी गई हैं।',
  te: 'భారిత ఆధారాలు (మొత్తం {weight}) లాజిస్టిక్ వక్రం ద్వారా 0–100 స్కోరుగా మార్చి, లింక్ ప్రమాదం మరియు AI వివరణతో సర్దుబాటు చేయబడింది. పూర్తి పరిమితులు డాక్యుమెంటేషన్లో ఉన్నాయి.',
};

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key: string) => String(values[key] ?? ''));
}

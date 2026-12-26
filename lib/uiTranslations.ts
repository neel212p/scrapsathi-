import { IndicLangCode } from "./schemas";

export interface UiStrings {
  tagline: string;
  demoBtn: string;
  resetTitle: string;
  tabChat: string;
  tabPrices: string;
  tabListing: string;
  tabFaqs: string;
  overviewTitle: string;
  stepByStepDemo: string;
  tilePriceSheet: string;
  tilePhotoVoice: string;
  tileListingBuilder: string;
  tileFaqs: string;
  catAll: string;
  catPaper: string;
  catPlastic: string;
  catMetal: string;
  catEwaste: string;
  inputPlaceholder: string;
  checking: string;
  footerDisclaimer: string;
  priceCsvLink: string;
  aboutDataLink: string;
  indicativeRate: string;
  estimatedTotal: string;
  createListing: string;
  howToSell: string;
  sourceLabel: string;
  accessedLabel: string;
  regionLabel: string;
  sheetNotice: string;
  searchPlaceholder: string;
  calculateBtn: string;
  noMatch: string;
  hubTitle: string;
  hubDesc: string;
  step1Title: string;
  step2Title: string;
  step3Title: string;
  openBuilder: string;
  registerRecykal: string;
  compareMarketplaces: string;
  optionalLead: string;
  faqsTitle: string;
  askInChat: string;
  welcomeMessage: string;
  demoPrompt: string;
  qCardboard: string;
  qBaled: string;
  qPet: string;
  qSell: string;
}

const EN: UiStrings = {
  tagline: "Identify. Value. Recycle.",
  demoBtn: "Demo",
  resetTitle: "Reset chat",
  tabChat: "Chat",
  tabPrices: "Prices",
  tabListing: "Listing",
  tabFaqs: "FAQs",
  overviewTitle: "Everything You Can Do in ScrapSaathi",
  stepByStepDemo: "Step-by-Step Demo",
  tilePriceSheet: "Price Sheet",
  tilePhotoVoice: "Photo / Voice",
  tileListingBuilder: "Listing Builder",
  tileFaqs: "FAQs & Safety",
  catAll: "All",
  catPaper: "Paper",
  catPlastic: "Plastic",
  catMetal: "Metal",
  catEwaste: "E-Waste",
  inputPlaceholder: "Ask about scrap (e.g., 100 kg cardboard)...",
  checking: "Checking price sheet...",
  footerDisclaimer: "Indicative sample prices only • Not an official Recykal service",
  priceCsvLink: "Price CSV",
  aboutDataLink: "About & Data",
  indicativeRate: "Indicative rate",
  estimatedTotal: "Estimated total",
  createListing: "Create Listing",
  howToSell: "How to sell",
  sourceLabel: "Source:",
  accessedLabel: "Accessed:",
  regionLabel: "Region:",
  sheetNotice: "Indicative sample prices (synced from the live Google Sheet) — not live market rates or guaranteed offers.",
  searchPlaceholder: "Search materials (e.g., OCC, PET, Iron, Copper)...",
  calculateBtn: "Calculate",
  noMatch: "No matching materials in the sheet.",
  hubTitle: "B2B Listing Builder & Recykal.Market Handoff",
  hubDesc: "Generate a complete listing draft you can copy and submit through Recykal.Market's official onboarding.",
  step1Title: "1. Generate Listing Inside ScrapSaathi",
  step2Title: "2. Copy Listing Details",
  step3Title: "3. Register on Recykal.Market",
  openBuilder: "Open 3-Step Listing Builder",
  registerRecykal: "Register on Recykal.Market",
  compareMarketplaces: "Compare Marketplaces",
  optionalLead: "Optional: Save inquiry to Demo Lead Sheet (with explicit consent)",
  faqsTitle: "Frequently Asked Questions",
  askInChat: "Ask follow-up in Chat",
  welcomeMessage:
    "Welcome to **ScrapSaathi**! Describe your recyclable scrap in any of 11 Indian languages to check its trade name, grade options, indicative sample price band, and selling steps.\n\n*Independent assignment prototype — not an official Recykal service.*",
  demoPrompt: "I have 100 kg of dry loose cardboard",
  qCardboard: "100 kg cardboard",
  qBaled: "Dry baled cardboard rate",
  qPet: "200 kg PET bottles",
  qSell: "How do I sell?",
};

const HI: UiStrings = {
  tagline: "पहचानें। मूल्य जानें। रीसायकल करें।",
  demoBtn: "डेमो",
  resetTitle: "चैट रीसेट करें",
  tabChat: "चैट",
  tabPrices: "भाव",
  tabListing: "लिस्टिंग",
  tabFaqs: "सवाल",
  overviewTitle: "ScrapSaathi की सभी सुविधाएं",
  stepByStepDemo: "स्टेप-बाय-स्टेप डेमो",
  tilePriceSheet: "प्राइस शीट",
  tilePhotoVoice: "फोटो / आवाज़",
  tileListingBuilder: "लिस्टिंग बिल्डर",
  tileFaqs: "FAQs व सुरक्षा",
  catAll: "सभी",
  catPaper: "कागज",
  catPlastic: "प्लास्टिक",
  catMetal: "धातु",
  catEwaste: "ई-कचरा",
  inputPlaceholder: "उदा: 100 किलो सूखा गत्ता...",
  checking: "भाव जांचे जा रहे हैं...",
  footerDisclaimer: "केवल संकेतात्मक सैंपल कीमतें • आधिकारिक Recykal सेवा नहीं",
  priceCsvLink: "CSV शीट",
  aboutDataLink: "डेटा और स्रोत",
  indicativeRate: "संकेतात्मक भाव",
  estimatedTotal: "अनुमानित कुल मूल्य",
  createListing: "लिस्टिंग बनाएं",
  howToSell: "कैसे बेचें",
  sourceLabel: "स्रोत:",
  accessedLabel: "देखा गया:",
  regionLabel: "क्षेत्र:",
  sheetNotice: "संकेतात्मक सैंपल कीमतें (लाइव Google Sheet से) — ये लाइव मार्केट रेट या गारंटीड ऑफर नहीं हैं।",
  searchPlaceholder: "सामग्री खोजें (जैसे OCC, PET, लोहा, तांबा)...",
  calculateBtn: "अनुमान लगाएं",
  noMatch: "कोई सामग्री नहीं मिली।",
  hubTitle: "B2B लिस्टिंग बिल्डर और Recykal.Market",
  hubDesc: "एक तैयार लिस्टिंग विवरण बनाएं जिसे कॉपी कर Recykal.Market पर रजिस्ट्रेशन के साथ जमा किया जा सके।",
  step1Title: "1. ScrapSaathi में लिस्टिंग बनाएं",
  step2Title: "2. लिस्टिंग विवरण कॉपी करें",
  step3Title: "3. Recykal.Market पर रजिस्टर करें",
  openBuilder: "3-स्टेप लिस्टिंग बिल्डर खोलें",
  registerRecykal: "Recykal.Market पर रजिस्टर",
  compareMarketplaces: "अन्य मार्केटप्लेस देखें",
  optionalLead: "वैकल्पिक: सहमति से डेमो लीड शीट में सेव करें",
  faqsTitle: "अक्सर पूछे जाने वाले सवाल (FAQs)",
  askInChat: "चैट में पूछें",
  welcomeMessage:
    "नमस्ते! **ScrapSaathi** में आपका स्वागत है। अपने स्क्रैप का विवरण किसी भी भारतीय भाषा में लिखें और ट्रेड नाम, ग्रेड, संकेतात्मक सैंपल भाव व बेचने के कदम जानें।\n\n*यह एक स्वतंत्र असाइनमेंट प्रोटोटाइप है, आधिकारिक Recykal सेवा नहीं।*",
  demoPrompt: "मेरे पास 100 किलो सूखा और खुला गत्ता है",
  qCardboard: "100 किलो गत्ता",
  qBaled: "बेल गत्ते का भाव",
  qPet: "200 किलो PET बोतल",
  qSell: "कैसे बेचें?",
};

const GU: UiStrings = {
  tagline: "ઓળખો. મૂલ્ય જાણો. રિસાયકલ કરો.",
  demoBtn: "ડેમો",
  resetTitle: "ચેટ રીસેટ કરો",
  tabChat: "ચેટ",
  tabPrices: "ભાવ",
  tabListing: "લિસ્ટિંગ",
  tabFaqs: "પ્રશ્નો",
  overviewTitle: "ScrapSaathi ની બધી સુવિધાઓ",
  stepByStepDemo: "સ્ટેપ-બાય-સ્ટેપ ડેમો",
  tilePriceSheet: "પ્રાઈસ શીટ",
  tilePhotoVoice: "ફોટો / અવાજ",
  tileListingBuilder: "લિસ્ટિંગ બિલ્ડર",
  tileFaqs: "પ્રશ્નો અને સુરક્ષા",
  catAll: "બધા",
  catPaper: "કાગળ",
  catPlastic: "પ્લાસ્ટિક",
  catMetal: "ધાતુ",
  catEwaste: "ઈ-કચરો",
  inputPlaceholder: "ઉદા: 100 કિલો સૂકું પૂંઠું...",
  checking: "ભાવ તપાસી રહ્યા છીએ...",
  footerDisclaimer: "માત્ર સૂચક નમૂના ભાવ • સત્તાવાર Recykal સેવા નથી",
  priceCsvLink: "CSV શીટ",
  aboutDataLink: "ડેટા અને સ્ત્રોત",
  indicativeRate: "સૂચક ભાવ",
  estimatedTotal: "અંદાજિત કુલ મૂલ્ય",
  createListing: "લિસ્ટિંગ બનાવો",
  howToSell: "કેવી રીતે વેચવું",
  sourceLabel: "સ્ત્રોત:",
  accessedLabel: "જોવાયેલ:",
  regionLabel: "વિસ્તાર:",
  sheetNotice: "સૂચક નમૂના ભાવ (લાઈવ Google Sheet માંથી) — આ લાઈવ દર કે ખાતરીપૂર્વકની ઓફર નથી.",
  searchPlaceholder: "સામગ્રી શોધો (OCC, PET, લોખંડ, તાંબુ)...",
  calculateBtn: "ગણતરી કરો",
  noMatch: "કોઈ સામગ્રી મળી નથી.",
  hubTitle: "B2B લિસ્ટિંગ બિલ્ડર અને Recykal.Market",
  hubDesc: "સંપૂર્ણ લિસ્ટિંગ ડ્રાફ્ટ બનાવો, કોપી કરો અને Recykal.Market પર રજિસ્ટર કરો.",
  step1Title: "1. ScrapSaathi માં લિસ્ટિંગ બનાવો",
  step2Title: "2. લિસ્ટિંગ વિગતો કોપી કરો",
  step3Title: "3. Recykal.Market પર રજિસ્ટર કરો",
  openBuilder: "3-સ્ટેપ લિસ્ટિંગ બિલ્ડર ખોલો",
  registerRecykal: "Recykal.Market પર રજિસ્ટર",
  compareMarketplaces: "અન્ય માર્કેટપ્લેસ સરખાવો",
  optionalLead: "વૈકલ્પિક: સંમતિ સાથે ડેમો લીડ શીટમાં સાચવો",
  faqsTitle: "વારંવાર પૂછાતા પ્રશ્નો (FAQs)",
  askInChat: "ચેટમાં પૂછો",
  welcomeMessage:
    "નમસ્તે! **ScrapSaathi** માં આપનું સ્વાગત છે. તમારા ભંગારની વિગત ગુજરાતી અથવા કોઈપણ ભારતીય ભાષામાં લખો અને ટ્રેડ નામ, ગ્રેડ, સૂચક ભાવ અને વેચવાની રીત જાણો.\n\n*સ્વતંત્ર અસાઇનમેન્ટ પ્રોટોટાઇપ — સત્તાવાર Recykal સેવા નથી.*",
  demoPrompt: "મારી પાસે 100 કિલો સૂકું અને છૂટું પૂંઠું છે",
  qCardboard: "100 કિલો પૂંઠું",
  qBaled: "બેલ પૂંઠાનો ભાવ",
  qPet: "200 કિલો PET બોટલ",
  qSell: "કેવી રીતે વેચવું?",
};

const MR: UiStrings = {
  tagline: "ओळखा. मूल्य जाणा. रिसायकल करा.",
  demoBtn: "डेमो",
  resetTitle: "चॅट रीसेट करा",
  tabChat: "चॅट",
  tabPrices: "भाव",
  tabListing: "लिस्टिंग",
  tabFaqs: "प्रश्न",
  overviewTitle: "ScrapSaathi मधील सर्व सुविधा",
  stepByStepDemo: "टप्प्याटप्प्याने डेमो",
  tilePriceSheet: "दरपत्रक",
  tilePhotoVoice: "फोटो / आवाज",
  tileListingBuilder: "लिस्टिंग बिल्डर",
  tileFaqs: "प्रश्न व सुरक्षा",
  catAll: "सर्व",
  catPaper: "कागद",
  catPlastic: "प्लास्टिक",
  catMetal: "धातू",
  catEwaste: "ई-कचरा",
  inputPlaceholder: "उदा: 100 किलो कोरडे पुठ्ठे...",
  checking: "भाव तपासत आहोत...",
  footerDisclaimer: "फक्त सूचक नमुना दर • अधिकृत Recykal सेवा नाही",
  priceCsvLink: "CSV शीट",
  aboutDataLink: "डेटा व स्रोत",
  indicativeRate: "सूचक दर",
  estimatedTotal: "अंदाजित एकूण मूल्य",
  createListing: "लिस्टिंग तयार करा",
  howToSell: "कसे विकावे",
  sourceLabel: "स्रोत:",
  accessedLabel: "पाहिले:",
  regionLabel: "प्रदेश:",
  sheetNotice: "सूचक नमुना दर (लाइव्ह Google Sheet मधून) — हे लाइव्ह दर किंवा खात्रीची ऑफर नाही.",
  searchPlaceholder: "साहित्य शोधा (OCC, PET, लोखंड, तांबे)...",
  calculateBtn: "मोजा",
  noMatch: "कोणतेही साहित्य सापडले नाही.",
  hubTitle: "B2B लिस्टिंग बिल्डर व Recykal.Market",
  hubDesc: "लिस्टिंग तपशील तयार करा, कॉपी करा आणि Recykal.Market वर नोंदणी करा.",
  step1Title: "1. ScrapSaathi मध्ये लिस्टिंग बनवा",
  step2Title: "2. लिस्टिंग तपशील कॉपी करा",
  step3Title: "3. Recykal.Market वर नोंदणी करा",
  openBuilder: "3-टप्पे लिस्टिंग बिल्डर उघडा",
  registerRecykal: "Recykal.Market वर नोंदणी",
  compareMarketplaces: "इतर मार्केटप्लेस पहा",
  optionalLead: "ऐच्छिक: संमतीने डेमो लीड शीटमध्ये जतन करा",
  faqsTitle: "नेहमीचे प्रश्न (FAQs)",
  askInChat: "चॅटमध्ये विचारा",
  welcomeMessage:
    "नमस्कार! **ScrapSaathi** मध्ये स्वागत आहे. आपल्या भंगाराची माहिती मराठीत किंवा इतर भाषेत लिहा आणि व्यापार नाव, ग्रेड, सूचक दर आणि विक्रीची माहिती मिळवा.\n\n*स्वतंत्र असाइनमेंट प्रोटोटाइप — अधिकृत Recykal सेवा नाही.*",
  demoPrompt: "माझ्याकडे 100 किलो कोरडे सुटे पुठ्ठे आहेत",
  qCardboard: "100 किलो पुठ्ठे",
  qBaled: "बेल पुठ्ठ्याचा भाव",
  qPet: "200 किलो PET बाटल्या",
  qSell: "कसे विकावे?",
};

const TA: UiStrings = {
  ...EN,
  tagline: "அடையாளம். மதிப்பு. மறுசுழற்சி.",
  demoBtn: "டெமோ",
  resetTitle: "உரையாடலை மீட்டமை",
  tabChat: "அரட்டை",
  tabPrices: "விலைகள்",
  tabListing: "பட்டியல்",
  tabFaqs: "கேள்விகள்",
  overviewTitle: "ScrapSaathi அனைத்து அம்சங்கள்",
  stepByStepDemo: "படிப்படியான டெமோ",
  tilePriceSheet: "விலை பட்டியல்",
  tilePhotoVoice: "புகைப்படம் / குரல்",
  tileListingBuilder: "பட்டியல் உருவாக்கி",
  tileFaqs: "கேள்விகள் & பாதுகாப்பு",
  catAll: "அனைத்தும்",
  catPaper: "காகிதம்",
  catPlastic: "பிளாஸ்டிக்",
  catMetal: "உலோகம்",
  catEwaste: "மின் கழிவு",
  inputPlaceholder: "உதா: 100 கிலோ அட்டைப் பெட்டி...",
  checking: "விலை சரிபார்க்கப்படுகிறது...",
  indicativeRate: "குறிப்பீட்டு விலை",
  estimatedTotal: "மதிப்பிடப்பட்ட மொத்தம்",
  createListing: "பட்டியல் உருவாக்கு",
  howToSell: "எப்படி விற்பது",
  calculateBtn: "கணக்கிடு",
  openBuilder: "3-படி பட்டியல் உருவாக்கி",
  registerRecykal: "Recykal.Market பதிவு",
  faqsTitle: "அடிக்கடி கேட்கப்படும் கேள்விகள்",
  welcomeMessage:
    "வணக்கம்! **ScrapSaathi**க்கு வரவேற்கிறோம். உங்கள் கழிவுப் பொருட்களை தமிழில் விவரிக்கவும்.\n\n*சுயாதீன திட்ட மாதிரி — அதிகாரப்பூர்வ Recykal சேவை அல்ல.*",
  demoPrompt: "என்னிடம் 100 கிலோ உலர்ந்த அட்டை உள்ளது",
};

const TE: UiStrings = {
  ...EN,
  tagline: "గుర్తించండి. విలువ తెలుసుకోండి. రీసైకిల్ చేయండి.",
  demoBtn: "డెమో",
  resetTitle: "చాట్ రీసెట్ చేయండి",
  tabChat: "చాట్",
  tabPrices: "ధరలు",
  tabListing: "లిస్టింగ్",
  tabFaqs: "ప్రశ్నలు",
  overviewTitle: "ScrapSaathi అన్ని ఫీచర్లు",
  stepByStepDemo: "దశలవారీ డెమో",
  tilePriceSheet: "ధరల పట్టిక",
  tilePhotoVoice: "ఫోటో / వాయిస్",
  tileListingBuilder: "లిస్టింగ్ బిల్డర్",
  tileFaqs: "ప్రశ్నలు & భద్రత",
  catAll: "అన్నీ",
  catPaper: "కాగితం",
  catPlastic: "ప్లాస్టిక్",
  catMetal: "లోహం",
  catEwaste: "ఈ-వ్యర్థం",
  inputPlaceholder: "ఉదా: 100 కిలోల కార్డ్‌బోర్డ్...",
  checking: "ధర తనిఖీ చేస్తున్నాము...",
  indicativeRate: "సూచనాత్మక ధర",
  estimatedTotal: "అంచనా మొత్తం",
  createListing: "లిస్టింగ్ సృష్టించు",
  howToSell: "ఎలా అమ్మాలి",
  calculateBtn: "లెక్కించు",
  openBuilder: "3-దశల లిస్టింగ్ బిల్డర్",
  registerRecykal: "Recykal.Market నమోదు",
  faqsTitle: "తరచుగా అడిగే ప్రశ్నలు",
  welcomeMessage:
    "నమస్కారం! **ScrapSaathi**కి స్వాగతం. మీ స్క్రాప్ వివరాలను తెలుగులో రాయండి.\n\n*స్వతంత్ర అసైన్‌మెంట్ ప్రోటోటైప్ — అధికారిక Recykal సేవ కాదు.*",
  demoPrompt: "నా దగ్గర 100 కిలోల పొడి కార్డ్‌బోర్డ్ ఉంది",
};

const BN: UiStrings = {
  ...EN,
  tagline: "শনাক্ত করুন। মূল্য জানুন। রিসাইকেল করুন।",
  demoBtn: "ডেমো",
  resetTitle: "চ্যাট রিসেট করুন",
  tabChat: "চ্যাট",
  tabPrices: "দাম",
  tabListing: "লিস্টিং",
  tabFaqs: "প্রশ্ন",
  overviewTitle: "ScrapSaathi-এর সব সুবিধা",
  stepByStepDemo: "ধাপে ধাপে ডেমো",
  tilePriceSheet: "দামের তালিকা",
  tilePhotoVoice: "ছবি / ভয়েস",
  tileListingBuilder: "লিস্টিং বিল্ডার",
  tileFaqs: "প্রশ্ন ও নিরাপত্তা",
  catAll: "সব",
  catPaper: "কাগজ",
  catPlastic: "প্লাস্টিক",
  catMetal: "ধাতু",
  catEwaste: "ই-বর্জ্য",
  inputPlaceholder: "যেমন: 100 কেজি পিচবোর্ড...",
  checking: "দাম দেখা হচ্ছে...",
  indicativeRate: "সম্ভাব্য দর",
  estimatedTotal: "আনুমানিক মোট",
  createListing: "লিস্টিং তৈরি করুন",
  howToSell: "কীভাবে বিক্রি করবেন",
  calculateBtn: "হিসাব করুন",
  openBuilder: "৩-ধাপের লিস্টিং বিল্ডার",
  registerRecykal: "Recykal.Market নিবন্ধন",
  faqsTitle: "সাধারণ প্রশ্নাবলী",
  welcomeMessage:
    "নমস্কার! **ScrapSaathi**-তে স্বাগতম। বাংলায় আপনার স্ক্র্যাপের বিবরণ লিখুন।\n\n*স্বতন্ত্র প্রোটোটাইপ — অফিসিয়াল Recykal সেবা নয়।*",
  demoPrompt: "আমার কাছে 100 কেজি শুকনো পিচবোর্ড আছে",
};

const KN: UiStrings = {
  ...EN,
  tagline: "ಗುರುತಿಸಿ. ಮೌಲ್ಯ ತಿಳಿಯಿರಿ. ಮರುಬಳಕೆ ಮಾಡಿ.",
  demoBtn: "ಡೆಮೊ",
  resetTitle: "ಚಾಟ್ ಮರುಹೊಂದಿಸಿ",
  tabChat: "ಚಾಟ್",
  tabPrices: "ಬೆಲೆಗಳು",
  tabListing: "ಲಿಸ್ಟಿಂಗ್",
  tabFaqs: "ಪ್ರಶ್ನೆಗಳು",
  overviewTitle: "ScrapSaathi ಎಲ್ಲಾ ವೈಶಿಷ್ಟ್ಯಗಳು",
  stepByStepDemo: "ಹಂತ-ಹಂತದ ಡೆಮೊ",
  tilePriceSheet: "ಬೆಲೆ ಪಟ್ಟಿ",
  tilePhotoVoice: "ಫೋಟೋ / ಧ್ವನಿ",
  tileListingBuilder: "ಲಿಸ್ಟಿಂಗ್ ಬಿಲ್ಡರ್",
  tileFaqs: "ಪ್ರಶ್ನೆಗಳು & ಸುರಕ್ಷತೆ",
  catAll: "ಎಲ್ಲಾ",
  catPaper: "ಕಾಗದ",
  catPlastic: "ಪ್ಲಾಸ್ಟಿಕ್",
  catMetal: "ಲೋಹ",
  catEwaste: "ಇ-ತ್ಯಾಜ್ಯ",
  inputPlaceholder: "ಉದಾ: 100 ಕೆಜಿ ಕಾರ್ಡ್‌ಬೋರ್ಡ್...",
  checking: "ಬೆಲೆ ಪರಿಶೀಲಿಸುತ್ತಿದ್ದೇವೆ...",
  indicativeRate: "ಸೂಚಕ ದರ",
  estimatedTotal: "ಅಂದಾಜು ಮೊತ್ತ",
  createListing: "ಲಿಸ್ಟಿಂಗ್ ರಚಿಸಿ",
  howToSell: "ಮಾರಾಟ ಹೇಗೆ",
  calculateBtn: "ಲೆಕ್ಕಿಸಿ",
  openBuilder: "3-ಹಂತದ ಲಿಸ್ಟಿಂಗ್ ಬಿಲ್ಡರ್",
  registerRecykal: "Recykal.Market ನೋಂದಣಿ",
  faqsTitle: "ಪದೇ ಪದೇ ಕೇಳುವ ಪ್ರಶ್ನೆಗಳು",
  welcomeMessage:
    "ನಮಸ್ಕಾರ! **ScrapSaathi**ಗೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ಸ್ಕ್ರ್ಯಾಪ್ ವಿವರಗಳನ್ನು ಕನ್ನಡದಲ್ಲಿ ಬರೆಯಿರಿ.\n\n*ಸ್ವತಂತ್ರ ಪ್ರೋಟೋಟೈಪ್ — ಅಧಿಕೃತ Recykal ಸೇವೆಯಲ್ಲ.*",
  demoPrompt: "ನನ್ನ ಬಳಿ 100 ಕೆಜಿ ಒಣ ಕಾರ್ಡ್‌ಬೋರ್ಡ್ ಇದೆ",
};

const ML: UiStrings = {
  ...EN,
  tagline: "തിരിച്ചറിയുക. മൂല്യം അറിയുക. റീസൈക്കിൾ ചെയ്യുക.",
  demoBtn: "ഡെമോ",
  resetTitle: "ചാറ്റ് പുനഃസജ്ജമാക്കുക",
  tabChat: "ചാറ്റ്",
  tabPrices: "വിലകൾ",
  tabListing: "ലിസ്റ്റിംഗ്",
  tabFaqs: "ചോദ്യങ്ങൾ",
  overviewTitle: "ScrapSaathi സവിശേഷതകൾ",
  stepByStepDemo: "ഘട്ടം ഘട്ടമായുള്ള ഡെമോ",
  tilePriceSheet: "വില പട്ടിക",
  tilePhotoVoice: "ഫോട്ടോ / ശബ്ദം",
  tileListingBuilder: "ലിസ്റ്റിംഗ് ബിൽഡർ",
  tileFaqs: "ചോദ്യങ്ങളും സുരക്ഷയും",
  catAll: "എല്ലാം",
  catPaper: "പേപ്പർ",
  catPlastic: "പ്ലാസ്റ്റിക്",
  catMetal: "ലോഹം",
  catEwaste: "ഇ-മാലിന്യം",
  inputPlaceholder: "ഉദാ: 100 കിലോ കാർഡ്‌ബോർഡ്...",
  checking: "വില പരിശോധിക്കുന്നു...",
  indicativeRate: "സൂചക വില",
  estimatedTotal: "ഏകദേശ ആകെ",
  createListing: "ലിസ്റ്റിംഗ് തയ്യാറാക്കുക",
  howToSell: "എങ്ങനെ വിൽക്കാം",
  calculateBtn: "കണക്കാക്കുക",
  openBuilder: "3-ഘട്ട ലിസ്റ്റിംഗ് ബിൽഡർ",
  registerRecykal: "Recykal.Market രജിസ്റ്റർ",
  faqsTitle: "പതിവ് ചോദ്യങ്ങൾ",
  welcomeMessage:
    "നമസ്കാരം! **ScrapSaathi**-ലേക്ക് സ്വാഗതം. നിങ്ങളുടെ സ്ക്രാപ്പ് വിവരങ്ങൾ മലയാളത്തിൽ എഴുതുക.\n\n*സ്വതന്ത്ര പ്രോട്ടോടൈപ്പ് — ഔദ്യോഗിക Recykal സേവനമല്ല.*",
  demoPrompt: "എന്റെ കൈയിൽ 100 കിലോ ഉണങ്ങിയ കാർഡ്‌ബോർഡ് ഉണ്ട്",
};

const PA: UiStrings = {
  ...EN,
  tagline: "ਪਛਾਣੋ। ਮੁੱਲ ਜਾਣੋ। ਰੀਸਾਈਕਲ ਕਰੋ।",
  demoBtn: "ਡੈਮੋ",
  resetTitle: "ਚੈਟ ਰੀਸੈਟ ਕਰੋ",
  tabChat: "ਚੈਟ",
  tabPrices: "ਭਾਅ",
  tabListing: "ਲਿਸਟਿੰਗ",
  tabFaqs: "ਸਵਾਲ",
  overviewTitle: "ScrapSaathi ਦੀਆਂ ਸਾਰੀਆਂ ਸਹੂਲਤਾਂ",
  stepByStepDemo: "ਕਦਮ-ਦਰ-ਕਦਮ ਡੈਮੋ",
  tilePriceSheet: "ਰੇਟ ਸੂਚੀ",
  tilePhotoVoice: "ਫੋਟੋ / ਆਵਾਜ਼",
  tileListingBuilder: "ਲਿਸਟਿੰਗ ਬਿਲਡਰ",
  tileFaqs: "ਸਵਾਲ ਤੇ ਸੁਰੱਖਿਆ",
  catAll: "ਸਭ",
  catPaper: "ਕਾਗਜ਼",
  catPlastic: "ਪਲਾਸਟਿਕ",
  catMetal: "ਧਾਤ",
  catEwaste: "ਈ-ਕੂੜਾ",
  inputPlaceholder: "ਜਿਵੇਂ: 100 ਕਿਲੋ ਗੱਤਾ...",
  checking: "ਭਾਅ ਜਾਂਚਿਆ ਜਾ ਰਿਹਾ ਹੈ...",
  indicativeRate: "ਸੰਕੇਤਕ ਭਾਅ",
  estimatedTotal: "ਅੰਦਾਜ਼ਨ ਕੁੱਲ",
  createListing: "ਲਿਸਟਿੰਗ ਬਣਾਓ",
  howToSell: "ਕਿਵੇਂ ਵੇਚੀਏ",
  calculateBtn: "ਹਿਸਾਬ ਲਾਓ",
  openBuilder: "3-ਕਦਮ ਲਿਸਟਿੰਗ ਬਿਲਡਰ",
  registerRecykal: "Recykal.Market ਰਜਿਸਟਰ",
  faqsTitle: "ਆਮ ਸਵਾਲ",
  welcomeMessage:
    "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! **ScrapSaathi** ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ। ਆਪਣੇ ਸਕ੍ਰੈਪ ਬਾਰੇ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ।\n\n*ਆਜ਼ਾਦ ਪ੍ਰੋਟੋਟਾਈਪ — ਅਧਿਕਾਰਤ Recykal ਸੇਵਾ ਨਹੀਂ।*",
  demoPrompt: "ਮੇਰੇ ਕੋਲ 100 ਕਿਲੋ ਸੁੱਕਾ ਗੱਤਾ ਹੈ",
};

const OD: UiStrings = {
  ...EN,
  tagline: "ଚିହ୍ନନ୍ତୁ। ମୂଲ୍ୟ ଜାଣନ୍ତୁ। ରିସାଇକେଲ୍ କରନ୍ତୁ।",
  demoBtn: "ଡେମୋ",
  resetTitle: "ଚାଟ୍ ରିସେଟ୍ କରନ୍ତୁ",
  tabChat: "ଚାଟ୍",
  tabPrices: "ଦର",
  tabListing: "ଲିଷ୍ଟିଂ",
  tabFaqs: "ପ୍ରଶ୍ନ",
  overviewTitle: "ScrapSaathi ର ସମସ୍ତ ସୁବିଧା",
  stepByStepDemo: "ପର୍ଯ୍ୟାୟକ୍ରମେ ଡେମୋ",
  tilePriceSheet: "ଦର ତାଲିକା",
  tilePhotoVoice: "ଫଟୋ / ସ୍ୱର",
  tileListingBuilder: "ଲିଷ୍ଟିଂ ବିଲ୍ଡର",
  tileFaqs: "ପ୍ରଶ୍ନ ଓ ସୁରକ୍ଷା",
  catAll: "ସବୁ",
  catPaper: "କାଗଜ",
  catPlastic: "ପ୍ଲାଷ୍ଟିକ୍",
  catMetal: "ଧାତୁ",
  catEwaste: "ଇ-ବର୍ଜ୍ୟ",
  inputPlaceholder: "ଯେପରି: 100 କିଲୋ କାର୍ଡବୋର୍ଡ...",
  checking: "ଦର ଯାଞ୍ଚ ଚାଲିଛି...",
  indicativeRate: "ସୂଚକ ଦର",
  estimatedTotal: "ଆନୁମାନିକ ମୋଟ",
  createListing: "ଲିଷ୍ଟିଂ ତିଆରି କରନ୍ତୁ",
  howToSell: "କିପରି ବିକିବେ",
  calculateBtn: "ହିସାବ କରନ୍ତୁ",
  openBuilder: "3-ପର୍ଯ୍ୟାୟ ଲିଷ୍ଟିଂ ବିଲ୍ଡର",
  registerRecykal: "Recykal.Market ପଞ୍ଜୀକରଣ",
  faqsTitle: "ସାଧାରଣ ପ୍ରଶ୍ନ",
  welcomeMessage:
    "ନମସ୍କାର! **ScrapSaathi** କୁ ସ୍ୱାଗତ। ଆପଣଙ୍କ ସ୍କ୍ରାପ୍ ବିଷୟରେ ଓଡ଼ିଆରେ ଲେଖନ୍ତୁ।\n\n*ସ୍ୱାଧୀନ ପ୍ରୋଟୋଟାଇପ୍ — ଅଧିକାରିକ Recykal ସେବା ନୁହେଁ।*",
  demoPrompt: "ମୋ ପାଖରେ 100 କିଲୋ ଶୁଖିଲା କାର୍ଡବୋର୍ଡ ଅଛି",
};

const MAP: Record<IndicLangCode, UiStrings> = {
  "en-IN": EN,
  "hi-IN": HI,
  "mr-IN": MR,
  "gu-IN": GU,
  "ta-IN": TA,
  "te-IN": TE,
  "bn-IN": BN,
  "kn-IN": KN,
  "ml-IN": ML,
  "pa-IN": PA,
  "od-IN": OD,
};

export function getUiStrings(code: IndicLangCode): UiStrings {
  return MAP[code] ?? EN;
}


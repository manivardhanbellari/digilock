/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const languages = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "Hindi" },
  { code: "te", label: "Telugu", nativeLabel: "Telugu" },
];

const legacyLanguageMap = {
  English: "en",
  Hindi: "hi",
  Telugu: "te",
};

const translations = {
  en: {
    appName: "DigiNest",
    appSubtitle: "Citizen document vault",
    searchPlaceholder: "Search documents, family, reminders",
    notifications: "Notifications",
    openUserMenu: "Open account menu",
    logout: "Logout",
    loggedInAs: "Logged in as",
    dashboard: "Dashboard",
    documents: "Documents",
    documentMindmap: "Document Mindmap",
    consent: "Consent",
    history: "History",
    lifeEvents: "Life Events",
    family: "Family",
    checklists: "Checklists",
    emergency: "Emergency",
    reminders: "Reminders",
    lifeGraph: "Life Graph",
    settings: "Settings",
    home: "Home",
    docs: "Docs",
    share: "Share",
    more: "More",
    navOverview: "Overview",
    navVault: "My vault",
    navSharing: "Sharing & access",
    navLife: "Life",
    welcomeBack: "Welcome back, {name}!",
    addDocument: "Add Document",
    addFamilyMember: "Add Family Member",
    recentDocuments: "Recent Documents",
    pendingRequests: "{count} pending request{plural}",
    upcomingRemindersTitle: "Upcoming Reminders",
    settingsTitle: "Settings & Preferences",
    appearanceTheme: "Appearance & Theme",
    language: "Language",
    languageDescription: "Choose your preferred language",
    themeMode: "Theme Mode",
    themeModeDescription: "Choose light, dark, or automatic based on system",
    light: "Light",
    dark: "Dark",
    auto: "Auto",
    elderMode: "Elder/Simple Mode",
    elderDescription: "Larger text, simplified actions, and reduced visual complexity",
    identity: "Identity",
    health: "Health",
    intelligence: "Intelligence",
    risk: "Risk",
    selectLanguage: "Select language",
  },
  hi: {
    appName: "DigiNest",
    appSubtitle: "नागरिक दस्तावेज़ वॉल्ट",
    searchPlaceholder: "दस्तावेज़, परिवार, रिमाइंडर खोजें",
    notifications: "सूचनाएं",
    openUserMenu: "खाता मेनू खोलें",
    logout: "लॉगआउट",
    loggedInAs: "लॉग इन उपयोगकर्ता",
    dashboard: "डैशबोर्ड",
    documents: "दस्तावेज़",
    documentMindmap: "दस्तावेज़ माइंडमैप",
    consent: "सहमति",
    history: "इतिहास",
    lifeEvents: "जीवन घटनाएं",
    family: "परिवार",
    checklists: "चेकलिस्ट",
    emergency: "आपातकाल",
    reminders: "रिमाइंडर",
    lifeGraph: "जीवन ग्राफ",
    settings: "सेटिंग्स",
    home: "होम",
    docs: "डॉक्स",
    share: "शेयर",
    more: "और",
    navOverview: "अवलोकन",
    navVault: "मेरा वॉल्ट",
    navSharing: "साझा और एक्सेस",
    navLife: "जीवन",
    welcomeBack: "वापसी पर स्वागत है, {name}!",
    addDocument: "दस्तावेज़ जोड़ें",
    addFamilyMember: "परिवार सदस्य जोड़ें",
    recentDocuments: "हाल के दस्तावेज़",
    pendingRequests: "{count} लंबित अनुरोध",
    upcomingRemindersTitle: "आने वाले रिमाइंडर",
    settingsTitle: "सेटिंग्स और पसंद",
    appearanceTheme: "दिखावट और थीम",
    language: "भाषा",
    languageDescription: "अपनी पसंदीदा भाषा चुनें",
    themeMode: "थीम मोड",
    themeModeDescription: "लाइट, डार्क या सिस्टम के अनुसार चुनें",
    light: "लाइट",
    dark: "डार्क",
    auto: "ऑटो",
    elderMode: "एल्डर/सिंपल मोड",
    elderDescription: "बड़ा टेक्स्ट, सरल actions, और कम visual complexity",
    identity: "पहचान",
    health: "स्वास्थ्य",
    intelligence: "इंटेलिजेंस",
    risk: "जोखिम",
    selectLanguage: "भाषा चुनें",
  },
  te: {
    appName: "DigiNest",
    appSubtitle: "పౌర పత్రాల వాల్ట్",
    searchPlaceholder: "పత్రాలు, కుటుంబం, రిమైండర్లు వెతకండి",
    notifications: "నోటిఫికేషన్లు",
    openUserMenu: "ఖాతా మెనూ తెరవండి",
    logout: "లాగౌట్",
    loggedInAs: "లాగిన్ అయిన వ్యక్తి",
    dashboard: "డాష్‌బోర్డ్",
    documents: "పత్రాలు",
    documentMindmap: "పత్రాల మైండ్‌మ్యాప్",
    consent: "సమ్మతి",
    history: "చరిత్ర",
    lifeEvents: "జీవిత సంఘటనలు",
    family: "కుటుంబం",
    checklists: "చెక్‌లిస్ట్‌లు",
    emergency: "అత్యవసరం",
    reminders: "రిమైండర్లు",
    lifeGraph: "జీవిత గ్రాఫ్",
    settings: "సెట్టింగ్స్",
    home: "హోమ్",
    docs: "డాక్స్",
    share: "షేర్",
    more: "మరిన్ని",
    navOverview: "అవలోకనం",
    navVault: "నా వాల్ట్",
    navSharing: "షేరింగ్ & యాక్సెస్",
    navLife: "జీవితం",
    welcomeBack: "తిరిగి స్వాగతం, {name}!",
    addDocument: "పత్రం జోడించండి",
    addFamilyMember: "కుటుంబ సభ్యుని జోడించండి",
    recentDocuments: "ఇటీవలి పత్రాలు",
    pendingRequests: "{count} pending request{plural}",
    upcomingRemindersTitle: "రాబోయే రిమైండర్లు",
    settingsTitle: "సెట్టింగ్స్ & ప్రాధాన్యతలు",
    appearanceTheme: "Appearance & Theme",
    language: "భాష",
    languageDescription: "మీకు ఇష్టమైన భాష ఎంచుకోండి",
    themeMode: "Theme Mode",
    themeModeDescription: "Light, dark, లేదా system automatic ఎంచుకోండి",
    light: "Light",
    dark: "Dark",
    auto: "Auto",
    elderMode: "Elder/Simple Mode",
    elderDescription: "పెద్ద text, simplified actions, reduced visual complexity",
    identity: "Identity",
    health: "Health",
    intelligence: "Intelligence",
    risk: "Risk",
    selectLanguage: "భాష ఎంచుకోండి",
  },
};

const LanguageContext = createContext();

function normalizeLanguage(value) {
  if (!value) return "en";
  if (translations[value]) return value;
  return legacyLanguageMap[value] || "en";
}

function interpolate(template, values = {}) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => normalizeLanguage(localStorage.getItem("language")));

  useEffect(() => {
    localStorage.setItem("language", language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      languages,
      setLanguage: (nextLanguage) => setLanguageState(normalizeLanguage(nextLanguage)),
      t: (key, values) => interpolate(translations[language]?.[key] || translations.en[key] || key, values),
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

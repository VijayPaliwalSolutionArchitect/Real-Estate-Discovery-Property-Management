"use client";

import * as React from "react";

export type LocaleCode = "en" | "hi" | "ar" | "es";
export type CurrencyCode = "INR" | "AED" | "USD" | "GBP";

const DICTIONARY: Record<LocaleCode, Record<string, string>> = {
  en: {
    brand: "PropSphere AI",
    nav_buy: "Buy",
    nav_rent: "Rent",
    nav_commercial: "Commercial",
    nav_projects: "Projects",
    nav_deals: "Deals",
    nav_pms: "PMS",
    nav_owner: "Owner",
    nav_society: "Society",
    nav_admin: "Admin",
    nav_login: "Sign In",
    nav_post: "Post Property",
    hero_badge: "Trust-First Global Real Estate & PMS · RERA / DPDP / Fair-Housing Safe",
    hero_title: "Verified properties, segregated client trust money, and AI-powered management.",
    hero_subtitle:
      "Explore 20+ audited residences, commercial suites, and plots across India, UAE, UK, and US. Zero fake duplicates, transparent carpet-area basis, and automated rent ledgers.",
    search_placeholder: "Search Indiranagar, Bandra, Dubai Marina, Canary Wharf, 3 BHK...",
    search_cta: "Search Properties",
    featured_heading: "Curated Bento Showcase",
    catalog_heading: "20 Verified & Audited Properties Ready to Review",
    trust_strip: "Every verified badge is evidence-backed and auto-expires if availability is not re-confirmed.",
  },
  hi: {
    brand: "PropSphere AI",
    nav_buy: "खरीदें",
    nav_rent: "किराया",
    nav_commercial: "कमर्शियल",
    nav_projects: "प्रोजेक्ट्स",
    nav_deals: "डील्स",
    nav_pms: "पीएमएस",
    nav_owner: "ओनर",
    nav_society: "सोसाइटी",
    nav_admin: "एडमिन",
    nav_login: "लॉग इन",
    nav_post: "प्रॉपर्टी पोस्ट करें",
    hero_badge: "विश्वसनीय रियल एस्टेट और पीएमएस · RERA / DPDP सुरक्षित",
    hero_title: "सत्यापित प्रॉपर्टी, सुरक्षित ट्रस्ट अकाउंट और एआई प्रॉपर्टी मैनेजमेंट।",
    hero_subtitle:
      "भारत, यूएई, यूके और यूएस में 20+ सत्यापित घर, ऑफिस और प्लॉट देखें। पारदर्शी कार्पेट एरिया और ऑटोमेटेड रेंट लेजर के साथ।",
    search_placeholder: "इंदिरानगर, बांद्रा, गुरुग्राम, दुबई मरीना, 3 BHK खोजें...",
    search_cta: "प्रॉपर्टी खोजें",
    featured_heading: "प्रमुख प्रॉपर्टी शोकेस",
    catalog_heading: "समीक्षा के लिए 20 सत्यापित प्रॉपर्टीज",
    trust_strip: "हर वेरिफाइड बैज दस्तावेज़ आधारित है और समय पर पुष्टि न होने पर स्वतः समाप्त हो जाता है।",
  },
  ar: {
    brand: "PropSphere AI",
    nav_buy: "شراء",
    nav_rent: "إيجار",
    nav_commercial: "تجاري",
    nav_projects: "مشاريع",
    nav_deals: "صفقات",
    nav_pms: "إدارة الأملاك",
    nav_owner: "المالك",
    nav_society: "المجمع",
    nav_admin: "الإدارة",
    nav_login: "تسجيل الدخول",
    nav_post: "أضف عقار",
    hero_badge: "منصة عقارية موثوقة عالمياً · امتثال كامل وإدارة مالية",
    hero_title: "عقارات موثقة، حسابات أمانة منفصلة، وإدارة ذكية بالذكاء الاصطناعي.",
    hero_subtitle:
      "استكشف أكثر من 20 عقاراً موثقاً في دبي والهند ولندن وأمريكا مع مساحة صافية شفافة وسجلات إيجار آلية.",
    search_placeholder: "ابحث عن دبي مارينا، بنغالور، مومباي، شقة...",
    search_cta: "ابحث عن عقار",
    featured_heading: "عقارات مختارة",
    catalog_heading: "20 عقاراً موثقاً جاهزاً للمراجعة",
    trust_strip: "كل شارة توثيق مدعومة بالأدلة وتنتهي صلاحيتها تلقائياً عند عدم التأكيد.",
  },
  es: {
    brand: "PropSphere AI",
    nav_buy: "Comprar",
    nav_rent: "Alquilar",
    nav_commercial: "Comercial",
    nav_projects: "Proyectos",
    nav_deals: "Ofertas",
    nav_pms: "PMS",
    nav_owner: "Propietario",
    nav_society: "Comunidad",
    nav_admin: "Admin",
    nav_login: "Iniciar Sesión",
    nav_post: "Publicar",
    hero_badge: "Plataforma Inmobiliaria & PMS Global · Cumplimiento Verificado",
    hero_title: "Propiedades verificadas, cuentas fiduciarias segregadas y gestión con IA.",
    hero_subtitle:
      "Explora más de 20 propiedades auditadas en India, Emiratos, Reino Unido y EE. UU. con área transparente y contabilidad automática.",
    search_placeholder: "Buscar Indiranagar, Dubai Marina, Austin, 3 BHK...",
    search_cta: "Buscar Propiedades",
    featured_heading: "Selección Bento Destacada",
    catalog_heading: "20 Propiedades Verificadas Listas para Revisar",
    trust_strip: "Cada insignia verificada está respaldada por evidencia y caduca si no se reconfirma.",
  },
};

interface LocaleContextValue {
  locale: LocaleCode;
  currency: CurrencyCode;
  setLocale: (l: LocaleCode) => void;
  setCurrency: (c: CurrencyCode) => void;
  t: (key: string) => string;
}

const LocaleContext = React.createContext<LocaleContextValue>({
  locale: "en",
  currency: "INR",
  setLocale: () => {},
  setCurrency: () => {},
  t: (k) => DICTIONARY.en[k] ?? k,
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = React.useState<LocaleCode>("en");
  const [currency, setCurrency] = React.useState<CurrencyCode>("INR");

  const t = React.useCallback(
    (key: string) => DICTIONARY[locale]?.[key] ?? DICTIONARY.en[key] ?? key,
    [locale]
  );

  return (
    <LocaleContext.Provider value={{ locale, currency, setLocale, setCurrency, t }}>
      <div dir={locale === "ar" ? "rtl" : "ltr"}>{children}</div>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return React.useContext(LocaleContext);
}

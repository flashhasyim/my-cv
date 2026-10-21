export const locales = ["en", "id"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const dictionary = {
  en: {
    summary: "Summary",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    projects: "Projects",
    languages: "Languages",
    interests: "Interests",
    present: "Present",
    downloadCv: "Download CV",
    visit: "Visit",
    description: "Personal CV website",
  },
  id: {
    summary: "Ringkasan",
    experience: "Pengalaman",
    education: "Pendidikan",
    skills: "Keahlian",
    projects: "Proyek",
    languages: "Bahasa",
    interests: "Minat",
    present: "Sekarang",
    downloadCv: "Unduh CV",
    visit: "Kunjungi",
    description: "Situs CV pribadi",
  },
} satisfies Record<Locale, Record<string, string>>;

import type { Locale } from "./i18n";

export type CvData = {
  profile: {
    name: string;
    titleEn: string;
    titleId: string;
    summaryEn: string;
    summaryId: string;
    location: string;
    phone: string | null;
    email: string | null;
    linkedin: string | null;
    github: string | null;
    interestsEn: string[];
    interestsId: string[];
    photoUrl: string | null;
    cvPdfEnUrl: string | null;
    cvPdfIdUrl: string | null;
  };
  experiences: {
    id: number;
    company: string;
    roleEn: string;
    roleId: string;
    startYear: number;
    endYear: number | null;
    bulletsEn: string[];
    bulletsId: string[];
  }[];
  educations: {
    id: number;
    institution: string;
    degreeEn: string;
    degreeId: string;
    startYear: number;
    endYear: number | null;
  }[];
  skillGroups: { id: number; nameEn: string; nameId: string; items: string[] }[];
  projects: {
    id: number;
    titleEn: string;
    titleId: string;
    bulletsEn: string[];
    bulletsId: string[];
    techs: string[];
    url: string | null;
    imageUrl: string | null;
    screenshotUrls: string[];
  }[];
  languages: { id: number; nameEn: string; nameId: string; levelEn: string; levelId: string }[];
};

// Di server, panggil NestJS langsung (bukan lewat Nginx). Data di-cache 60 detik.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

export async function getCv(): Promise<CvData> {
  const res = await fetch(`${API_URL}/api/cv`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`Gagal memuat data CV (${res.status})`);
  return res.json();
}

/** Ambil field bilingual: pick(item, "title", "id") -> item.titleId */
export function pick<T extends object, K extends string>(item: T, field: K, lang: Locale) {
  const key = `${field}${lang === "id" ? "Id" : "En"}`;
  return (item as Record<string, unknown>)[key] as T extends Record<`${K}En`, infer V> ? V : never;
}

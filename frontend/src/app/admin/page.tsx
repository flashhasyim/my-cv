"use client";

import { useEffect, useState } from "react";
import { ProfileEditor } from "@/components/admin/ProfileEditor";
import { ResourceEditor } from "@/components/admin/ResourceEditor";
import type { Field } from "@/components/admin/FormFields";
import { api, clearToken, getToken, setToken } from "@/lib/adminApi";

const str = (v: unknown) => String(v ?? "");

const tabs: {
  key: string;
  label: string;
  resource?: string;
  fields?: Field[];
  titleOf?: (r: Record<string, unknown>) => string;
}[] = [
  { key: "profile", label: "Profil" },
  {
    key: "experiences", label: "Pengalaman", resource: "experiences",
    titleOf: (r) => `${str(r.roleEn)} — ${str(r.company)}`,
    fields: [
      { name: "company", label: "Perusahaan", type: "text" },
      { name: "roleEn", label: "Posisi (EN)", type: "text" },
      { name: "roleId", label: "Posisi (ID)", type: "text" },
      { name: "startYear", label: "Tahun mulai", type: "number" },
      { name: "endYear", label: "Tahun selesai (kosong = sekarang)", type: "number", optional: true },
      { name: "bulletsEn", label: "Poin (EN)", type: "lines" },
      { name: "bulletsId", label: "Poin (ID)", type: "lines" },
      { name: "order", label: "Urutan (kecil tampil dulu)", type: "number" },
    ],
  },
  {
    key: "projects", label: "Proyek", resource: "projects",
    titleOf: (r) => str(r.titleEn),
    fields: [
      { name: "titleEn", label: "Judul (EN)", type: "text" },
      { name: "titleId", label: "Judul (ID)", type: "text" },
      { name: "bulletsEn", label: "Poin (EN)", type: "lines" },
      { name: "bulletsId", label: "Poin (ID)", type: "lines" },
      { name: "techs", label: "Teknologi", type: "list" },
      { name: "url", label: "URL", type: "text", optional: true },
      { name: "imageKey", label: "Gambar", type: "file", accept: "image/*", optional: true },
      { name: "screenshots", label: "Screenshot", type: "images", accept: "image/jpeg,image/png,image/webp" },
      { name: "order", label: "Urutan", type: "number" },
    ],
  },
  {
    key: "skills", label: "Keahlian", resource: "skill-groups",
    titleOf: (r) => str(r.nameEn),
    fields: [
      { name: "nameEn", label: "Grup (EN)", type: "text" },
      { name: "nameId", label: "Grup (ID)", type: "text" },
      { name: "items", label: "Item", type: "list" },
      { name: "order", label: "Urutan", type: "number" },
    ],
  },
  {
    key: "educations", label: "Pendidikan", resource: "educations",
    titleOf: (r) => `${str(r.degreeEn)} — ${str(r.institution)}`,
    fields: [
      { name: "institution", label: "Institusi", type: "text" },
      { name: "degreeEn", label: "Gelar (EN)", type: "text" },
      { name: "degreeId", label: "Gelar (ID)", type: "text" },
      { name: "startYear", label: "Tahun mulai", type: "number" },
      { name: "endYear", label: "Tahun selesai", type: "number", optional: true },
      { name: "order", label: "Urutan", type: "number" },
    ],
  },
  {
    key: "languages", label: "Bahasa", resource: "languages",
    titleOf: (r) => `${str(r.nameEn)} (${str(r.levelEn)})`,
    fields: [
      { name: "nameEn", label: "Bahasa (EN)", type: "text" },
      { name: "nameId", label: "Bahasa (ID)", type: "text" },
      { name: "levelEn", label: "Level (EN)", type: "text" },
      { name: "levelId", label: "Level (ID)", type: "text" },
      { name: "order", label: "Urutan", type: "number" },
    ],
  },
];

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { accessToken } = await api<{ accessToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(accessToken);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal");
    }
  }

  const cls = "w-full rounded border border-border bg-transparent px-3 py-2 text-sm";
  return (
    <form onSubmit={submit} className="mx-auto mt-24 grid w-full max-w-sm gap-4 px-6">
      <h1 className="text-2xl font-bold">Admin CV</h1>
      <input className={cls} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className={cls} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button className="rounded bg-accent px-3 py-2 text-sm text-white">Masuk</button>
    </form>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState("profile");

  useEffect(() => setAuthed(!!getToken()), []);
  if (authed === null) return null;
  if (!authed) return <Login onDone={() => setAuthed(true)} />;

  const current = tabs.find((t) => t.key === tab)!;
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin CV</h1>
        <button
          className="text-sm text-muted underline"
          onClick={() => { clearToken(); setAuthed(false); }}
        >
          Keluar
        </button>
      </div>
      <nav className="mt-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded px-3 py-1.5 text-sm ${t.key === tab ? "bg-accent text-white" : "border border-border"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="mt-6">
        {current.resource ? (
          // key memaksa state editor di-reset saat pindah tab
          <ResourceEditor key={current.key} resource={current.resource} fields={current.fields!} titleOf={current.titleOf!} />
        ) : (
          <ProfileEditor />
        )}
      </div>
    </main>
  );
}

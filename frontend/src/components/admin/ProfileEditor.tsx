"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Field, FormFields, Row, fromForm, toForm } from "./FormFields";

const fields: Field[] = [
  { name: "name", label: "Nama", type: "text" },
  { name: "titleEn", label: "Jabatan (EN)", type: "text" },
  { name: "titleId", label: "Jabatan (ID)", type: "text" },
  { name: "summaryEn", label: "Ringkasan (EN)", type: "textarea" },
  { name: "summaryId", label: "Ringkasan (ID)", type: "textarea" },
  { name: "location", label: "Lokasi", type: "text" },
  { name: "phone", label: "Telepon", type: "text", optional: true },
  { name: "email", label: "Email", type: "text", optional: true },
  { name: "linkedin", label: "LinkedIn URL", type: "text", optional: true },
  { name: "github", label: "GitHub URL", type: "text", optional: true },
  { name: "interestsEn", label: "Minat (EN)", type: "list" },
  { name: "interestsId", label: "Minat (ID)", type: "list" },
  { name: "photoKey", label: "Foto profil", type: "file", accept: "image/*", optional: true },
  { name: "cvPdfEnKey", label: "PDF CV (EN)", type: "file", accept: "application/pdf", optional: true },
  { name: "cvPdfIdKey", label: "PDF CV (ID)", type: "file", accept: "application/pdf", optional: true },
];

export function ProfileEditor() {
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api<Row | null>("/admin/profile")
      .then((row) => setForm(toForm(fields, row ?? {})))
      .catch((e) => setMsg(e.message));
  }, []);

  async function save() {
    try {
      await api("/admin/profile", { method: "PUT", body: JSON.stringify(fromForm(fields, form!)) });
      setMsg("Tersimpan ✓");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }

  if (!form) return <p className="text-sm text-muted">{msg || "Memuat…"}</p>;
  return (
    <div className="grid gap-5">
      <FormFields fields={fields} form={form} onChange={(k, v) => setForm((f) => ({ ...f!, [k]: v }))} />
      <div className="flex items-center gap-3">
        <button className="rounded bg-accent px-3 py-1.5 text-sm text-white" onClick={save}>Simpan</button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
    </div>
  );
}

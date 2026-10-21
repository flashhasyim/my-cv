"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/adminApi";

export type FieldType = "text" | "number" | "textarea" | "lines" | "list" | "file";
export type Field = {
  name: string;
  label: string;
  type: FieldType;
  accept?: string; // untuk type "file"
  optional?: boolean;
};

export type Row = Record<string, unknown>;

const inputCls =
  "w-full rounded border border-border bg-transparent px-3 py-2 text-sm outline-none focus:border-accent";

/** Nilai di form selalu string; konversi dilakukan saat load/save. */
export function toForm(fields: Field[], row: Row): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    const v = row[f.name];
    if (f.type === "lines") out[f.name] = Array.isArray(v) ? v.join("\n") : "";
    else if (f.type === "list") out[f.name] = Array.isArray(v) ? v.join(", ") : "";
    else out[f.name] = v == null ? "" : String(v);
  }
  return out;
}

export function fromForm(fields: Field[], form: Record<string, string>): Row {
  const out: Row = {};
  for (const f of fields) {
    const v = form[f.name] ?? "";
    if (f.type === "number") out[f.name] = v === "" ? (f.optional ? null : 0) : Number(v);
    else if (f.type === "lines") out[f.name] = v.split("\n").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "list") out[f.name] = v.split(",").map((s) => s.trim()).filter(Boolean);
    else out[f.name] = v === "" && f.optional ? null : v;
  }
  return out;
}

export function FormFields({
  fields,
  form,
  onChange,
}: {
  fields: Field[];
  form: Record<string, string>;
  onChange: (name: string, value: string) => void;
}) {
  return (
    <div className="grid gap-4">
      {fields.map((f) => (
        <label key={f.name} className="grid gap-1 text-sm">
          <span className="font-medium">
            {f.label}
            {f.type === "lines" && <span className="ml-2 font-normal text-muted">(satu baris per poin)</span>}
            {f.type === "list" && <span className="ml-2 font-normal text-muted">(pisahkan dengan koma)</span>}
          </span>
          {f.type === "textarea" || f.type === "lines" ? (
            <textarea
              className={inputCls}
              rows={f.type === "lines" ? 6 : 5}
              value={form[f.name] ?? ""}
              onChange={(e) => onChange(f.name, e.target.value)}
            />
          ) : f.type === "file" ? (
            <FileInput
              accept={f.accept}
              value={form[f.name] ?? ""}
              onChange={(key) => onChange(f.name, key)}
            />
          ) : (
            <input
              className={inputCls}
              type={f.type === "number" ? "number" : "text"}
              value={form[f.name] ?? ""}
              onChange={(e) => onChange(f.name, e.target.value)}
            />
          )}
        </label>
      ))}
    </div>
  );
}

function FileInput({
  accept,
  value,
  onChange,
}: {
  accept?: string;
  value: string;
  onChange: (key: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPick(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload gagal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-1">
      <input
        type="file"
        accept={accept}
        disabled={busy}
        onChange={(e) => onPick(e.target.files?.[0])}
        className="text-sm"
      />
      <span className="text-xs text-muted">
        {busy ? "Mengunggah…" : value ? `Tersimpan: ${value}` : "Belum ada file"}
        {value && !busy && (
          <button type="button" className="ml-2 text-accent underline" onClick={() => onChange("")}>
            hapus
          </button>
        )}
      </span>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}

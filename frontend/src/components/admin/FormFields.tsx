"use client";

import { useState } from "react";
import { previewUrl, uploadFile } from "@/lib/adminApi";

export type FieldType = "text" | "number" | "textarea" | "lines" | "list" | "file" | "images";
export type Field = {
  name: string;
  label: string;
  type: FieldType;
  accept?: string; // untuk type "file" dan "images"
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
    if (f.type === "lines" || f.type === "images") out[f.name] = Array.isArray(v) ? v.join("\n") : "";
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
    else if (f.type === "lines" || f.type === "images") out[f.name] = v.split("\n").map((s) => s.trim()).filter(Boolean);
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
      {fields.map((f) => f.type === "images" ? (
        // Bukan <label>: klik pada pratinjau tidak boleh membuka pemilih file.
        <div key={f.name} className="grid gap-1 text-sm">
          <span className="font-medium">{f.label}</span>
          <ImagesInput
            label={f.label}
            accept={f.accept}
            value={form[f.name] ?? ""}
            onChange={(keys) => onChange(f.name, keys)}
          />
        </div>
      ) : (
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

/** Banyak gambar; nilai form = satu key per baris, urutannya = urutan tampil. */
function ImagesInput({
  label,
  accept,
  value,
  onChange,
}: {
  label: string;
  accept?: string;
  value: string;
  onChange: (keys: string) => void;
}) {
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const keys = value.split("\n").filter(Boolean);
  const busy = progress !== "";
  const set = (next: string[]) => onChange(next.join("\n"));

  async function onPick(files: File[]) {
    setError("");
    const next = [...keys];
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Mengunggah ${i + 1}/${files.length}…`);
      try {
        next.push(await uploadFile(file));
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : "Upload gagal"}`);
      }
    }
    set(next);
    setProgress("");
    setError(failed.join("; "));
  }

  function move(from: number, to: number) {
    const next = [...keys];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
  }

  const btn = "rounded border border-border px-2 py-0.5 text-xs disabled:opacity-30";
  return (
    <div className="grid gap-2">
      {keys.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {keys.map((key, i) => (
            <li key={key} className="grid gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl(key)}
                alt={`${label} ${i + 1}`}
                className="aspect-video w-full rounded border border-border object-cover object-top"
              />
              <span className="flex gap-1">
                <button type="button" className={btn} aria-label={`Geser gambar ${i + 1} ke kiri`} disabled={busy || i === 0} onClick={() => move(i, i - 1)}>←</button>
                <button type="button" className={btn} aria-label={`Geser gambar ${i + 1} ke kanan`} disabled={busy || i === keys.length - 1} onClick={() => move(i, i + 1)}>→</button>
                <button type="button" className={`${btn} ml-auto text-red-500`} aria-label={`Hapus gambar ${i + 1}`} disabled={busy} onClick={() => set(keys.filter((_, j) => j !== i))}>Hapus</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <input
        type="file"
        multiple
        accept={accept}
        aria-label={`Tambah ${label}`}
        disabled={busy}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ""; // supaya file yang sama bisa dipilih lagi
          if (files.length) void onPick(files);
        }}
        className="text-sm"
      />
      <span className="text-xs text-muted">
        {progress || "Bisa pilih beberapa gambar (JPG, PNG, WebP). Klik Simpan setelah selesai."}
      </span>
      {error && <span className="text-xs text-red-500">{error}</span>}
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

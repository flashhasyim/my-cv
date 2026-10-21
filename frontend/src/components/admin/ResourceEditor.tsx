"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Field, FormFields, Row, fromForm, toForm } from "./FormFields";

const btn = "rounded px-3 py-1.5 text-sm";

/** CRUD untuk resource berdaftar (experiences, projects, dst). */
export function ResourceEditor({
  resource,
  fields,
  titleOf,
}: {
  resource: string;
  fields: Field[];
  titleOf: (row: Row) => string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setRows(await api<Row[]>(`/admin/${resource}`));
  }, [resource]);

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [load]);

  function open(row?: Row) {
    setEditing(row ? (row.id as number) : "new");
    setForm(toForm(fields, row ?? {}));
    setMsg("");
  }

  async function save() {
    try {
      const body = JSON.stringify(fromForm(fields, form));
      if (editing === "new") await api(`/admin/${resource}`, { method: "POST", body });
      else await api(`/admin/${resource}/${editing}`, { method: "PUT", body });
      setEditing(null);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }

  async function remove(row: Row) {
    if (!confirm(`Hapus "${titleOf(row)}"?`)) return;
    try {
      await api(`/admin/${resource}/${row.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal menghapus");
    }
  }

  if (editing !== null) {
    return (
      <div className="grid gap-5">
        <FormFields fields={fields} form={form} onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))} />
        <div className="flex items-center gap-3">
          <button className={`${btn} bg-accent text-white`} onClick={save}>Simpan</button>
          <button className={`${btn} border border-border`} onClick={() => setEditing(null)}>Batal</button>
          {msg && <span className="text-sm text-red-500">{msg}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div>
        <button className={`${btn} bg-accent text-white`} onClick={() => open()}>+ Tambah</button>
        {msg && <span className="ml-3 text-sm text-red-500">{msg}</span>}
      </div>
      <ul className="divide-y divide-border rounded border border-border">
        {rows.length === 0 && <li className="p-3 text-sm text-muted">Belum ada data.</li>}
        {rows.map((row) => (
          <li key={row.id as number} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span>{titleOf(row)}</span>
            <span className="flex gap-2">
              <button className={`${btn} border border-border`} onClick={() => open(row)}>Edit</button>
              <button className={`${btn} border border-red-500/50 text-red-500`} onClick={() => remove(row)}>Hapus</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

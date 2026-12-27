"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Banner, ConfirmSheet } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { digitsOnly, formatPhone } from "@/lib/format";
import type { Client } from "@/lib/types";

export function ClientForm({
  mode,
  client,
  backHref,
  backLabel,
}: {
  mode: "create" | "edit";
  client?: Client;
  backHref: string;
  backLabel: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const retorno = params.get("retorno");
  const leaveHref = retorno || backHref;
  const leaveLabel = retorno?.startsWith("/horarios/novo")
    ? "Novo horário"
    : retorno?.startsWith("/horarios/")
      ? "Editar horário"
      : backLabel;
  const [name, setName] = useState(client?.name ?? "");
  const [phone, setPhone] = useState(client?.phone ? formatPhone(client.phone) : "");
  const [notes, setNotes] = useState(client?.notes ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const dirty = useMemo(() => {
    if (mode === "create") return Boolean(name || phone || notes);
    return name !== (client?.name ?? "") || digitsOnly(phone) !== (client?.phone ?? "") || notes !== (client?.notes ?? "");
  }, [mode, name, phone, notes, client]);

  const goBack = () => {
    if (dirty) setConfirm(true);
    else router.push(leaveHref);
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setFieldError("Preencha Nome.");
      return;
    }
    setSaving(true);
    setBanner(null);
    setFieldError(null);
    try {
      const payload = { name: name.trim(), phone: digitsOnly(phone), notes };
      const data =
        mode === "create"
          ? await api<{ client: Client }>("/api/clients", { method: "POST", body: JSON.stringify(payload) })
          : await api<{ client: Client }>(`/api/clients/${client?.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            });
      if (retorno) {
        const url = new URL(retorno, window.location.origin);
        url.searchParams.set("cliente", data.client.id);
        router.push(`${url.pathname}${url.search}`);
      } else {
        router.push(`/clientes/${data.client.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.field === "name") setFieldError(err.message);
      else setBanner(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="header stack-header">
        <button type="button" className="btn ghost" onClick={goBack}>
          ‹ {leaveLabel}
        </button>
        <div className="center">{mode === "create" ? "Nova cliente" : "Editar cliente"}</div>
        <div />
      </header>
      <main className="page stack">
        {banner ? <Banner message={banner} /> : null}
        <form onSubmit={onSubmit}>
          <div className={`field ${fieldError ? "error" : ""}`}>
            <label className="label" htmlFor="nome">
              Nome
            </label>
            <input id="nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            {fieldError ? <div className="error-text">{fieldError}</div> : null}
          </div>
          <div className="field">
            <label className="label" htmlFor="telefone">
              Telefone
            </label>
            <input
              id="telefone"
              type="tel"
              placeholder="(11) 98765-4321"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="notas">
              Notas
            </label>
            <textarea id="notas" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
          </div>
          <div className="sticky-save">
            <button className="btn primary" type="submit" disabled={saving}>
              {saving ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </form>
      </main>
      {confirm ? (
        <ConfirmSheet
          title="Descartar alterações?"
          confirmLabel="Descartar"
          dismissLabel="Continuar editando"
          onConfirm={() => router.push(leaveHref)}
          onDismiss={() => setConfirm(false)}
        />
      ) : null}
    </>
  );
}

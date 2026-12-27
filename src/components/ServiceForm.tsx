"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Banner, ConfirmSheet } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { parsePriceToCents } from "@/lib/format";
import { safeReturnPath } from "@/lib/return-path";
import type { Service } from "@/lib/types";

export function ServiceForm({
  mode,
  service,
}: {
  mode: "create" | "edit";
  service?: Service;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const retorno = safeReturnPath(params.get("retorno"), "");
  const leaveHref = retorno || "/servicos";
  const leaveLabel = retorno.startsWith("/horarios/novo")
    ? "Novo horário"
    : retorno.startsWith("/horarios/")
      ? "Editar horário"
      : "Serviços";
  const [name, setName] = useState(service?.name ?? "");
  const [duration, setDuration] = useState(service ? String(service.durationMinutes) : "");
  const [price, setPrice] = useState(
    service ? (service.priceCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "",
  );
  const [errors, setErrors] = useState<{ name?: string; duration?: string; price?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const dirty = useMemo(() => {
    if (mode === "create") return Boolean(name || duration || price);
    const originalPrice = service
      ? (service.priceCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })
      : "";
    return name !== (service?.name ?? "") || duration !== String(service?.durationMinutes ?? "") || price !== originalPrice;
  }, [mode, name, duration, price, service]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Preencha Nome.";
    const durationMinutes = Number(duration);
    if (!duration.trim()) next.duration = "Preencha Duração.";
    else if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      next.duration = "Duração em minutos, maior que zero.";
    } else if (durationMinutes < 5 || durationMinutes > 480 || durationMinutes % 5 !== 0) {
      next.duration = "Duração em minutos, maior que zero.";
    }
    if (!price.trim()) next.price = "Preencha Preço.";
    const priceCents = parsePriceToCents(price);
    if (price.trim() && priceCents === null) next.price = "Preço inválido.";
    setErrors(next);
    if (Object.keys(next).length > 0 || priceCents === null) return;

    setSaving(true);
    setBanner(null);
    try {
      const payload = { name: name.trim(), durationMinutes, priceCents };
      if (mode === "create") {
        await api("/api/services", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await api(`/api/services/${service?.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      }
      router.push(leaveHref);
    } catch (err) {
      if (err instanceof ApiError && err.field === "name") setErrors({ name: err.message });
      else if (err instanceof ApiError && err.field === "duration") setErrors({ duration: err.message });
      else if (err instanceof ApiError && err.field === "price") setErrors({ price: err.message });
      else setBanner(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="header stack-header">
        <button
          type="button"
          className="btn ghost"
          onClick={() => (dirty ? setConfirm(true) : router.push(leaveHref))}
        >
          ‹ {leaveLabel}
        </button>
        <div className="center">{mode === "create" ? "Novo serviço" : "Editar serviço"}</div>
        <div />
      </header>
      <main className="page stack">
        {banner ? <Banner message={banner} /> : null}
        <form onSubmit={onSubmit}>
          <div className={`field ${errors.name ? "error" : ""}`}>
            <label className="label" htmlFor="nome">
              Nome
            </label>
            <input id="nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            {errors.name ? <div className="error-text">{errors.name}</div> : null}
          </div>
          <div className={`field ${errors.duration ? "error" : ""}`}>
            <label className="label" htmlFor="duracao">
              Duração (min)
            </label>
            <input
              id="duracao"
              inputMode="numeric"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
            <div className="helper">Múltiplo de 5.</div>
            {errors.duration ? <div className="error-text">{errors.duration}</div> : null}
          </div>
          <div className={`field ${errors.price ? "error" : ""}`}>
            <label className="label" htmlFor="preco">
              Preço (R$)
            </label>
            <input id="preco" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
            {errors.price ? <div className="error-text">{errors.price}</div> : null}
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

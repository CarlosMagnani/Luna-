"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Banner, ConfirmSheet, EmptyState, Skeletons } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { fold, formatDuration, formatPrice } from "@/lib/format";
import { clockOf, clockStart, defaultStart, isoDateOf, todayIsoDate } from "@/lib/time";
import type { Appointment, Client, Service } from "@/lib/types";

function hhmm(value: string): string {
  const match = value.trim().match(/^(\d{2}:\d{2})/);
  return match ? match[1] : value;
}

export function AppointmentForm({
  mode,
  appointment,
  initialDate,
  initialStart,
  initialClientId,
  initialServiceId,
  backHref,
  backLabel,
}: {
  mode: "create" | "edit";
  appointment?: Appointment;
  initialDate?: string;
  initialStart?: string;
  initialClientId?: string;
  initialServiceId?: string;
  backHref: string;
  backLabel: string;
}) {
  const router = useRouter();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [services, setServices] = useState<Service[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clientId, setClientId] = useState(initialClientId ?? appointment?.clientId ?? "");
  const [serviceId, setServiceId] = useState(initialServiceId ?? appointment?.serviceId ?? "");
  const [date, setDate] = useState(
    initialDate || (appointment ? isoDateOf(appointment.startsAt) : todayIsoDate()),
  );
  const initialStartValue = hhmm(
    initialStart || (appointment ? clockOf(appointment.startsAt) : defaultStart(initialDate || todayIsoDate())),
  );
  const [start, setStart] = useState(initialStartValue);
  const [picker, setPicker] = useState<"client" | "service" | null>(null);
  const [query, setQuery] = useState("");
  const [errors, setErrors] = useState<{ client?: string; service?: string; date?: string; start?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    Promise.all([api<{ clients: Client[] }>("/api/clients"), api<{ services: Service[] }>("/api/services")])
      .then(([c, s]) => {
        setClients(c.clients);
        setServices(s.services);
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo."));
  }, []);

  const selectedClient = clients?.find((c) => c.id === clientId);
  const selectedService = services?.find((s) => s.id === serviceId);
  const previewDuration =
    mode === "edit" && appointment && serviceId === appointment.serviceId
      ? appointment.durationMinutes
      : selectedService?.durationMinutes;
  const previewPrice =
    mode === "edit" && appointment && serviceId === appointment.serviceId
      ? appointment.priceCents
      : selectedService?.priceCents;

  const dirty = useMemo(() => {
    if (mode === "create") {
      return Boolean(
        clientId !== (initialClientId ?? "") ||
          serviceId !== (initialServiceId ?? "") ||
          date !== (initialDate || todayIsoDate()) ||
          hhmm(start) !== initialStartValue,
      );
    }
    if (!appointment) return false;
    return (
      clientId !== appointment.clientId ||
      serviceId !== appointment.serviceId ||
      date !== isoDateOf(appointment.startsAt) ||
      start !== clockOf(appointment.startsAt)
    );
  }, [mode, clientId, serviceId, date, start, appointment, initialClientId, initialServiceId, initialDate, initialStartValue]);

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    const q = fold(query.trim());
    if (!q) return clients;
    const digits = query.replace(/\D/g, "");
    return clients.filter((c) => fold(c.name).includes(q) || (digits.length > 0 && c.phone.includes(digits)));
  }, [clients, query]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!clientId) next.client = "Preencha Cliente.";
    if (!serviceId) next.service = "Preencha Serviço.";
    if (!date) next.date = "Preencha Data.";
    const startValue = clockStart(start);
    if (!start) next.start = "Preencha Início.";
    else if (!startValue) next.start = "Preencha Início.";
    setErrors(next);
    if (Object.keys(next).length || !startValue) return;
    setSaving(true);
    setBanner(null);
    try {
      const payload = { clientId, serviceId, date, start: startValue };
      if (mode === "create") {
        await api("/api/appointments", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await api(`/api/appointments/${appointment?.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      }
      router.push(date === todayIsoDate() ? "/" : `/?data=${date}`);
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message } as typeof errors);
      } else {
        setBanner(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function cancelVisit() {
    if (!appointment) return;
    setSaving(true);
    try {
      await api(`/api/appointments/${appointment.id}/cancel`, { method: "POST" });
      const day = isoDateOf(appointment.startsAt);
      router.push(day === todayIsoDate() ? "/" : `/?data=${day}`);
    } catch (err) {
      setBanner(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
      setConfirmCancel(false);
    } finally {
      setSaving(false);
    }
  }

  const bookingQuery = new URLSearchParams({ data: date, inicio: hhmm(start) });
  if (clientId) bookingQuery.set("cliente", clientId);
  if (serviceId) bookingQuery.set("servico", serviceId);
  const retorno =
    mode === "edit" && appointment
      ? `/horarios/${appointment.id}?${bookingQuery.toString()}`
      : `/horarios/novo?${bookingQuery.toString()}`;
  const firstRunReturn = `/horarios/novo?${bookingQuery.toString()}`;

  if (loadError) {
    return (
      <main className="page">
        <Banner message={loadError} />
      </main>
    );
  }
  if (!clients || !services) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  if (mode === "create" && clients.length === 0) {
    return (
      <>
        <header className="header stack-header">
          <Link className="btn ghost" href={backHref}>
            ‹ {backLabel}
          </Link>
          <div className="center">Novo horário</div>
          <div />
        </header>
        <main className="page stack">
          <EmptyState
            title="Cadastre uma cliente primeiro"
            actionHref={`/clientes/nova?retorno=${encodeURIComponent(firstRunReturn)}`}
            actionLabel="Nova cliente"
          />
        </main>
      </>
    );
  }
  if (mode === "create" && services.length === 0) {
    return (
      <>
        <header className="header stack-header">
          <Link className="btn ghost" href={backHref}>
            ‹ {backLabel}
          </Link>
          <div className="center">Novo horário</div>
          <div />
        </header>
        <main className="page stack">
          <EmptyState
            title="Cadastre um serviço primeiro"
            actionHref={`/servicos/novo?retorno=${encodeURIComponent(firstRunReturn)}`}
            actionLabel="Novo serviço"
          />
        </main>
      </>
    );
  }

  return (
    <>
      <header className="header stack-header">
        <button type="button" className="btn ghost" onClick={() => (dirty ? setConfirmDiscard(true) : router.push(backHref))}>
          ‹ {backLabel}
        </button>
        <div className="center">{mode === "create" ? "Novo horário" : "Editar horário"}</div>
        <div />
      </header>
      <main className="page stack">
        {banner ? <Banner message={banner} /> : null}
        <form onSubmit={onSubmit}>
          <div className={`field ${errors.client ? "error" : ""}`}>
            <label className="label">Cliente</label>
            <button type="button" className="picker-field" onClick={() => setPicker("client")}>
              {selectedClient?.name || "Escolher cliente"}
            </button>
            {errors.client ? <div className="error-text">{errors.client}</div> : null}
          </div>
          <div className={`field ${errors.service ? "error" : ""}`}>
            <label className="label">Serviço</label>
            <button type="button" className="picker-field" onClick={() => setPicker("service")}>
              {selectedService?.name || "Escolher serviço"}
            </button>
            {errors.service ? <div className="error-text">{errors.service}</div> : null}
          </div>
          {previewDuration != null && previewPrice != null ? (
            <p className="meta preview">
              {formatDuration(previewDuration)} · {formatPrice(previewPrice)}
            </p>
          ) : null}
          <div className={`field ${errors.date ? "error" : ""}`}>
            <label className="label" htmlFor="data">
              Data
            </label>
            <input id="data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            {errors.date ? <div className="error-text">{errors.date}</div> : null}
          </div>
          <div className={`field ${errors.start ? "error" : ""}`}>
            <label className="label" htmlFor="inicio">
              Início
            </label>
            <input
              id="inicio"
              type="time"
              step={900}
              value={hhmm(start)}
              onChange={(e) => setStart(hhmm(e.target.value))}
            />
            {errors.start ? <div className="error-text">{errors.start}</div> : null}
          </div>
          <div className="sticky-save">
            <button className="btn primary" type="submit" disabled={saving}>
              {saving ? "Salvando…" : "Salvar"}
            </button>
            {mode === "edit" ? (
              <button type="button" className="btn danger" onClick={() => setConfirmCancel(true)}>
                Cancelar horário
              </button>
            ) : null}
          </div>
        </form>
      </main>
      {picker === "client" ? (
        <div className="picker">
          <header className="header stack-header">
            <button type="button" className="btn ghost" onClick={() => setPicker(null)}>
              ‹ Voltar
            </button>
            <div className="center">Escolher cliente</div>
            <div />
          </header>
          <div className="page stack">
            <Link className="btn secondary" href={`/clientes/nova?retorno=${encodeURIComponent(retorno)}`}>
              Nova cliente
            </Link>
            <div className="field" style={{ marginTop: 16 }}>
              <input
                type="search"
                placeholder="Buscar cliente"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="list">
              {filteredClients.map((client) => (
                <button
                  type="button"
                  className="row"
                  key={client.id}
                  onClick={() => {
                    setClientId(client.id);
                    setPicker(null);
                  }}
                >
                  <span className="name">{client.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {picker === "service" ? (
        <div className="picker">
          <header className="header stack-header">
            <button type="button" className="btn ghost" onClick={() => setPicker(null)}>
              ‹ Voltar
            </button>
            <div className="center">Escolher serviço</div>
            <div />
          </header>
          <div className="page stack">
            <div className="list">
              {services.map((service) => (
                <button
                  type="button"
                  className="row"
                  key={service.id}
                  onClick={() => {
                    setServiceId(service.id);
                    setPicker(null);
                  }}
                >
                  <span className="name">{service.name}</span>
                  <span className="side">
                    {formatDuration(service.durationMinutes)} · {formatPrice(service.priceCents)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {confirmDiscard ? (
        <ConfirmSheet
          title="Descartar alterações?"
          confirmLabel="Descartar"
          dismissLabel="Continuar editando"
          onConfirm={() => router.push(backHref)}
          onDismiss={() => setConfirmDiscard(false)}
        />
      ) : null}
      {confirmCancel && appointment && selectedClient ? (
        <ConfirmSheet
          title={`Cancelar o horário de ${selectedClient.name} às ${clockOf(appointment.startsAt)}?`}
          confirmLabel="Cancelar horário"
          dismissLabel="Manter"
          onConfirm={() => void cancelVisit()}
          onDismiss={() => setConfirmCancel(false)}
        />
      ) : null}
    </>
  );
}

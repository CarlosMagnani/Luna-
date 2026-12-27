"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Banner, EmptyState, SessionExpired, Skeletons, StackHeader, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import { clockOf, isoDateOf } from "@/lib/time";
import type { Client, ClientVisit } from "@/lib/types";

export default function ClientePage() {
  const { id } = useParams<{ id: string }>();
  const { ready, expired } = useSessionGuard();
  const [client, setClient] = useState<Client | null>(null);
  const [visits, setVisits] = useState<ClientVisit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api<{ client: Client; visits: ClientVisit[] }>(`/api/clients/${id}`);
      setClient(data.client);
      setVisits(data.visits);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setMissing(true);
      else setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo.");
    }
  }, [id]);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  const now = Date.now();
  const upcoming = useMemo(
    () =>
      visits
        .filter((v) => v.status === "scheduled" && new Date(v.startsAt).getTime() >= now)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [visits, now],
  );
  const past = useMemo(
    () =>
      visits
        .filter((v) => v.status === "cancelled" || new Date(v.startsAt).getTime() < now)
        .sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
    [visits, now],
  );

  if (expired) return <SessionExpired />;
  if (missing) {
    return (
      <main className="page plain">
        <p>Página não encontrada.</p>
        <Link href="/">Voltar ao dia</Link>
      </main>
    );
  }

  return (
    <>
      <StackHeader
        backHref="/clientes"
        backLabel="Clientes"
        title=""
        action={
          client ? (
            <Link className="btn ghost" href={`/clientes/${client.id}/editar`}>
              Editar
            </Link>
          ) : null
        }
      />
      <main className="page stack">
        {error ? <Banner message={error} onRetry={() => void load()} /> : null}
        {!ready || !client ? (
          <Skeletons />
        ) : (
          <>
            <h1 className="title">{client.name}</h1>
            {client.phone ? (
              <a className="phone-link" href={`tel:${client.phone}`}>
                {formatPhone(client.phone)}
              </a>
            ) : (
              <p className="meta">Sem telefone</p>
            )}
            <p className="label" style={{ marginTop: 16 }}>
              Notas
            </p>
            <p className={`notes ${client.notes ? "" : "meta"}`}>{client.notes || "Sem notas"}</p>
            <Link className="btn primary" href={`/horarios/novo?cliente=${client.id}`}>
              Marcar horário
            </Link>
            {visits.length === 0 ? (
              <EmptyState
                title="Nenhum horário ainda"
                body="Marque o primeiro atendimento desta cliente."
                actionHref={`/horarios/novo?cliente=${client.id}`}
                actionLabel="Marcar horário"
              />
            ) : (
              <>
                {upcoming.length > 0 ? (
                  <>
                    <h2 className="section-title">Próximos</h2>
                    <div className="list">
                      {upcoming.map((visit) => (
                        <Link className="row" href={`/horarios/${visit.id}`} key={visit.id}>
                          <span className="name">
                            {isoDateOf(visit.startsAt).slice(8, 10)}/{isoDateOf(visit.startsAt).slice(5, 7)} ·{" "}
                            {clockOf(visit.startsAt)}
                          </span>
                          <span className="side">{visit.serviceName}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : null}
                {past.length > 0 ? (
                  <>
                    <h2 className="section-title">Anteriores</h2>
                    <div className="list">
                      {past.map((visit) =>
                        visit.status === "cancelled" ? (
                          <div className="row muted" key={visit.id}>
                            <span className="name">
                              {isoDateOf(visit.startsAt).slice(8, 10)}/{isoDateOf(visit.startsAt).slice(5, 7)} ·{" "}
                              {clockOf(visit.startsAt)}
                            </span>
                            <span className="side">Cancelado</span>
                          </div>
                        ) : (
                          <Link className="row" href={`/horarios/${visit.id}`} key={visit.id}>
                            <span className="name">
                              {isoDateOf(visit.startsAt).slice(8, 10)}/{isoDateOf(visit.startsAt).slice(5, 7)} ·{" "}
                              {clockOf(visit.startsAt)}
                            </span>
                            <span className="side">{visit.serviceName}</span>
                          </Link>
                        ),
                      )}
                    </div>
                  </>
                ) : null}
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}

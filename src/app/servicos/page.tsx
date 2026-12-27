"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Banner, BottomNav, EmptyState, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

export default function ServicosPage() {
  const { ready, expired } = useSessionGuard();
  const [services, setServices] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api<{ services: Service[] }>("/api/services");
      setServices(data.services);
    } catch (err) {
      setServices(null);
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo.");
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  if (expired) return <SessionExpired />;

  return (
    <>
      <main className="page">
        <h1 className="title">Serviços</h1>
        {error ? <Banner message={error} onRetry={() => void load()} /> : null}
        {!ready || (services === null && !error) ? (
          <Skeletons />
        ) : services === null ? null : services.length === 0 ? (
          <EmptyState
            title="Nenhum serviço ainda"
            body="Cadastre duração e preço antes de marcar horários."
            actionHref="/servicos/novo"
            actionLabel="Novo serviço"
          />
        ) : (
          <div className="list">
            {services.map((service) => (
              <Link className="row" href={`/servicos/${service.id}`} key={service.id}>
                <span className="name">{service.name}</span>
                <span className="side">
                  {formatDuration(service.durationMinutes)} · {formatPrice(service.priceCents)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </main>
      <div className="fixed-action">
        <Link className="btn primary" href="/servicos/novo">
          Novo serviço
        </Link>
      </div>
      <BottomNav />
    </>
  );
}

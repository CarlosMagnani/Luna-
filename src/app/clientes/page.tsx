"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Banner, BottomNav, EmptyState, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { digitsOnly, fold, formatPhone } from "@/lib/format";
import type { Client } from "@/lib/types";

export default function ClientesPage() {
  const { ready, expired } = useSessionGuard();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api<{ clients: Client[] }>("/api/clients");
      setClients(data.clients);
    } catch (err) {
      setClients(null);
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo.");
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  const filtered = useMemo(() => {
    if (!clients) return [];
    const q = fold(query.trim());
    const digits = digitsOnly(query);
    if (!q && !digits) return clients;
    return clients.filter((client) => {
      const nameHit = fold(client.name).includes(q);
      const phoneHit = digits.length > 0 && client.phone.includes(digits);
      return nameHit || phoneHit;
    });
  }, [clients, query]);

  if (expired) return <SessionExpired />;

  return (
    <>
      <main className="page">
        <h1 className="title">Clientes</h1>
        {error ? <Banner message={error} onRetry={() => void load()} /> : null}
        <div className="field">
          <input
            type="search"
            placeholder="Buscar cliente"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar cliente"
          />
        </div>
        {!ready || (clients === null && !error) ? (
          <Skeletons />
        ) : clients === null ? null : clients.length === 0 ? (
          <EmptyState
            title="Nenhuma cliente ainda"
            body="Cadastre a primeira para marcar horários."
            actionHref="/clientes/nova"
            actionLabel="Nova cliente"
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="Nada encontrado" body="Tente outro nome ou telefone." />
        ) : (
          <div className="list">
            {filtered.map((client) => (
              <Link className="row" href={`/clientes/${client.id}`} key={client.id}>
                <span className="name">{client.name}</span>
                <span className="side">{client.phone ? formatPhone(client.phone) : "Sem telefone"}</span>
              </Link>
            ))}
          </div>
        )}
      </main>
      <div className="fixed-action">
        <Link className="btn primary" href="/clientes/nova">
          Nova cliente
        </Link>
      </div>
      <BottomNav />
    </>
  );
}

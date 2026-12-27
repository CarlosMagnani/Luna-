"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ClientForm } from "@/components/ClientForm";
import { Banner, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import type { Client } from "@/lib/types";

function EditInner() {
  const { id } = useParams<{ id: string }>();
  const { ready, expired } = useSessionGuard();
  const [client, setClient] = useState<Client | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    api<{ client: Client }>(`/api/clients/${id}`)
      .then((data) => setClient(data.client))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo."));
  }, [ready, id]);

  if (expired) return <SessionExpired />;
  if (error) {
    return (
      <main className="page">
        <Banner message={error} />
      </main>
    );
  }
  if (!client) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  return <ClientForm mode="edit" client={client} backHref={`/clientes/${client.id}`} backLabel={client.name} />;
}

export default function EditarClientePage() {
  return (
    <Suspense fallback={<main className="page"><Skeletons /></main>}>
      <EditInner />
    </Suspense>
  );
}

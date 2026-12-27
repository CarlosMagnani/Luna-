"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppointmentForm } from "@/components/AppointmentForm";
import { SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api } from "@/lib/api";
import type { Client } from "@/lib/types";

function NovoInner() {
  const params = useSearchParams();
  const { ready, expired } = useSessionGuard();
  const cliente = params.get("cliente") || undefined;
  const data = params.get("data") || undefined;
  const inicio = params.get("inicio") || undefined;
  const servico = params.get("servico") || undefined;
  const [clientName, setClientName] = useState<string | null>(null);

  useEffect(() => {
    if (!cliente) return;
    api<{ client: Client }>(`/api/clients/${cliente}`)
      .then((d) => setClientName(d.client.name))
      .catch(() => setClientName(null));
  }, [cliente]);

  if (expired) return <SessionExpired />;
  if (!ready) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }

  const fromClient = Boolean(cliente);
  return (
    <AppointmentForm
      mode="create"
      initialDate={data}
      initialStart={inicio}
      initialClientId={cliente}
      initialServiceId={servico}
      backHref={fromClient && cliente ? `/clientes/${cliente}` : data ? `/?data=${data}` : "/"}
      backLabel={fromClient ? clientName || "Cliente" : "Dia"}
    />
  );
}

export default function NovoHorarioPage() {
  return (
    <Suspense
      fallback={
        <main className="page">
          <Skeletons />
        </main>
      }
    >
      <NovoInner />
    </Suspense>
  );
}

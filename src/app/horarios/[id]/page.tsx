"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppointmentForm } from "@/components/AppointmentForm";
import { Banner, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import type { Appointment } from "@/lib/types";

function EditarInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const cliente = params.get("cliente") || undefined;
  const data = params.get("data") || undefined;
  const inicio = params.get("inicio") || undefined;
  const servico = params.get("servico") || undefined;
  const { ready, expired } = useSessionGuard();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    api<{ appointment: Appointment }>(`/api/appointments/${id}`)
      .then((data) => {
        if (data.appointment.status === "cancelled") {
          router.replace(`/clientes/${data.appointment.clientId}`);
          return;
        }
        setAppointment(data.appointment);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo."));
  }, [ready, id, router]);

  if (expired) return <SessionExpired />;
  if (error) {
    return (
      <main className="page">
        <Banner message={error} />
      </main>
    );
  }
  if (!appointment) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  return (
    <AppointmentForm
      mode="edit"
      appointment={appointment}
      initialClientId={cliente}
      initialServiceId={servico}
      initialDate={data}
      initialStart={inicio}
      backHref="/"
      backLabel="Dia"
    />
  );
}

export default function EditarHorarioPage() {
  return (
    <Suspense
      fallback={
        <main className="page">
          <Skeletons />
        </main>
      }
    >
      <EditarInner />
    </Suspense>
  );
}

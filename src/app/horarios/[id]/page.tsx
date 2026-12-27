"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppointmentForm } from "@/components/AppointmentForm";
import { Banner, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import type { Appointment } from "@/lib/types";

export default function EditarHorarioPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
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
      backHref="/"
      backLabel="Dia"
    />
  );
}

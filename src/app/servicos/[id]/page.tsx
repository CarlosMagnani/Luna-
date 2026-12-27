"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ServiceForm } from "@/components/ServiceForm";
import { Banner, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import type { Service } from "@/lib/types";

export default function EditarServicoPage() {
  const { id } = useParams<{ id: string }>();
  const { ready, expired } = useSessionGuard();
  const [service, setService] = useState<Service | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    api<{ service: Service }>(`/api/services/${id}`)
      .then((data) => setService(data.service))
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
  if (!service) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  return <ServiceForm mode="edit" service={service} />;
}

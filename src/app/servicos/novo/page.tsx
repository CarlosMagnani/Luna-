"use client";

import { ServiceForm } from "@/components/ServiceForm";
import { SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";

export default function NovoServicoPage() {
  const { ready, expired } = useSessionGuard();
  if (expired) return <SessionExpired />;
  if (!ready) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  return <ServiceForm mode="create" />;
}

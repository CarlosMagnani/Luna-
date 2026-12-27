"use client";

import { Suspense } from "react";
import { ClientForm } from "@/components/ClientForm";
import { SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";

function NovaInner() {
  const { ready, expired } = useSessionGuard();
  if (expired) return <SessionExpired />;
  if (!ready) {
    return (
      <main className="page">
        <Skeletons />
      </main>
    );
  }
  return <ClientForm mode="create" backHref="/clientes" backLabel="Clientes" />;
}

export default function NovaClientePage() {
  return (
    <Suspense fallback={<main className="page"><Skeletons /></main>}>
      <NovaInner />
    </Suspense>
  );
}

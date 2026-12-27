"use client";

import { Suspense } from "react";
import { ServiceForm } from "@/components/ServiceForm";
import { SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";

function NovoInner() {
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

export default function NovoServicoPage() {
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

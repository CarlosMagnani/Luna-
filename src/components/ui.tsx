"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      <Link href="/" className={path === "/" ? "active" : ""}>
        Dia
      </Link>
      <Link href="/clientes" className={path.startsWith("/clientes") ? "active" : ""}>
        Clientes
      </Link>
      <Link href="/servicos" className={path.startsWith("/servicos") ? "active" : ""}>
        Serviços
      </Link>
    </nav>
  );
}

export function StackHeader({
  backHref,
  backLabel,
  title,
  action,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="header stack-header">
      <Link className="btn ghost" href={backHref}>
        ‹ {backLabel}
      </Link>
      <div className="center">{title}</div>
      <div>{action}</div>
    </header>
  );
}

export function Banner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="banner" role="alert">
      <div>{message}</div>
      {onRetry ? (
        <button type="button" className="btn secondary" onClick={onRetry}>
          Tentar de novo
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  actionHref,
  actionLabel,
}: {
  title: string;
  body?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {body ? <p>{body}</p> : null}
      {actionHref && actionLabel ? (
        <Link className="btn primary" href={actionHref}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function Skeletons({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

export function ConfirmSheet({
  title,
  confirmLabel,
  dismissLabel,
  onConfirm,
  onDismiss,
  danger = true,
}: {
  title: string;
  confirmLabel: string;
  dismissLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
  danger?: boolean;
}) {
  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="sheet">
        <h2>{title}</h2>
        <button type="button" className={danger ? "btn danger" : "btn primary"} onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" className="btn secondary" onClick={onDismiss}>
          {dismissLabel}
        </button>
      </div>
    </div>
  );
}

export function useSessionGuard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/session")
      .then((res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setExpired(true);
          return;
        }
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return { ready, expired };
}

export function SessionExpired() {
  return (
    <main className="page plain">
      <Banner message="Sessão expirada. Entre de novo." />
    </main>
  );
}

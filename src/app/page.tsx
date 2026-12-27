"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Banner, BottomNav, EmptyState, SessionExpired, Skeletons, useSessionGuard } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { formatDurationShort } from "@/lib/format";
import { addDays, addMinutes, clockOf, defaultStart, headerDate, todayIsoDate } from "@/lib/time";
import type { DayAppointment } from "@/lib/types";

function DiaInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, expired } = useSessionGuard();
  const today = todayIsoDate();
  const date = params.get("data") && /^\d{4}-\d{2}-\d{2}$/.test(params.get("data") || "")
    ? (params.get("data") as string)
    : today;
  const [items, setItems] = useState<DayAppointment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await api<{ appointments: DayAppointment[] }>(`/api/appointments?data=${date}`);
      setItems(data.appointments);
    } catch (err) {
      setItems(null);
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar. Tente de novo.");
    }
  }, [date]);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  const go = (next: string) => {
    router.push(next === today ? "/" : `/?data=${next}`);
  };

  const bookHref = `/horarios/novo?data=${date}&inicio=${defaultStart(date)}`;

  const markerIndex = useMemo(() => {
    if (!items || date !== today) return -1;
    const now = Date.now();
    let lastStarted = -1;
    items.forEach((item, index) => {
      if (new Date(item.startsAt).getTime() <= now) lastStarted = index;
    });
    return lastStarted;
  }, [items, date, today]);

  const nextLine = useMemo(() => {
    if (!items || date !== today || items.length === 0) return null;
    const now = Date.now();
    const inProgress = items.find((item) => {
      const start = new Date(item.startsAt).getTime();
      const end = start + item.durationMinutes * 60000;
      return start <= now && now < end;
    });
    if (inProgress) return `Agora: ${inProgress.clientName}`;
    const upcoming = items.find((item) => new Date(item.startsAt).getTime() > now);
    if (upcoming) return `Próxima: ${clockOf(upcoming.startsAt)} · ${upcoming.clientName}`;
    return null;
  }, [items, date, today]);

  if (expired) return <SessionExpired />;

  return (
    <>
      <header className="header">
        <button type="button" className="btn ghost" onClick={() => go(addDays(date, -1))} aria-label="Dia anterior">
          ‹
        </button>
        <button type="button" className="date-btn" onClick={() => dateRef.current?.showPicker?.() ?? dateRef.current?.click()}>
          {headerDate(date)}
        </button>
        <input
          ref={dateRef}
          className="hidden-date"
          type="date"
          value={date}
          onChange={(e) => e.target.value && go(e.target.value)}
        />
        <button type="button" className="btn ghost" onClick={() => go(addDays(date, 1))} aria-label="Próximo dia">
          ›
        </button>
      </header>
      <main className="page">
        {date !== today ? (
          <button type="button" className="btn ghost inline" onClick={() => go(today)}>
            Hoje
          </button>
        ) : null}
        {nextLine ? <p className="next-line">{nextLine}</p> : null}
        {error ? <Banner message={error} onRetry={() => void load()} /> : null}
        {!ready || (items === null && !error) ? (
          <Skeletons />
        ) : items === null ? null : items.length === 0 ? (
          <EmptyState
            title="Nenhum horário neste dia"
            body="Marque o primeiro atendimento."
            actionHref={bookHref}
            actionLabel="Marcar horário"
          />
        ) : (
          <div className="blocks">
            {items.map((item, index) => (
              <div key={item.id}>
                {date === today && markerIndex === -1 && index === 0 ? (
                  <div className="now-marker">Agora</div>
                ) : null}
                <Link className="block" href={`/horarios/${item.id}`}>
                  <div>
                    <div className="start">{clockOf(item.startsAt)}</div>
                    <div className="end">{clockOf(addMinutes(item.startsAt, item.durationMinutes))}</div>
                  </div>
                  <div>
                    <div className="client">{item.clientName}</div>
                    <div className="service">{item.serviceName}</div>
                  </div>
                  <div className="dur">{formatDurationShort(item.durationMinutes)}</div>
                </Link>
                {date === today && markerIndex === index && index < items.length - 1 ? (
                  <div className="now-marker" style={{ marginTop: 8 }}>
                    Agora
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </main>
      <div className="fixed-action">
        <Link className="btn primary" href={bookHref}>
          Marcar horário
        </Link>
      </div>
      <BottomNav />
    </>
  );
}

export default function DiaPage() {
  return (
    <Suspense
      fallback={
        <main className="page">
          <Skeletons />
        </main>
      }
    >
      <DiaInner />
    </Suspense>
  );
}

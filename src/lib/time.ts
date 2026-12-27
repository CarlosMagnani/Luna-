export const TZ = "America/Sao_Paulo";

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

type Parts = {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
  weekday: string;
};

export function zonedParts(date: Date, timeZone = TZ): Parts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    year: map.year ?? "1970",
    month: map.month ?? "01",
    day: map.day ?? "01",
    hour: map.hour ?? "00",
    minute: map.minute ?? "00",
    second: map.second ?? "00",
    weekday: map.weekday ?? "Sun",
  };
}

export function todayIsoDate(now = new Date()): string {
  const p = zonedParts(now);
  return `${p.year}-${p.month}-${p.day}`;
}

export function fromSaoPaulo(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wanted = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = new Date(wanted);
  for (let i = 0; i < 3; i += 1) {
    const p = zonedParts(guess);
    const asIf = Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day),
      Number(p.hour),
      Number(p.minute),
      Number(p.second),
    );
    guess = new Date(guess.getTime() + (wanted - asIf));
  }
  return guess;
}

export function toSaoPauloIso(date: Date): string {
  const p = zonedParts(date);
  const utcGuess = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  const offsetMin = Math.round((utcGuess - date.getTime()) / 60000);
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const oh = String(Math.floor(abs / 60)).padStart(2, "0");
  const om = String(abs % 60).padStart(2, "0");
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${sign}${oh}:${om}`;
}

export function isoDateOf(iso: string): string {
  const p = zonedParts(new Date(iso));
  return `${p.year}-${p.month}-${p.day}`;
}

export function clockOf(iso: string): string {
  const p = zonedParts(new Date(iso));
  return `${p.hour}:${p.minute}`;
}

export function addMinutes(iso: string, minutes: number): string {
  return toSaoPauloIso(new Date(new Date(iso).getTime() + minutes * 60000));
}

export function addDays(date: string, days: number): string {
  const start = fromSaoPaulo(date, "12:00");
  return todayIsoDate(new Date(start.getTime() + days * 86400000));
}

export function headerDate(date: string): string {
  const instant = fromSaoPaulo(date, "12:00");
  const weekdayIndex = weekdayNumber(instant);
  const p = zonedParts(instant);
  return `${WEEKDAYS[weekdayIndex]}, ${p.day}/${p.month}`;
}

function weekdayNumber(date: Date): number {
  const short = zonedParts(date).weekday;
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[short] ?? 0;
}

export function nextQuarterHour(now = new Date()): string {
  const p = zonedParts(now);
  let hour = Number(p.hour);
  let minute = Number(p.minute);
  const second = Number(p.second);
  if (minute % 15 !== 0 || second > 0) {
    minute = Math.ceil((minute + (second > 0 ? 0.01 : 0)) / 15) * 15;
  } else {
    minute += 15;
  }
  if (minute >= 60) {
    hour += Math.floor(minute / 60);
    minute = minute % 60;
  }
  if (hour >= 24) {
    hour = 23;
    minute = 45;
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function defaultStart(viewedDate: string, now = new Date()): string {
  return viewedDate === todayIsoDate(now) ? nextQuarterHour(now) : "09:00";
}

export function dayBounds(date: string): { start: string; end: string } {
  const start = fromSaoPaulo(date, "00:00");
  const end = fromSaoPaulo(addDays(date, 1), "00:00");
  return { start: start.toISOString(), end: end.toISOString() };
}

export function snapTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const snapped = Math.round(m / 15) * 15;
  if (snapped === 60) {
    return `${String(Math.min(h + 1, 23)).padStart(2, "0")}:00`;
  }
  return `${String(h).padStart(2, "0")}:${String(snapped).padStart(2, "0")}`;
}

export function clockStart(value: string): string | null {
  const match = value.trim().match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hhmm = `${match[1]}:${match[2]}`;
  return isQuarterHour(hhmm) ? hhmm : null;
}

export function isQuarterHour(time: string): boolean {
  const m = Number(time.split(":")[1]);
  return m === 0 || m === 15 || m === 30 || m === 45;
}

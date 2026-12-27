import { digitsOnly } from "./format";

export function trimName(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseClientBody(body: unknown):
  | { ok: true; name: string; phone: string; notes: string }
  | { ok: false; error: string; field?: string } {
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const name = trimName(data.name);
  if (!name) return { ok: false, error: "Preencha Nome.", field: "name" };
  if (name.length > 80) return { ok: false, error: "Preencha Nome.", field: "name" };
  const phone = digitsOnly(typeof data.phone === "string" ? data.phone : "");
  const notes = typeof data.notes === "string" ? data.notes : "";
  if (notes.length > 2000) return { ok: false, error: "Não foi possível salvar. Tente de novo." };
  return { ok: true, name, phone, notes };
}

export function parseServiceBody(body: unknown):
  | { ok: true; name: string; durationMinutes: number; priceCents: number }
  | { ok: false; error: string; field?: string } {
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const name = trimName(data.name);
  if (!name) return { ok: false, error: "Preencha Nome.", field: "name" };
  if (name.length > 80) return { ok: false, error: "Preencha Nome.", field: "name" };
  const durationRaw = data.durationMinutes;
  const durationMinutes =
    typeof durationRaw === "number"
      ? durationRaw
      : typeof durationRaw === "string"
        ? Number(durationRaw)
        : NaN;
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    return { ok: false, error: "Duração em minutos, maior que zero.", field: "duration" };
  }
  if (durationMinutes < 5 || durationMinutes > 480 || durationMinutes % 5 !== 0) {
    return { ok: false, error: "Duração em minutos, maior que zero.", field: "duration" };
  }
  const priceRaw = data.priceCents;
  const priceCents =
    typeof priceRaw === "number" ? priceRaw : typeof priceRaw === "string" ? Number(priceRaw) : NaN;
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    return { ok: false, error: "Preço inválido.", field: "price" };
  }
  return { ok: true, name, durationMinutes, priceCents };
}

import { json, requireOperator } from "@/lib/auth";
import {
  getAppointment,
  getClient,
  getService,
  updateAppointment,
} from "@/lib/repo";
import { clockOf, fromSaoPaulo, isQuarterHour } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const appointment = await getAppointment(id);
    if (!appointment) return json({ error: "Página não encontrada." }, 404);
    const client = await getClient(appointment.clientId);
    const service = await getService(appointment.serviceId);
    return json({ appointment, client, service });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const existing = await getAppointment(id);
    if (!existing || existing.status !== "scheduled") {
      return json({ error: "Página não encontrada." }, 404);
    }
    const body = (await request.json()) as Record<string, unknown>;
    const clientId = typeof body.clientId === "string" ? body.clientId : "";
    const serviceId = typeof body.serviceId === "string" ? body.serviceId : "";
    const date = typeof body.date === "string" ? body.date : "";
    const start = typeof body.start === "string" ? body.start : "";
    if (!clientId) return json({ error: "Preencha Cliente.", field: "client" }, 400);
    if (!serviceId) return json({ error: "Preencha Serviço.", field: "service" }, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "Preencha Data.", field: "date" }, 400);
    if (!/^\d{2}:\d{2}$/.test(start) || !isQuarterHour(start)) {
      return json({ error: "Preencha Início.", field: "start" }, 400);
    }
    const client = await getClient(clientId);
    const service = await getService(serviceId);
    if (!client) return json({ error: "Preencha Cliente.", field: "client" }, 400);
    if (!service) return json({ error: "Preencha Serviço.", field: "service" }, 400);
    const snapshot =
      serviceId === existing.serviceId
        ? { durationMinutes: existing.durationMinutes, priceCents: existing.priceCents }
        : { durationMinutes: service.durationMinutes, priceCents: service.priceCents };
    const startsAt = fromSaoPaulo(date, start);
    const saved = await updateAppointment(id, {
      clientId,
      serviceId,
      startsAt,
      durationMinutes: snapshot.durationMinutes,
      priceCents: snapshot.priceCents,
    });
    if (!saved) return json({ error: "Página não encontrada." }, 404);
    if ("overlap" in saved) {
      const { overlap } = saved;
      const end = clockOf(
        new Date(new Date(overlap.startsAt).getTime() + overlap.durationMinutes * 60000).toISOString(),
      );
      return json(
        {
          error: `Este horário cruza com ${overlap.clientName}, ${clockOf(overlap.startsAt)}–${end}.`,
        },
        409,
      );
    }
    return json({ appointment: saved.appointment });
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

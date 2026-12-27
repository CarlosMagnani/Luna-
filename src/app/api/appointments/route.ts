import { json, requireOperator } from "@/lib/auth";
import {
  createAppointment,
  findOverlap,
  getClient,
  getService,
  listDayAppointments,
} from "@/lib/repo";
import { clockOf, fromSaoPaulo, isQuarterHour, todayIsoDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get("data") || todayIsoDate();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return json({ error: "Não foi possível carregar. Tente de novo." }, 400);
    }
    return json({ date, appointments: await listDayAppointments(date) });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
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
    const startsAt = fromSaoPaulo(date, start);
    const overlap = await findOverlap(startsAt, service.durationMinutes);
    if (overlap) {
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
    const appointment = await createAppointment({
      clientId,
      serviceId,
      startsAt,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
    });
    return json({ appointment }, 201);
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

import { json, requireOperator } from "@/lib/auth";
import { cancelAppointment, getAppointment } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const existing = await getAppointment(id);
    if (!existing) return json({ error: "Página não encontrada." }, 404);
    const appointment = await cancelAppointment(id);
    return json({ appointment });
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

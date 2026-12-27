import { json, requireOperator } from "@/lib/auth";
import { getService, updateService } from "@/lib/repo";
import { parseServiceBody } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const service = await getService(id);
    if (!service) return json({ error: "Página não encontrada." }, 404);
    return json({ service });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const existing = await getService(id);
    if (!existing) return json({ error: "Página não encontrada." }, 404);
    const parsed = parseServiceBody(await request.json());
    if (!parsed.ok) return json({ error: parsed.error, field: parsed.field }, 400);
    const service = await updateService(id, parsed);
    return json({ service });
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

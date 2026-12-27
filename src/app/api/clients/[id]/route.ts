import { json, requireOperator } from "@/lib/auth";
import { getClient, listClientVisits, updateClient } from "@/lib/repo";
import { parseClientBody } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const client = await getClient(id);
    if (!client) return json({ error: "Página não encontrada." }, 404);
    const visits = await listClientVisits(id);
    return json({ client, visits });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const { id } = await context.params;
    const existing = await getClient(id);
    if (!existing) return json({ error: "Página não encontrada." }, 404);
    const parsed = parseClientBody(await request.json());
    if (!parsed.ok) return json({ error: parsed.error, field: parsed.field }, 400);
    const client = await updateClient(id, parsed);
    return json({ client });
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

import { json, requireOperator } from "@/lib/auth";
import { createClient, listClients } from "@/lib/repo";
import { parseClientBody } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    return json({ clients: await listClients() });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const parsed = parseClientBody(await request.json());
    if (!parsed.ok) return json({ error: parsed.error, field: parsed.field }, 400);
    const client = await createClient(parsed);
    return json({ client }, 201);
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

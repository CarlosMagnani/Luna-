import { json, requireOperator } from "@/lib/auth";
import { createService, listServices } from "@/lib/repo";
import { parseServiceBody } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    return json({ services: await listServices() });
  } catch {
    return json({ error: "Não foi possível carregar. Tente de novo." }, 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  try {
    const parsed = parseServiceBody(await request.json());
    if (!parsed.ok) return json({ error: parsed.error, field: parsed.field }, 400);
    const service = await createService(parsed);
    return json({ service }, 201);
  } catch {
    return json({ error: "Não foi possível salvar. Tente de novo." }, 500);
  }
}

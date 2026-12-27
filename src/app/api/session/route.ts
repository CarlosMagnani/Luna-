import { json, requireOperator } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireOperator(request);
  if (auth instanceof Response) return auth;
  return json({ ok: true });
}

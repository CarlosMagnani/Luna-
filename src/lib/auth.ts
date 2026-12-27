import { requireIdentity } from "../../cursor/identity.js";

export async function requireOperator(request: Request): Promise<Response | { sub: string }> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return Response.json(
      { error: "Sessão expirada. Entre de novo." },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  if (identity.kind !== "person") {
    return Response.json(
      { error: "Sessão expirada. Entre de novo." },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  return { sub: identity.sub };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

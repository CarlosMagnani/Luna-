export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(message: string, status: number, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    field?: string;
  } & T;
  if (response.status === 401) {
    throw new ApiError("Sessão expirada. Entre de novo.", 401);
  }
  if (!response.ok) {
    throw new ApiError(data.error || "Não foi possível carregar. Tente de novo.", response.status, data.field);
  }
  return data;
}

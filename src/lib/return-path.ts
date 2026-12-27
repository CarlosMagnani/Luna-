const KNOWN_PATHS = [
  /^\/$/,
  /^\/clientes$/,
  /^\/clientes\/nova$/,
  /^\/clientes\/[^/]+$/,
  /^\/clientes\/[^/]+\/editar$/,
  /^\/servicos$/,
  /^\/servicos\/novo$/,
  /^\/servicos\/[^/]+$/,
  /^\/horarios\/novo$/,
  /^\/horarios\/[^/]+$/,
];

export function safeReturnPath(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return fallback;
  }
  if (/[\0\r\n]/.test(value)) return fallback;
  let url: URL;
  try {
    url = new URL(value, "https://luna.local");
  } catch {
    return fallback;
  }
  if (url.origin !== "https://luna.local" || url.username || url.password) return fallback;
  if (!KNOWN_PATHS.some((pattern) => pattern.test(url.pathname))) return fallback;
  return `${url.pathname}${url.search}`;
}

export function withCliente(path: string, clientId: string): string {
  const url = new URL(path, "https://luna.local");
  url.searchParams.set("cliente", clientId);
  return `${url.pathname}${url.search}`;
}

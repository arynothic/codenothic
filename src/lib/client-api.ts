export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, { ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const body = await response.json() as { data?: T; error?: { message: string } };
  if (!response.ok || body.data === undefined) throw new Error(body.error?.message ?? "The request could not be completed.");
  return body.data;
}

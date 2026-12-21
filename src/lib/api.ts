import { ZodError, type ZodType } from "zod";
import { Prisma } from "@/generated/prisma/client";

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
  }
}

export function ok<T>(data: T, status = 200) {
  return Response.json({ data }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function json<T>(request: Request, schema: ZodType<T>, maxBytes = 1_048_576) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "CONTENT_TYPE", "Send JSON with an application/json content type.");
  }
  return schema.parse(await readJson(request, maxBytes));
}

export async function readBody(request: Request, maxBytes: number) {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }
  const reader = request.body?.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let length = 0;
  let body = "";
  if (!reader) return body;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return body + decoder.decode();
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "INVALID_BODY", "Request body must be valid UTF-8.");
  } finally {
    reader.releaseLock();
  }
}

async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const body = await readBody(request, maxBytes);
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
}

export function route<Args extends [Request, ...unknown[]]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args) => {
    try {
      const request = args[0];
      const origin = request.headers.get("origin");
      if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && origin && origin !== process.env.APP_ORIGIN) {
        throw new ApiError(403, "ORIGIN", "This origin cannot modify data.");
      }
      return await handler(...args);
    } catch (error) {
      if (error instanceof ZodError) {
        return failure(400, "VALIDATION", error.issues.map((issue) => [issue.path.join("."), issue.message].filter(Boolean).join(" — ")).join(". "));
      }
      if (error instanceof ApiError) return failure(error.status, error.code, error.message);
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") return failure(409, "CONFLICT", "A record with these details already exists.");
        if (error.code === "P2025") return failure(404, "NOT_FOUND", "Record not found.");
      }
      console.error("API request failed", error);
      return failure(500, "INTERNAL", "Something went wrong. Try again.");
    }
  };
}

function failure(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

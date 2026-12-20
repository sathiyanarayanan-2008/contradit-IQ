import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return jsonError('Validation failed', 400, err.flatten().fieldErrors);
  }
  if (err instanceof SyntaxError) {
    return jsonError('Malformed JSON payload', 400);
  }
  // Safe server logging without exposing sensitive or user statement text
  console.error('[ContradictIQ API Error]', err instanceof Error ? err.message : 'Unknown error');
  return jsonError('Internal server error while processing request', 500);
}

export async function parseJsonWithLimit<T>(req: Request, maxBytes = 512 * 1024): Promise<T> {
  const contentLength = req.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const text = await req.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  return JSON.parse(text) as T;
}

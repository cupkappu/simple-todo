import { requireUser, errorResponse } from '@/lib/auth';
import { subscribe, unsubscribe } from '@/lib/sse';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Server-sent events stream. Pushes only change notifications
 * (event: todos_changed, no data payload) — this endpoint can never read or
 * write todos; clients refetch /api/todos on every event.
 *
 * Auth: same requireUser() as every other endpoint. EventSource cannot set
 * request headers, but it doesn't need to: in the trusted-header deployment
 * the reverse proxy injects Remote-User on this request exactly like any
 * other. Without a proxy the stream 401s and the client's 30s polling
 * fallback keeps the UI fresh.
 */
export async function GET() {
  let owner: string;
  try {
    owner = requireUser();
  } catch (e) {
    return errorResponse(e);
  }

  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controllerRef = controller;
      subscribe(owner, controller);
      // Announce the reconnect delay, then a comment so the client sees the
      // stream is live immediately.
      controller.enqueue(
        new TextEncoder().encode('retry: 3000\n: connected\n\n')
      );
    },
    cancel() {
      if (controllerRef) unsubscribe(controllerRef);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // keep nginx-style proxies from buffering
    },
  });
}

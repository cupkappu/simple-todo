/**
 * In-process SSE fan-out for todo change notifications.
 *
 * Single-container deployment only: subscribers live in a module-level Map
 * inside the one server process — no Redis, no persistence. If the process
 * dies, every client's EventSource reconnects (native SSE retry) and the
 * client-side 30s poll covers any gap.
 *
 * Subscribers are tagged with the authenticated owner so that mutations by
 * one user only wake that user's own clients.
 */

type Controller = ReadableStreamDefaultController<Uint8Array>;

const subscribers = new Map<Controller, string>();

const encoder = new TextEncoder();

const CHANGED_FRAME = encoder.encode(
  'event: todos_changed\ndata: {"type":"todos_changed"}\n\n'
);

// Comment-only keepalive (SSE spec: lines starting with ':' are ignored).
// Sent every 25s so proxies with idle timeouts don't kill the stream, and it
// doubles as a dead-subscriber pruner: enqueue on a closed controller throws
// and the entry is dropped.
const KEEPALIVE_FRAME = encoder.encode(': keepalive\n\n');
const KEEPALIVE_MS = 25_000;

let keepaliveTimer: NodeJS.Timeout | null = null;

function startKeepalive(): void {
  if (keepaliveTimer) return;
  keepaliveTimer = setInterval(() => {
    for (const [controller] of subscribers) {
      try {
        controller.enqueue(KEEPALIVE_FRAME);
      } catch {
        subscribers.delete(controller);
      }
    }
  }, KEEPALIVE_MS);
  keepaliveTimer.unref?.();
}

function stopKeepaliveIfIdle(): void {
  if (subscribers.size === 0 && keepaliveTimer) {
    clearInterval(keepaliveTimer);
    keepaliveTimer = null;
  }
}

export function subscribe(owner: string, controller: Controller): void {
  subscribers.set(controller, owner);
  startKeepalive();
}

export function unsubscribe(controller: Controller): void {
  subscribers.delete(controller);
  stopKeepaliveIfIdle();
}

/** Notify every subscriber belonging to `owner` that todos changed. */
export function broadcastTodosChanged(owner: string): void {
  for (const [controller, subOwner] of subscribers) {
    if (subOwner !== owner) continue;
    try {
      controller.enqueue(CHANGED_FRAME);
    } catch {
      subscribers.delete(controller);
      stopKeepaliveIfIdle();
    }
  }
}

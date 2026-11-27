import {
  isHoneypotTripped,
  validateContact,
  type ContactInput,
} from '../../src/shared/contact-validation';
import type { Mailer } from './mailer';
import type { RateLimiter } from './rate-limiter';

const MAX_BODY_BYTES = 8 * 1024;

export interface ContactHandlerDeps {
  readonly mailer: Mailer;
  readonly limiter: RateLimiter;
  /** Exact origin allowed to post, for example https://ocym-pandithitta.vercel.app */
  readonly allowedOrigin: string;
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function clientKey(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

function parseInput(raw: unknown): ContactInput | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const read = (key: string): string | null =>
    typeof record[key] === 'string' ? (record[key] as string) : null;
  const [name, email, message] = [read('name'), read('email'), read('message')];
  if (name === null || email === null || message === null) {
    return null;
  }
  return {
    name,
    email,
    message,
    subject: read('subject') ?? '',
    website: read('website') ?? '',
  };
}

export class ContactHandler {
  constructor(private readonly deps: ContactHandlerDeps) {}

  async handle(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return json(405, { error: 'method-not-allowed' });
    }
    if (request.headers.get('origin') !== this.deps.allowedOrigin) {
      return json(403, { error: 'forbidden' });
    }
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
      return json(415, { error: 'unsupported-media-type' });
    }
    if (!this.deps.limiter.allow(clientKey(request))) {
      return json(429, { error: 'rate-limited' });
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return json(413, { error: 'too-large' });
    }
    let parsed: ContactInput | null;
    try {
      parsed = parseInput(JSON.parse(text));
    } catch {
      parsed = null;
    }
    if (!parsed) {
      return json(400, { error: 'invalid' });
    }
    if (isHoneypotTripped(parsed)) {
      return json(200, { ok: true }); // Silently drop bots.
    }
    if (Object.keys(validateContact(parsed)).length > 0) {
      return json(400, { error: 'invalid' });
    }

    const sent = await this.deps.mailer.send({
      replyTo: parsed.email.trim(),
      subject: `[OCYM website] ${parsed.subject.trim() || `Message from ${parsed.name.trim()}`}`,
      text: `From: ${parsed.name.trim()} <${parsed.email.trim()}>\n\n${parsed.message.trim()}`,
    });
    return sent ? json(200, { ok: true }) : json(502, { error: 'delivery-failed' });
  }
}

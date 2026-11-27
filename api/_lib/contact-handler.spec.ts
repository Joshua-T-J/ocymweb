import { ContactHandler } from './contact-handler';
import { Mailer, type MailMessage } from './mailer';
import { RateLimiter } from './rate-limiter';

class SpyMailer extends Mailer {
  sent: MailMessage[] = [];
  ok = true;
  override async send(message: MailMessage): Promise<boolean> {
    this.sent.push(message);
    return this.ok;
  }
}

const ORIGIN = 'https://site.test';
const body = {
  name: 'Anu',
  email: 'anu@example.com',
  subject: '',
  message: 'Hello there, friends.',
  website: '',
};

function request(
  overrides: { method?: string; origin?: string | null; type?: string; body?: unknown } = {},
): Request {
  const headers = new Headers({ 'content-type': overrides.type ?? 'application/json' });
  if (overrides.origin !== null) {
    headers.set('origin', overrides.origin ?? ORIGIN);
  }
  return new Request('https://site.test/api/contact', {
    method: overrides.method ?? 'POST',
    headers,
    body: overrides.method === 'GET' ? undefined : JSON.stringify(overrides.body ?? body),
  });
}

describe('ContactHandler', () => {
  let mailer: SpyMailer;
  let handler: ContactHandler;

  beforeEach(() => {
    mailer = new SpyMailer();
    handler = new ContactHandler({
      mailer,
      limiter: new RateLimiter(2, 60_000),
      allowedOrigin: ORIGIN,
    });
  });

  it('sends a valid message', async () => {
    const response = await handler.handle(request());
    expect(response.status).toBe(200);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.replyTo).toBe('anu@example.com');
  });

  it('rejects wrong or missing origin', async () => {
    expect((await handler.handle(request({ origin: 'https://evil.test' }))).status).toBe(403);
    expect((await handler.handle(request({ origin: null }))).status).toBe(403);
  });

  it('rejects non-POST and non-JSON', async () => {
    expect((await handler.handle(request({ method: 'GET' }))).status).toBe(405);
    expect((await handler.handle(request({ type: 'text/plain' }))).status).toBe(415);
  });

  it('rejects invalid payloads without sending', async () => {
    expect((await handler.handle(request({ body: { ...body, email: 'nope' } }))).status).toBe(400);
    expect((await handler.handle(request({ body: { name: 1 } }))).status).toBe(400);
    expect(mailer.sent).toHaveLength(0);
  });

  it('silently drops honeypot submissions', async () => {
    const response = await handler.handle(request({ body: { ...body, website: 'http://spam' } }));
    expect(response.status).toBe(200);
    expect(mailer.sent).toHaveLength(0);
  });

  it('rate limits repeated requests', async () => {
    await handler.handle(request());
    await handler.handle(request());
    expect((await handler.handle(request())).status).toBe(429);
  });

  it('reports delivery failure', async () => {
    mailer.ok = false;
    expect((await handler.handle(request())).status).toBe(502);
  });
});

import { ContactHandler } from './_lib/contact-handler';
import { ResendMailer } from './_lib/mailer';
import { RateLimiter } from './_lib/rate-limiter';

const limiter = new RateLimiter(5, 10 * 60 * 1000);

function createHandler(): ContactHandler | null {
  const apiKey = process.env['RESEND_API_KEY'];
  const from = process.env['CONTACT_FROM'];
  const to = process.env['CONTACT_TO'];
  const allowedOrigin = process.env['SITE_ORIGIN'];
  if (!apiKey || !from || !to || !allowedOrigin) {
    return null;
  }
  return new ContactHandler({
    mailer: new ResendMailer(apiKey, from, to),
    limiter,
    allowedOrigin,
  });
}

export async function POST(request: Request): Promise<Response> {
  const handler = createHandler();
  if (!handler) {
    return Response.json({ error: 'not-configured' }, { status: 503 });
  }
  return handler.handle(request);
}

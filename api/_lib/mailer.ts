export interface MailMessage {
  readonly replyTo: string;
  readonly subject: string;
  readonly text: string;
}

export abstract class Mailer {
  abstract send(message: MailMessage): Promise<boolean>;
}

/** Resend over HTTPS. The recipient address only ever exists in server environment variables. */
export class ResendMailer extends Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly to: string,
  ) {
    super();
  }

  override async send(message: MailMessage): Promise<boolean> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.from.trim(),
          to: [this.to.trim()],
          reply_to: message.replyTo,
          subject: message.subject,
          text: message.text,
        }),
      });
      if (!response.ok) {
        // Visible in Vercel > Logs. Resend's reason (unverified domain, test-sender limit) never reaches the visitor.
        console.error(
          `Resend rejected the message: HTTP ${response.status} ${await response.text()}`,
        );
      }
      return response.ok;
    } catch (error) {
      // Bad header value (stray newline in the key), DNS or network failure: report as a delivery failure, not a crash.
      console.error(`Resend request failed: ${String(error)}`);
      return false;
    }
  }
}

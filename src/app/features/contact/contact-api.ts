import { Service } from '@angular/core';
import type { ContactInput } from '../../../shared/contact-validation';

export type ContactResult = 'sent' | 'rate-limited' | 'failed';

/** Thin client for the Vercel Function. Uses fetch: no HttpClient needed for one POST. */
@Service()
export class ContactApi {
  async send(input: ContactInput): Promise<ContactResult> {
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (response.ok) {
        return 'sent';
      }
      return response.status === 429 ? 'rate-limited' : 'failed';
    } catch {
      return 'failed';
    }
  }
}

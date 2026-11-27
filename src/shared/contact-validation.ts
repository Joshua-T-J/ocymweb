/** Pure validation shared by the browser form and the Vercel Function. No dependencies. */

export const CONTACT_LIMITS = {
  nameMax: 80,
  emailMax: 120,
  subjectMax: 120,
  messageMin: 10,
  messageMax: 2000,
} as const;

export interface ContactInput {
  readonly name: string;
  readonly email: string;
  readonly subject: string;
  readonly message: string;
  /** Honeypot. Real users never fill it. */
  readonly website: string;
}

export type ContactField = 'name' | 'email' | 'subject' | 'message';
export type ContactErrors = Partial<Record<ContactField, string>>;

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const CONTROL_CHARS = /[\r\n\u0000-\u001f]/;

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const subject = input.subject.trim();
  const message = input.message.trim();

  if (!name) {
    errors.name = 'Enter your name.';
  } else if (name.length > CONTACT_LIMITS.nameMax || CONTROL_CHARS.test(name)) {
    errors.name = 'Name is too long or contains invalid characters.';
  }
  if (!EMAIL_PATTERN.test(email) || email.length > CONTACT_LIMITS.emailMax) {
    errors.email = 'Enter a valid email address.';
  }
  if (subject.length > CONTACT_LIMITS.subjectMax || CONTROL_CHARS.test(subject)) {
    errors.subject = 'Subject is too long or contains line breaks.';
  }
  if (message.length < CONTACT_LIMITS.messageMin) {
    errors.message = `Write at least ${CONTACT_LIMITS.messageMin} characters.`;
  } else if (message.length > CONTACT_LIMITS.messageMax) {
    errors.message = `Keep the message under ${CONTACT_LIMITS.messageMax} characters.`;
  }
  return errors;
}

export function isHoneypotTripped(input: Pick<ContactInput, 'website'>): boolean {
  return input.website.trim().length > 0;
}

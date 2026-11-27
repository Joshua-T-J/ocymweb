import { isHoneypotTripped, validateContact, type ContactInput } from './contact-validation';

const valid: ContactInput = {
  name: 'Anu',
  email: 'anu@example.com',
  subject: 'Hello',
  message: 'A message that is long enough.',
  website: '',
};

describe('validateContact', () => {
  it('accepts a valid message', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it.each([
    ['name', { name: '  ' }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: 'a@b' }],
    ['message', { message: 'short' }],
    ['message', { message: 'x'.repeat(2001) }],
    ['subject', { subject: 'line\nbreak' }],
    ['name', { name: 'Bad\r\nBcc: x@y.z' }],
  ])('flags %s', (field, patch) => {
    expect(validateContact({ ...valid, ...patch })).toHaveProperty(field);
  });

  it('detects the honeypot', () => {
    expect(isHoneypotTripped({ website: 'http://spam' })).toBe(true);
    expect(isHoneypotTripped({ website: '  ' })).toBe(false);
  });
});

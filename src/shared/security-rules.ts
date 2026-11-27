export interface Finding {
  readonly file: string;
  readonly rule: string;
  readonly line: number;
}

interface Rule {
  readonly id: string;
  readonly pattern: RegExp;
}

/** Patterns that must never appear in client-shipped source or build output. */
export const SECRET_RULES: readonly Rule[] = [
  { id: 'sanity-token', pattern: /\bsk[A-Za-z0-9]{40,}\b/ },
  { id: 'resend-key', pattern: /\bre_[A-Za-z0-9]{20,}\b/ },
  { id: 'private-key', pattern: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/ },
  {
    id: 'vercel-deploy-hook',
    pattern: /api\.vercel\.com\/v1\/integrations\/deploy\//,
  },
  { id: 'turnstile-secret', pattern: /\b0x4[A-Za-z0-9_-]{30,}\b/ },
];

/** Constructs that defeat the strict CSP or open XSS sinks. */
export const SINK_RULES: readonly Rule[] = [
  { id: 'inner-html', pattern: /\binnerHTML\s*=/ },
  { id: 'bypass-security', pattern: /\bbypassSecurityTrust/ },
  { id: 'eval', pattern: /\beval\s*\(/ },
  { id: 'document-write', pattern: /\bdocument\.write\s*\(/ },
];

export function scanText(file: string, text: string, rules: readonly Rule[]): Finding[] {
  const findings: Finding[] = [];
  const lines = text.split('\n');
  lines.forEach((content, index) => {
    for (const rule of rules) {
      if (rule.pattern.test(content)) {
        findings.push({ file, rule: rule.id, line: index + 1 });
      }
    }
  });
  return findings;
}

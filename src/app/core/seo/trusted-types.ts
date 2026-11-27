interface TrustedScriptPolicy {
  createScript(input: string): string;
}
interface TrustedTypesFactory {
  createPolicy(name: string, rules: { createScript(input: string): string }): TrustedScriptPolicy;
}

const POLICY_NAME = 'ocym-jsonld';
let cachedPolicy: TrustedScriptPolicy | null | undefined;

/** Returns the named policy used only for JSON-LD, or null when Trusted Types is unavailable. */
function jsonLdPolicy(): TrustedScriptPolicy | null {
  if (cachedPolicy !== undefined) {
    return cachedPolicy;
  }
  const factory = (globalThis as { trustedTypes?: TrustedTypesFactory }).trustedTypes;
  if (!factory) {
    cachedPolicy = null;
    return cachedPolicy;
  }
  try {
    cachedPolicy = factory.createPolicy(POLICY_NAME, {
      createScript: (input) => input,
    });
  } catch {
    cachedPolicy = null;
  }
  return cachedPolicy;
}

/** JSON is serialised with `<` escaped so it can never close the script element. */
export function serialiseJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function setJsonLdText(script: HTMLScriptElement, data: unknown): void {
  const text = serialiseJsonLd(data);
  const policy = jsonLdPolicy();
  // Under `require-trusted-types-for 'script'` the browser needs a TrustedScript value.
  (script as unknown as { text: string }).text = policy ? policy.createScript(text) : text;
}

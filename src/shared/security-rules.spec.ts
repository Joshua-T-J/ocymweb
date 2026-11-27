import { SECRET_RULES, SINK_RULES, scanText } from './security-rules';

describe('security rules', () => {
  it('flags a deploy hook URL and a private key', () => {
    const text =
      'const u = "https://api.vercel.com/v1/integrations/deploy/prj_1/abc";\n-----BEGIN PRIVATE KEY-----';
    const rules = scanText('x.ts', text, SECRET_RULES).map((f) => f.rule);
    expect(rules).toEqual(['vercel-deploy-hook', 'private-key']);
  });

  it('flags XSS sinks with line numbers', () => {
    const findings = scanText('x.ts', 'ok\nel.innerHTML = value;', SINK_RULES);
    expect(findings).toEqual([{ file: 'x.ts', rule: 'inner-html', line: 2 }]);
  });

  it('passes clean code', () => {
    expect(scanText('x.ts', 'const a = 1;', [...SECRET_RULES, ...SINK_RULES])).toEqual([]);
  });
});

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { SECRET_RULES, SINK_RULES, scanText, type Finding } from '../src/shared/security-rules';

const ROOT = process.cwd();
const TEXT_EXTENSIONS = new Set(['.ts', '.html', '.scss', '.json', '.js', '.css']);

function walk(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function scan(dir: string, includeSinks: boolean): Finding[] {
  return walk(join(ROOT, dir))
    .filter((file) => TEXT_EXTENSIONS.has(extname(file)) && !/\.spec\.ts$/.test(file))
    .flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      const rules = includeSinks ? [...SECRET_RULES, ...SINK_RULES] : SECRET_RULES;
      return scanText(relative(ROOT, file), text, rules);
    });
}

/** The CSP forbids inline scripts, so any executable one in the built HTML is a deploy-blocking bug. */
function inlineScriptFindings(): Finding[] {
  const pattern = /<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>/;
  return walk(join(ROOT, 'dist'))
    .filter((file) => file.endsWith('.html'))
    .flatMap((file) => {
      const found = pattern.test(readFileSync(file, 'utf8'));
      return found ? [{ file: relative(ROOT, file), rule: 'inline-script', line: 1 }] : [];
    });
}

const findings = [
  ...scan('src', true),
  ...scan('public', false),
  ...scan('dist', false),
  ...inlineScriptFindings(),
];

if (findings.length > 0) {
  console.error('check:security failed:');
  for (const finding of findings) {
    console.error(`  ${finding.file}:${finding.line}  ${finding.rule}`);
  }
  process.exit(1);
}
console.log('check:security passed (source, public and dist scanned).');

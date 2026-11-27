import type { ZodType } from 'zod';

export interface Quarantined<T> {
  readonly valid: T[];
  readonly problems: string[];
}

/**
 * Validates list items one by one. A single bad item (a typo in one news post) is left out and
 * reported, instead of blocking every other editor's publish. If too many items fail, something
 * systematic is wrong (a schema change), so the caller should fail the build instead.
 */
export function quarantine<T>(
  schema: ZodType<T>,
  items: readonly unknown[],
  label: string,
): Quarantined<T> {
  const valid: T[] = [];
  const problems: string[] = [];
  items.forEach((item, index) => {
    const parsed = schema.safeParse(item);
    if (parsed.success) {
      valid.push(parsed.data);
      return;
    }
    const id =
      (item as { id?: unknown; slug?: unknown } | null)?.slug ??
      (item as { id?: unknown } | null)?.id ??
      `#${index + 1}`;
    const reasons = parsed.error.issues
      .slice(0, 3)
      .map((issue) => `${issue.path.join('.') || '(item)'}: ${issue.message}`)
      .join('; ');
    problems.push(`${label} "${String(id)}" skipped: ${reasons}`);
  });
  return { valid, problems };
}

/** True when more than `ratio` of the items failed: treat as drift, not as an editor typo. */
export function tooManyFailures(total: number, failed: number, ratio = 0.2): boolean {
  return total >= 5 && failed / total > ratio;
}

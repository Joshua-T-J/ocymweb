import { z } from 'zod';
import { quarantine, tooManyFailures } from './quarantine';

const schema = z.object({ id: z.string(), n: z.number() });

describe('quarantine', () => {
  it('keeps valid items and reports each bad one with a reason', () => {
    const { valid, problems } = quarantine(
      schema,
      [
        { id: 'a', n: 1 },
        { id: 'b', n: 'x' },
        { id: 'c', n: 3 },
      ],
      'News post',
    );
    expect(valid.map((v) => v.id)).toEqual(['a', 'c']);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('News post "b" skipped');
    expect(problems[0]).toContain('n:');
  });

  it('flags systematic failure but tolerates a single typo', () => {
    expect(tooManyFailures(100, 1)).toBe(false);
    expect(tooManyFailures(100, 40)).toBe(true);
    expect(tooManyFailures(3, 3)).toBe(false);
  });
});

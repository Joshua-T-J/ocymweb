import { parseYoutubeId } from './youtube-url';

describe('parseYoutubeId', () => {
  const id = 'dQw4w9WgXcQ';
  it.each([
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube.com/live/${id}`,
    `  https://youtu.be/${id}  `,
  ])('accepts %s', (link) => {
    expect(parseYoutubeId(link)).toBe(id);
  });

  it.each([
    'http://youtu.be/dQw4w9WgXcQ',
    'https://evil.test/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/playlist?list=PL123',
    'https://www.youtube.com/@stephanianmediawing',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ"onload="x',
    'javascript:alert(1)',
    'not a url',
    '',
  ])('rejects %s', (link) => {
    expect(parseYoutubeId(link)).toBeNull();
  });
});

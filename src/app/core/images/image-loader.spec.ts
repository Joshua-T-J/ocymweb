import { ocymImageLoader } from './image-loader';

describe('ocymImageLoader', () => {
  it('adds width and format params for the Sanity CDN', () => {
    const url = ocymImageLoader({ src: 'https://cdn.sanity.io/images/p/d/a.jpg', width: 640 });
    expect(url).toContain('w=640');
    expect(url).toContain('auto=format');
  });

  it('leaves other hosts untouched', () => {
    expect(ocymImageLoader({ src: 'https://other.test/a.jpg', width: 640 })).toBe(
      'https://other.test/a.jpg',
    );
  });
});

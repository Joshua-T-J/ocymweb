import { portableTextToRichText, type PtBlock } from './portable-text';

const span = (text: string, marks: string[] = []) => ({ _type: 'span' as const, text, marks });

describe('portableTextToRichText', () => {
  it('maps paragraphs, headings and bold text', () => {
    const blocks: PtBlock[] = [
      { _type: 'block', style: 'h2', children: [span('Title')] },
      {
        _type: 'block',
        style: 'normal',
        children: [span('Hello ', []), span('world', ['strong'])],
      },
    ];
    expect(portableTextToRichText(blocks)).toEqual([
      { type: 'heading', level: 2, children: [{ type: 'text', text: 'Title' }] },
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Hello ' },
          { type: 'text', text: 'world', bold: true },
        ],
      },
    ]);
  });

  it('merges consecutive list items into one list', () => {
    const item = (text: string): PtBlock => ({
      _type: 'block',
      listItem: 'bullet',
      children: [span(text)],
    });
    const [list, ...rest] = portableTextToRichText([item('a'), item('b')]);
    expect(rest).toEqual([]);
    expect(list).toMatchObject({ type: 'list', ordered: false });
    expect(list?.type === 'list' && list.items).toHaveLength(2);
  });

  it('drops links with unsafe protocols but keeps their text', () => {
    const block: PtBlock = {
      _type: 'block',
      markDefs: [{ _key: 'k', _type: 'link', href: 'javascript:alert(1)' }],
      children: [span('click', ['k'])],
    };
    expect(portableTextToRichText([block])).toEqual([
      { type: 'paragraph', children: [{ type: 'text', text: 'click' }] },
    ]);
  });

  it('keeps https links and skips unknown block types and empty blocks', () => {
    const link: PtBlock = {
      _type: 'block',
      markDefs: [{ _key: 'k', _type: 'link', href: 'https://example.org' }],
      children: [span('site', ['k'])],
    };
    const unknown = { _type: 'image' } as unknown as PtBlock;
    const empty: PtBlock = { _type: 'block', children: [span('')] };
    expect(portableTextToRichText([link, unknown, empty])).toEqual([
      {
        type: 'paragraph',
        children: [{ type: 'link', href: 'https://example.org', text: 'site' }],
      },
    ]);
  });

  it('maps the Studio "malayalam" paragraph style to a Malayalam paragraph', () => {
    const block: PtBlock = { _type: 'block', style: 'malayalam', children: [span('മലയാളം')] };
    expect(portableTextToRichText([block])[0]).toMatchObject({ type: 'paragraph', lang: 'ml' });
  });

  it('keeps the Malayalam language tag', () => {
    const block: PtBlock = { _type: 'block', lang: 'ml', children: [span('മലയാളം')] };
    expect(portableTextToRichText([block])[0]).toMatchObject({ lang: 'ml' });
  });

  it('handles null input', () => {
    expect(portableTextToRichText(null)).toEqual([]);
  });
});

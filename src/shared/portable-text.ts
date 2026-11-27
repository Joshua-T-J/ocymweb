import type { RichBlock, RichText } from '../app/core/content/content.schema';

/** Minimal shape of the Sanity Portable Text we accept. Anything else is dropped, never rendered. */
export interface PtSpan {
  readonly _type: 'span';
  readonly text: string;
  readonly marks?: readonly string[];
}
export interface PtMarkDef {
  readonly _key: string;
  readonly _type: string;
  readonly href?: string;
}
export interface PtBlock {
  readonly _type: 'block';
  readonly style?: string;
  readonly listItem?: 'bullet' | 'number';
  readonly lang?: string;
  readonly children?: readonly (PtSpan | { readonly _type: string })[];
  readonly markDefs?: readonly PtMarkDef[];
}

type Inline = RichBlock extends infer B ? (B extends { children: infer C } ? C : never) : never;
type InlineNode = Inline extends readonly (infer N)[] ? N : never;

const SAFE_HREF = /^(https:\/\/|mailto:|tel:)/;

function isSpan(node: { readonly _type: string }): node is PtSpan {
  return node._type === 'span' && typeof (node as PtSpan).text === 'string';
}

function toInline(block: PtBlock): InlineNode[] {
  const defs = new Map((block.markDefs ?? []).map((def) => [def._key, def]));
  const result: InlineNode[] = [];
  for (const child of block.children ?? []) {
    if (!isSpan(child) || child.text.length === 0) {
      continue;
    }
    const marks = child.marks ?? [];
    const linkDef = marks.map((mark) => defs.get(mark)).find((def) => def?._type === 'link');
    if (linkDef?.href && SAFE_HREF.test(linkDef.href)) {
      result.push({ type: 'link', href: linkDef.href, text: child.text });
      continue;
    }
    const node: InlineNode = { type: 'text', text: child.text };
    if (marks.includes('strong')) {
      (node as { bold?: boolean }).bold = true;
    }
    if (marks.includes('em')) {
      (node as { italic?: boolean }).italic = true;
    }
    result.push(node);
  }
  return result;
}

/** Converts Portable Text into the small, closed AST the app renders. Unknown content is skipped. */
export function portableTextToRichText(blocks: readonly PtBlock[] | null | undefined): RichText {
  const output: RichText = [];
  for (const block of blocks ?? []) {
    if (block._type !== 'block') {
      continue;
    }
    const inline = toInline(block);
    if (inline.length === 0) {
      continue;
    }
    if (block.listItem) {
      const ordered = block.listItem === 'number';
      const last = output[output.length - 1];
      if (last?.type === 'list' && last.ordered === ordered) {
        last.items.push(inline);
      } else {
        output.push({ type: 'list', ordered, items: [inline] });
      }
      continue;
    }
    if (block.style === 'h2' || block.style === 'h3') {
      output.push({
        type: 'heading',
        level: block.style === 'h2' ? 2 : 3,
        children: inline,
      });
      continue;
    }
    // Studio has no per-block language field, so editors pick the "Malayalam" paragraph style.
    const lang = block.style === 'malayalam' ? 'ml' : block.lang;
    output.push(
      lang === 'ml' || lang === 'en'
        ? { type: 'paragraph', lang, children: inline }
        : { type: 'paragraph', children: inline },
    );
  }
  return output;
}

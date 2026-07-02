import { describe, expect, it } from '@jest/globals';
import { parse } from '../parser';

function types(md: string): string[] {
  return parse(md).map((t) => t.type);
}

describe('parse', () => {
  it('parses headings', () => {
    expect(types('# Heading')).toEqual(
      expect.arrayContaining(['heading_open', 'inline', 'heading_close'])
    );
  });

  it('parses GFM tables', () => {
    const t = types('| a | b |\n| --- | --- |\n| 1 | 2 |');
    expect(t).toContain('table_open');
    expect(t).toContain('thead_open');
    expect(t).toContain('tbody_open');
  });

  it('captures the language of a fenced code block', () => {
    const fence = parse('```ts\nconst x = 1;\n```').find(
      (t) => t.type === 'fence'
    );
    expect(fence?.info).toBe('ts');
    expect(fence?.content).toContain('const x = 1;');
  });

  it('parses strikethrough as GFM', () => {
    const inline = parse('~~gone~~').find((t) => t.type === 'inline');
    expect(inline?.children?.some((c) => c.type === 's_open')).toBe(true);
  });

  it('parses bullet and ordered lists', () => {
    expect(types('- a\n- b')).toContain('bullet_list_open');
    expect(types('1. a\n2. b')).toContain('ordered_list_open');
  });

  it('does not parse raw HTML into html tokens', () => {
    // html: false means the tag is treated as text, not an html_block.
    expect(types('<script>alert(1)</script>')).not.toContain('html_block');
  });
});

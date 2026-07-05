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

  it('parses all six heading levels with the right tag', () => {
    for (let level = 1; level <= 6; level += 1) {
      const open = parse(`${'#'.repeat(level)} Title`).find(
        (t) => t.type === 'heading_open'
      );
      expect(open?.tag).toBe(`h${level}`);
    }
  });

  it('parses horizontal rules', () => {
    expect(types('---')).toContain('hr');
    expect(types('***')).toContain('hr');
  });

  it('parses blockquotes', () => {
    expect(types('> quoted')).toContain('blockquote_open');
  });

  it('parses indented (4-space) code blocks', () => {
    const code = parse('    const x = 1;').find((t) => t.type === 'code_block');
    expect(code?.content).toContain('const x = 1;');
  });

  it('linkifies bare URLs into link tokens', () => {
    const inline = parse('visit https://example.com now').find(
      (t) => t.type === 'inline'
    );
    const link = inline?.children?.find((c) => c.type === 'link_open');
    expect(link?.attrGet('href')).toBe('https://example.com');
  });

  it('parses angle-bracket autolinks', () => {
    const inline = parse('<https://example.com>').find(
      (t) => t.type === 'inline'
    );
    expect(inline?.children?.some((c) => c.type === 'link_open')).toBe(true);
  });

  it('parses nested lists', () => {
    const t = types('- a\n  - b\n  - c');
    // A nested bullet list produces two bullet_list_open tokens.
    expect(t.filter((x) => x === 'bullet_list_open').length).toBe(2);
  });

  it('records a custom start index for ordered lists', () => {
    const open = parse('3. three\n4. four').find(
      (t) => t.type === 'ordered_list_open'
    );
    expect(String(open?.attrGet('start'))).toBe('3');
  });

  it('parses hard line breaks', () => {
    const inline = parse('line one  \nline two').find(
      (t) => t.type === 'inline'
    );
    expect(inline?.children?.some((c) => c.type === 'hardbreak')).toBe(true);
  });

  it('records column alignment on table cells', () => {
    const th = parse('| a | b |\n| :-- | --: |\n| 1 | 2 |').find(
      (t) => t.type === 'th_open' && (t.attrGet('style') ?? '').includes('left')
    );
    expect(th).toBeDefined();
  });
});

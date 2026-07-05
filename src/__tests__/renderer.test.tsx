import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Image, Linking, Text, View } from 'react-native';
import { parse } from '../parser';
import { renderTokens, type RenderContext } from '../renderer';
import { mergeStyles } from '../styles';

// Avoid loading the ESM syntax-highlighting dependency in the test environment.
// Returning null forces the renderer's plain-monospace fallback, which still
// preserves the code text we assert on.
jest.mock('../highlighter', () => ({
  highlightCode: () => null,
  canHighlight: () => false,
}));

function render(md: string, onLinkPress?: (url: string) => boolean) {
  const ctx: RenderContext = { styles: mergeStyles(undefined), onLinkPress };
  return renderTokens(parse(md), ctx);
}

interface Visited {
  text?: string;
  type?: unknown;
  onPress?: unknown;
}

function walk(node: unknown, visit: (v: Visited) => void): void {
  if (node == null || typeof node === 'boolean') {
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((child) => walk(child, visit));
    return;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    visit({ text: String(node) });
    return;
  }
  if (typeof node === 'object' && 'props' in node) {
    const el = node as { type: unknown; props: { [k: string]: unknown } };
    visit({ type: el.type, onPress: el.props?.onPress });
    walk(el.props?.children, visit);
  }
}

function textOf(node: unknown): string {
  let out = '';
  walk(node, (v) => {
    if (v.text) {
      out += v.text;
    }
  });
  return out;
}

function countType(node: unknown, comp: unknown): number {
  let count = 0;
  walk(node, (v) => {
    if (v.type === comp) {
      count += 1;
    }
  });
  return count;
}

function firstOnPress(
  node: unknown
): ((...args: unknown[]) => unknown) | undefined {
  let found: ((...args: unknown[]) => unknown) | undefined;
  walk(node, (v) => {
    if (!found && typeof v.onPress === 'function') {
      found = v.onPress as (...args: unknown[]) => unknown;
    }
  });
  return found;
}

/** Collect every `textAlign` value found in the element tree's styles. */
function collectTextAligns(node: unknown): string[] {
  const out: string[] = [];
  const visitStyle = (style: unknown): void => {
    if (Array.isArray(style)) {
      style.forEach(visitStyle);
    } else if (style && typeof style === 'object') {
      const ta = (style as { textAlign?: unknown }).textAlign;
      if (typeof ta === 'string') {
        out.push(ta);
      }
    }
  };
  const recurse = (n: unknown): void => {
    if (n == null || typeof n === 'boolean') {
      return;
    }
    if (Array.isArray(n)) {
      n.forEach(recurse);
      return;
    }
    if (typeof n === 'object' && 'props' in n) {
      const el = n as { props: { style?: unknown; children?: unknown } };
      visitStyle(el.props?.style);
      recurse(el.props?.children);
    }
  };
  recurse(node);
  return out;
}

describe('renderTokens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders heading text', () => {
    const tree = render('# Hello world');
    expect(textOf(tree)).toContain('Hello world');
    expect(countType(tree, Text)).toBeGreaterThan(0);
  });

  it('renders all six heading levels', () => {
    for (let level = 1; level <= 6; level += 1) {
      const tree = render(`${'#'.repeat(level)} Level ${level}`);
      expect(textOf(tree)).toContain(`Level ${level}`);
    }
  });

  it('renders emphasis, strikethrough, and inline code text', () => {
    const tree = render('**bold** _italic_ ~~struck~~ `code`');
    const text = textOf(tree);
    expect(text).toContain('bold');
    expect(text).toContain('italic');
    expect(text).toContain('struck');
    expect(text).toContain('code');
  });

  it('renders bullet lists with a bullet marker', () => {
    const text = textOf(render('- alpha\n- beta'));
    expect(text).toContain('\u2022');
    expect(text).toContain('alpha');
    expect(text).toContain('beta');
  });

  it('renders ordered lists with numbers', () => {
    const text = textOf(render('1. one\n2. two'));
    expect(text).toContain('1.');
    expect(text).toContain('2.');
    expect(text).toContain('one');
    expect(text).toContain('two');
  });

  it('renders task lists with checkbox markers and strips the source marker', () => {
    const text = textOf(render('- [x] done\n- [ ] todo'));
    expect(text).toContain('\u2611'); // checked
    expect(text).toContain('\u2610'); // unchecked
    expect(text).toContain('done');
    expect(text).toContain('todo');
    expect(text).not.toContain('[x]');
    expect(text).not.toContain('[ ]');
  });

  it('renders nested lists including the inner items', () => {
    const text = textOf(render('- outer\n  - inner1\n  - inner2'));
    expect(text).toContain('outer');
    expect(text).toContain('inner1');
    expect(text).toContain('inner2');
  });

  it('renders ordered lists starting from a custom index', () => {
    const text = textOf(render('3. three\n4. four'));
    expect(text).toContain('3.');
    expect(text).toContain('4.');
    expect(text).toContain('three');
    expect(text).toContain('four');
  });

  it('renders a horizontal rule as a View', () => {
    const before = countType(render('just text'), View);
    const after = countType(render('text\n\n---\n\nmore'), View);
    expect(after).toBeGreaterThan(before);
  });

  it('renders an indented code block', () => {
    const text = textOf(render('    const y = 2;'));
    expect(text).toContain('const y = 2;');
  });

  it('renders a hard line break as a newline', () => {
    const text = textOf(render('line one  \nline two'));
    expect(text).toContain('\n');
    expect(text).toContain('line one');
    expect(text).toContain('line two');
  });

  it('renders emphasis nested inside a link and keeps it pressable', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    const tree = render('[**bold link**](https://example.com)');
    expect(textOf(tree)).toContain('bold link');
    firstOnPress(tree)?.();
    expect(spy).toHaveBeenCalledWith('https://example.com');
  });

  it('makes a linkified bare URL pressable', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    firstOnPress(render('see https://example.com here'))?.();
    expect(spy).toHaveBeenCalledWith('https://example.com');
  });

  it('opens safe mailto links on press', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    firstOnPress(render('[mail](mailto:hi@example.com)'))?.();
    expect(spy).toHaveBeenCalledWith('mailto:hi@example.com');
  });

  it('renders blockquotes inside a View', () => {
    const tree = render('> quoted');
    expect(textOf(tree)).toContain('quoted');
    expect(countType(tree, View)).toBeGreaterThan(0);
  });

  it('renders table cell content', () => {
    const tree = render('| H1 | H2 |\n| --- | --- |\n| a | b |');
    const text = textOf(tree);
    expect(text).toContain('H1');
    expect(text).toContain('H2');
    expect(text).toContain('a');
    expect(text).toContain('b');
  });

  it('applies column alignment to table cells', () => {
    const tree = render('| a | b |\n| :-- | --: |\n| 1 | 2 |');
    const aligns = collectTextAligns(tree);
    expect(aligns).toContain('left');
    expect(aligns).toContain('right');
  });

  it('renders fenced code text via the fallback path', () => {
    const text = textOf(render('```js\nconst x = 1;\n```'));
    expect(text).toContain('const x = 1;');
  });

  it('renders a safe standalone image as an Image', () => {
    const tree = render('![alt](https://example.com/pic.png)');
    expect(countType(tree, Image)).toBe(1);
  });

  it('does not render an image with an unsafe src', () => {
    const tree = render('![alt](javascript:alert(1))');
    expect(countType(tree, Image)).toBe(0);
  });

  it('opens safe links on press', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    const press = firstOnPress(render('[link](https://example.com)'));
    expect(press).toBeDefined();
    press?.();
    expect(spy).toHaveBeenCalledWith('https://example.com');
  });

  it('lets onLinkPress prevent the default open by returning false', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    const press = firstOnPress(
      render('[link](https://example.com)', () => false)
    );
    press?.();
    expect(spy).not.toHaveBeenCalled();
  });

  it('never opens unsafe link schemes', () => {
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    const press = firstOnPress(render('[x](javascript:alert(1))'));
    press?.();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('mergeStyles', () => {
  it('merges user overrides on top of defaults', () => {
    const merged = mergeStyles({ paragraph: { color: 'red' } });
    expect(Array.isArray(merged.paragraph)).toBe(true);
    expect((merged.paragraph as unknown[])[1]).toEqual({ color: 'red' });
  });

  it('returns default styles when no overrides are given', () => {
    const merged = mergeStyles(undefined);
    expect(merged.paragraph).toBeDefined();
  });
});

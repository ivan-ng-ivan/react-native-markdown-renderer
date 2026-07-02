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

describe('renderTokens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders heading text', () => {
    const tree = render('# Hello world');
    expect(textOf(tree)).toContain('Hello world');
    expect(countType(tree, Text)).toBeGreaterThan(0);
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

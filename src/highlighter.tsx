import React from 'react';
import { Text, type TextStyle } from 'react-native';
import { common, createLowlight } from 'lowlight';

const lowlight = createLowlight(common);

// GitHub-light-inspired color theme, keyed by highlight.js scope
// (the class name with the `hljs-` prefix removed).
const theme: Record<string, string> = {
  'keyword': '#cf222e',
  'selector-tag': '#116329',
  'built_in': '#0550ae',
  'builtin-name': '#0550ae',
  'type': '#953800',
  'class': '#953800',
  'literal': '#0550ae',
  'number': '#0550ae',
  'regexp': '#0a3069',
  'string': '#0a3069',
  'meta-string': '#0a3069',
  'symbol': '#0550ae',
  'function': '#8250df',
  'title': '#8250df',
  'comment': '#6e7781',
  'quote': '#6e7781',
  'doctag': '#cf222e',
  'meta': '#6e7781',
  'meta-keyword': '#cf222e',
  'section': '#0550ae',
  'tag': '#116329',
  'name': '#116329',
  'attr': '#0550ae',
  'attribute': '#0550ae',
  'variable': '#e36209',
  'template-variable': '#e36209',
  'template-tag': '#cf222e',
  'selector-id': '#0550ae',
  'selector-class': '#8250df',
  'selector-attr': '#8250df',
  'selector-pseudo': '#8250df',
  'bullet': '#0550ae',
  'link': '#0969da',
  'addition': '#116329',
  'deletion': '#cf222e',
};

interface HastText {
  type: 'text';
  value: string;
}
interface HastElement {
  type: 'element';
  tagName: string;
  properties?: { className?: string[] | string };
  children: HastNode[];
}
type HastNode = HastText | HastElement | { type: string };

function colorFor(
  className: string[] | string | undefined
): string | undefined {
  if (!className) {
    return undefined;
  }
  const list = Array.isArray(className) ? className : [className];
  for (const raw of list) {
    const scope = raw.startsWith('hljs-') ? raw.slice(5) : raw;
    if (theme[scope]) {
      return theme[scope];
    }
  }
  return undefined;
}

/**
 * Whether a language identifier can be syntax highlighted.
 * Accepts language names and aliases registered with the common language set.
 */
export function canHighlight(language: string | undefined): boolean {
  return !!language && lowlight.registered(language);
}

/**
 * Highlight `code` for the given `language`, returning React Native `Text`
 * spans. Returns `null` when the language is unknown so the caller can fall
 * back to plain monospace rendering.
 */
export function highlightCode(
  code: string,
  language: string | undefined,
  baseStyle: TextStyle | undefined
): React.ReactNode | null {
  if (!language || !lowlight.registered(language)) {
    return null;
  }

  let tree: { children: HastNode[] };
  try {
    tree = lowlight.highlight(language, code) as unknown as {
      children: HastNode[];
    };
  } catch {
    return null;
  }

  let key = 0;
  const renderNodes = (
    nodes: HastNode[],
    inheritedColor: string | undefined
  ): React.ReactNode[] =>
    nodes.map((node): React.ReactNode => {
      if (node.type === 'text') {
        return (node as HastText).value;
      }
      if (node.type === 'element') {
        const el = node as HastElement;
        const color = colorFor(el.properties?.className) ?? inheritedColor;
        return (
          <Text key={key++} style={color ? { color } : undefined}>
            {renderNodes(el.children, color)}
          </Text>
        );
      }
      return null;
    });

  return <Text style={baseStyle}>{renderNodes(tree.children, undefined)}</Text>;
}

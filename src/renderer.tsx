import React from 'react';
import {
  Image,
  Linking,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { Token } from './parser';
import { isSafeUri } from './sanitize';
import { highlightCode } from './highlighter';

const localStyles = StyleSheet.create({
  itemContent: { flex: 1 },
});

export interface RenderContext {
  styles: Record<string, unknown>;
  onLinkPress?: (url: string) => boolean;
}

interface MdNode {
  token: Token;
  children: MdNode[];
}

/**
 * Convert markdown-it's flat token stream into a nested node tree using the
 * tokens' `nesting` markers (`1` open, `-1` close, `0` self-contained).
 */
function buildTree(tokens: Token[]): MdNode[] {
  const rootChildren: MdNode[] = [];
  const stack: MdNode[][] = [rootChildren];

  for (const token of tokens) {
    const top = stack[stack.length - 1]!;
    if (token.nesting === 1) {
      const node: MdNode = { token, children: [] };
      top.push(node);
      stack.push(node.children);
    } else if (token.nesting === -1) {
      stack.pop();
    } else {
      top.push({ token, children: [] });
    }
  }

  return rootChildren;
}

function ts(ctx: RenderContext, key: string): StyleProp<TextStyle> {
  return ctx.styles[key] as StyleProp<TextStyle>;
}
function vs(ctx: RenderContext, key: string): StyleProp<ViewStyle> {
  return ctx.styles[key] as StyleProp<ViewStyle>;
}

function openUrl(url: string, ctx: RenderContext): void {
  if (ctx.onLinkPress) {
    const result = ctx.onLinkPress(url);
    if (result === false) {
      return;
    }
  }
  if (!isSafeUri(url)) {
    return;
  }
  Linking.openURL(url).catch(() => {
    // Ignore failures to open (e.g. no handler for the scheme).
  });
}

// ---------------------------------------------------------------------------
// Inline rendering
// ---------------------------------------------------------------------------

interface InlineFrame {
  styleKeys: string[];
  href?: string;
  nodes: React.ReactNode[];
}

/** Render an inline token's children (text, emphasis, links, code) as nodes. */
function renderInline(
  tokens: Token[],
  ctx: RenderContext,
  keyPrefix: string
): React.ReactNode[] {
  const root: InlineFrame = { styleKeys: [], nodes: [] };
  const stack: InlineFrame[] = [root];
  let counter = 0;

  const pushNode = (node: React.ReactNode) => {
    stack[stack.length - 1]!.nodes.push(node);
  };

  for (const token of tokens) {
    switch (token.type) {
      case 'text':
        pushNode(token.content);
        break;
      case 'softbreak':
        pushNode(' ');
        break;
      case 'hardbreak':
        pushNode('\n');
        break;
      case 'code_inline':
        pushNode(
          <Text
            key={`${keyPrefix}-c${counter++}`}
            style={ts(ctx, 'code_inline')}
          >
            {token.content}
          </Text>
        );
        break;
      case 'strong_open':
        stack.push({ styleKeys: ['strong'], nodes: [] });
        break;
      case 'em_open':
        stack.push({ styleKeys: ['em'], nodes: [] });
        break;
      case 's_open':
        stack.push({ styleKeys: ['strikethrough'], nodes: [] });
        break;
      case 'link_open':
        stack.push({
          styleKeys: ['link'],
          href: token.attrGet('href') ?? undefined,
          nodes: [],
        });
        break;
      case 'strong_close':
      case 'em_close':
      case 's_close':
      case 'link_close': {
        if (stack.length > 1) {
          const frame = stack.pop()!;
          const style = frame.styleKeys.map((k) => ts(ctx, k));
          const href = frame.href;
          pushNode(
            <Text
              key={`${keyPrefix}-s${counter++}`}
              style={style}
              onPress={href != null ? () => openUrl(href, ctx) : undefined}
            >
              {frame.nodes}
            </Text>
          );
        }
        break;
      }
      case 'image': {
        // Inline images cannot be nested inside <Text> reliably; fall back to
        // the alt text. Standalone images are handled at the block level.
        const alt = token.content;
        if (alt) {
          pushNode(alt);
        }
        break;
      }
      default:
        // html_inline and any unknown inline tokens are ignored.
        break;
    }
  }

  return root.nodes;
}

/** If an inline token contains exactly one image, return that image token. */
function soleImage(inline: Token | undefined): Token | undefined {
  if (!inline || !inline.children) {
    return undefined;
  }
  const meaningful = inline.children.filter(
    (t) => !(t.type === 'text' && t.content.trim() === '')
  );
  if (meaningful.length === 1 && meaningful[0]!.type === 'image') {
    return meaningful[0];
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Task list detection
// ---------------------------------------------------------------------------

interface TaskInfo {
  isTask: boolean;
  checked: boolean;
}

/** Detect and strip a leading GFM task-list marker from a list item. */
function extractTask(itemChildren: MdNode[]): TaskInfo {
  const firstInline = findFirstInline(itemChildren);
  if (!firstInline || !firstInline.children || !firstInline.children[0]) {
    return { isTask: false, checked: false };
  }
  const first = firstInline.children[0];
  if (first.type !== 'text') {
    return { isTask: false, checked: false };
  }
  const match = /^\[([ xX])\]\s+/.exec(first.content);
  if (!match) {
    return { isTask: false, checked: false };
  }
  // Strip the marker from the text content in place.
  first.content = first.content.slice(match[0].length);
  return { isTask: true, checked: match[1]!.toLowerCase() === 'x' };
}

function findFirstInline(nodes: MdNode[]): Token | undefined {
  for (const node of nodes) {
    if (node.token.type === 'inline') {
      return node.token;
    }
    const nested = findFirstInline(node.children);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Block rendering
// ---------------------------------------------------------------------------

const HEADING_STYLE: Record<string, string> = {
  h1: 'heading1',
  h2: 'heading2',
  h3: 'heading3',
  h4: 'heading4',
  h5: 'heading5',
  h6: 'heading6',
};

function renderBlockNodes(
  nodes: MdNode[],
  ctx: RenderContext,
  keyPrefix: string
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  nodes.forEach((node, index) => {
    const rendered = renderBlockNode(node, ctx, `${keyPrefix}-${index}`);
    if (rendered != null) {
      out.push(rendered);
    }
  });
  return out;
}

function renderBlockNode(
  node: MdNode,
  ctx: RenderContext,
  key: string
): React.ReactNode {
  const { token, children } = node;

  switch (token.type) {
    case 'heading_open': {
      const styleKey = HEADING_STYLE[token.tag] ?? 'heading1';
      const inline = children[0]?.token;
      return (
        <Text key={key} style={[ts(ctx, 'body'), ts(ctx, styleKey)]}>
          {inline?.children ? renderInline(inline.children, ctx, key) : null}
        </Text>
      );
    }
    case 'paragraph_open': {
      const inline = children[0]?.token;
      const image = soleImage(inline);
      if (image) {
        const src = image.attrGet('src') ?? '';
        if (isSafeUri(src)) {
          return (
            <Image
              key={key}
              source={{ uri: src }}
              style={ctx.styles.image as StyleProp<ImageStyle>}
              accessibilityLabel={image.content || undefined}
            />
          );
        }
        return null;
      }
      return (
        <Text key={key} style={[ts(ctx, 'body'), ts(ctx, 'paragraph')]}>
          {inline?.children ? renderInline(inline.children, ctx, key) : null}
        </Text>
      );
    }
    case 'blockquote_open':
      return (
        <View key={key} style={vs(ctx, 'blockquote')}>
          {renderBlockNodes(children, ctx, key)}
        </View>
      );
    case 'bullet_list_open':
      return (
        <View key={key} style={vs(ctx, 'bullet_list')}>
          {renderListItems(children, ctx, key, null)}
        </View>
      );
    case 'ordered_list_open': {
      const startAttr = token.attrGet('start');
      const start = startAttr ? parseInt(startAttr, 10) : 1;
      return (
        <View key={key} style={vs(ctx, 'ordered_list')}>
          {renderListItems(children, ctx, key, start)}
        </View>
      );
    }
    case 'hr':
      return <View key={key} style={vs(ctx, 'hr')} />;
    case 'code_block':
      return (
        <View key={key} style={vs(ctx, 'code_block')}>
          <Text style={ts(ctx, 'code_block_text')}>
            {token.content.replace(/\n$/, '')}
          </Text>
        </View>
      );
    case 'fence': {
      const language = token.info.trim().split(/\s+/)[0];
      const code = token.content.replace(/\n$/, '');
      const highlighted = highlightCode(
        code,
        language,
        ctx.styles.code_block_text as TextStyle
      );
      return (
        <View key={key} style={vs(ctx, 'fence')}>
          {highlighted ?? (
            <Text style={ts(ctx, 'code_block_text')}>{code}</Text>
          )}
        </View>
      );
    }
    case 'table_open':
      return (
        <View key={key} style={vs(ctx, 'table')}>
          {renderBlockNodes(children, ctx, key)}
        </View>
      );
    case 'thead_open':
      return (
        <View key={key} style={vs(ctx, 'thead')}>
          {renderBlockNodes(children, ctx, key)}
        </View>
      );
    case 'tbody_open':
      return (
        <View key={key} style={vs(ctx, 'tbody')}>
          {renderBlockNodes(children, ctx, key)}
        </View>
      );
    case 'tr_open':
      return (
        <View key={key} style={vs(ctx, 'tr')}>
          {renderBlockNodes(children, ctx, key)}
        </View>
      );
    case 'th_open':
    case 'td_open': {
      const isHeader = token.type === 'th_open';
      const inline = children[0]?.token;
      const align = alignmentFor(token);
      return (
        <View key={key} style={vs(ctx, isHeader ? 'th' : 'td')}>
          <Text
            style={[
              ts(ctx, isHeader ? 'th_text' : 'td_text'),
              align ? { textAlign: align } : null,
            ]}
          >
            {inline?.children ? renderInline(inline.children, ctx, key) : null}
          </Text>
        </View>
      );
    }
    case 'inline':
      return (
        <Text key={key} style={[ts(ctx, 'body'), ts(ctx, 'paragraph')]}>
          {token.children ? renderInline(token.children, ctx, key) : null}
        </Text>
      );
    default:
      return null;
  }
}

function alignmentFor(token: Token): TextStyle['textAlign'] | undefined {
  const style = token.attrGet('style');
  if (!style) {
    return undefined;
  }
  if (style.includes('center')) {
    return 'center';
  }
  if (style.includes('right')) {
    return 'right';
  }
  if (style.includes('left')) {
    return 'left';
  }
  return undefined;
}

function renderListItems(
  items: MdNode[],
  ctx: RenderContext,
  keyPrefix: string,
  orderedStart: number | null
): React.ReactNode[] {
  let index = orderedStart ?? 0;
  const out: React.ReactNode[] = [];

  items.forEach((item, i) => {
    if (item.token.type !== 'list_item_open') {
      return;
    }
    const key = `${keyPrefix}-li${i}`;
    const task = extractTask(item.children);
    let marker: string;
    if (task.isTask) {
      marker = task.checked ? '\u2611' : '\u2610'; // ☑ / ☐
    } else if (orderedStart != null) {
      marker = `${index}.`;
      index += 1;
    } else {
      marker = '\u2022'; // •
    }

    out.push(
      <View key={key} style={vs(ctx, 'list_item')}>
        <Text
          style={ts(
            ctx,
            orderedStart != null ? 'list_item_number' : 'list_item_bullet'
          )}
        >
          {marker}{' '}
        </Text>
        <View style={localStyles.itemContent}>
          {renderBlockNodes(item.children, ctx, key)}
        </View>
      </View>
    );
  });

  return out;
}

/** Render a parsed token stream into a React Native element tree. */
export function renderTokens(
  tokens: Token[],
  ctx: RenderContext
): React.ReactNode {
  const tree = buildTree(tokens);
  return renderBlockNodes(tree, ctx, 'md');
}

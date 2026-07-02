import React from 'react';
import { View } from 'react-native';
import { parse } from './parser';
import { renderTokens, type RenderContext } from './renderer';
import { mergeStyles } from './styles';
import type { MarkdownProps } from './types';

/**
 * Render Markdown text as React Native views (display only).
 *
 * ```tsx
 * <Markdown>{`# Hello\n\nSome **bold** text.`}</Markdown>
 * ```
 */
export function Markdown({
  children,
  value,
  styles,
  onLinkPress,
}: MarkdownProps): React.ReactElement {
  const source = value ?? children ?? '';

  const merged = React.useMemo(() => mergeStyles(styles), [styles]);
  const content = React.useMemo(() => {
    const tokens = parse(source);
    const ctx: RenderContext = { styles: merged, onLinkPress };
    return renderTokens(tokens, ctx);
  }, [source, merged, onLinkPress]);

  return <View>{content}</View>;
}

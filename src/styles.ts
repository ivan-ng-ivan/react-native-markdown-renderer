import { Platform, StyleSheet } from 'react-native';
import type { MarkdownStyles } from './types';

const monospace = Platform.select({ ios: 'Menlo', android: 'monospace' });

/** Built-in default styles for each Markdown element. */
export const defaultStyles = StyleSheet.create({
  body: {
    color: '#1f2328',
  },
  heading1: {
    fontSize: 30,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
  },
  heading2: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  heading3: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
  },
  heading4: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  heading5: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  heading6: {
    fontSize: 13,
    fontWeight: '700',
    color: '#59636e',
    marginTop: 10,
    marginBottom: 4,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    marginTop: 4,
    marginBottom: 10,
  },
  strong: {
    fontWeight: '700',
  },
  em: {
    fontStyle: 'italic',
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  link: {
    color: '#0969da',
    textDecorationLine: 'underline',
  },
  blockquote: {
    borderLeftWidth: 4,
    borderLeftColor: '#d0d7de',
    paddingLeft: 12,
    marginVertical: 8,
    opacity: 0.9,
  },
  bullet_list: {
    marginVertical: 4,
  },
  ordered_list: {
    marginVertical: 4,
  },
  list_item: {
    flexDirection: 'row',
    marginVertical: 2,
  },
  list_item_bullet: {
    fontSize: 16,
    lineHeight: 24,
    marginRight: 8,
  },
  list_item_number: {
    fontSize: 16,
    lineHeight: 24,
    marginRight: 8,
  },
  code_inline: {
    fontFamily: monospace,
    fontSize: 14,
    backgroundColor: '#eff1f3',
    color: '#1f2328',
    borderRadius: 4,
    paddingHorizontal: 4,
  },
  code_block: {
    backgroundColor: '#f6f8fa',
    borderRadius: 6,
    padding: 12,
    marginVertical: 8,
  },
  code_block_text: {
    fontFamily: monospace,
    fontSize: 13,
    lineHeight: 19,
    color: '#1f2328',
  },
  fence: {
    backgroundColor: '#f6f8fa',
    borderRadius: 6,
    padding: 12,
    marginVertical: 8,
  },
  hr: {
    backgroundColor: '#d0d7de',
    height: StyleSheet.hairlineWidth * 4,
    marginVertical: 12,
  },
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d0d7de',
    borderRadius: 6,
    marginVertical: 8,
  },
  thead: {},
  tbody: {},
  th: {
    flex: 1,
    padding: 8,
    backgroundColor: '#f6f8fa',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d0d7de',
  },
  tr: {
    flexDirection: 'row',
  },
  td: {
    flex: 1,
    padding: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d0d7de',
  },
  th_text: {
    fontSize: 15,
    fontWeight: '700',
  },
  td_text: {
    fontSize: 15,
  },
  image: {
    width: '100%',
    height: 200,
    resizeMode: 'contain',
    marginVertical: 8,
  },
  text: {},
});

/**
 * Merge user overrides on top of the defaults. Returns a plain object keyed by
 * style name where each value is `[defaultStyle, userStyle]` so React Native
 * flattens them with the user's taking precedence.
 */
export function mergeStyles(
  overrides: MarkdownStyles | undefined
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const keys = Object.keys(defaultStyles) as Array<keyof typeof defaultStyles>;
  for (const key of keys) {
    const base = defaultStyles[key];
    const override = overrides?.[key as keyof MarkdownStyles];
    result[key] = override ? [base, override] : base;
  }
  return result;
}

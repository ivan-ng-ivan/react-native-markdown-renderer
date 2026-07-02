import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

/**
 * Keys for styling individual Markdown elements. Each maps to a rendered
 * React Native element and may be overridden via the `styles` prop.
 */
export type MarkdownStyleKey =
  | 'body'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'heading4'
  | 'heading5'
  | 'heading6'
  | 'paragraph'
  | 'strong'
  | 'em'
  | 'strikethrough'
  | 'link'
  | 'blockquote'
  | 'bullet_list'
  | 'ordered_list'
  | 'list_item'
  | 'list_item_bullet'
  | 'list_item_number'
  | 'code_inline'
  | 'code_block'
  | 'code_block_text'
  | 'fence'
  | 'hr'
  | 'table'
  | 'thead'
  | 'tbody'
  | 'th'
  | 'tr'
  | 'td'
  | 'th_text'
  | 'td_text'
  | 'image'
  | 'text';

/** Per-element style overrides, merged over the built-in defaults. */
export type MarkdownStyles = Partial<
  Record<MarkdownStyleKey, TextStyle | ViewStyle | ImageStyle>
>;

export interface MarkdownProps {
  /** Markdown source. Alternative to `value`; ignored when `value` is set. */
  children?: string;
  /** Markdown source. Takes precedence over `children` when both are provided. */
  value?: string;
  /** Per-element style overrides, merged over the built-in defaults. */
  styles?: MarkdownStyles;
  /**
   * Called when a link is tapped, before the default handling.
   * Return `false` to prevent the library from opening the URL.
   */
  onLinkPress?: (url: string) => boolean;
}

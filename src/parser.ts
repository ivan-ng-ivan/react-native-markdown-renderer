import MarkdownIt from 'markdown-it';
import type { Token } from 'markdown-it/index.js';

/**
 * A configured markdown-it instance.
 *
 * - `html: false` — embedded raw HTML is not parsed or executed (security).
 * - `linkify: true` — bare URLs become links.
 * - `breaks: false` — single newlines are soft breaks (CommonMark behavior).
 *
 * GitHub Flavored Markdown features shipped with markdown-it core are enabled:
 * tables and strikethrough. Task lists are detected during rendering.
 */
const md: MarkdownIt = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: false,
  typographer: false,
});

/** Parse Markdown into a flat markdown-it token stream. */
export function parse(source: string): Token[] {
  return md.parse(source ?? '', {});
}

export type { Token };

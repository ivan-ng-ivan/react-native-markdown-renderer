# React Native Markdown Renderer — Design Spec

- **Date:** 2026-06-24
- **Status:** Approved
- **Author:** ivan-ng-ivan
- **Package:** `@ivan.ng/react-native-markdown-renderer`

## 1. Overview

A React Native library that takes Markdown text and renders it as native React
Native views (display only — no editing). Implemented in **pure TypeScript** with
no native modules, so output is identical on iOS and Android.

## 2. Goals & Non-Goals

### Goals
- Render Markdown as React Native components on iOS and Android.
- Support CommonMark + GitHub Flavored Markdown (GFM) as broadly as practical.
- Display-only (no editor).
- Full automated tests; one shared example app; MIT; npm-installable.

### Non-Goals
- Markdown editing / live input.
- Raw HTML passthrough, LaTeX math, Mermaid diagrams (deferred to a later version).
- Native (Obj-C/Kotlin) rendering — pure JS only.

## 3. Requirements Traceability

| # | Requirement | Decision |
|---|-------------|----------|
| 1 | iOS + Android, min OS | Pure JS; documented support **iOS 15+ / Android 15+** (no real OS floor) |
| 2 | RN 0.81, Node 22 | RN `0.81.0`, Node 22 via `.nvmrc` |
| 3 | Load + render Markdown | `<Markdown>` component parses and renders Markdown |
| 4 | Render only (no edit) | Display component only |
| 5 | Support as much Markdown as possible | CommonMark + GFM via `markdown-it` |
| 6 | Full tests | Jest unit + snapshot tests |
| 7 | iOS & Android example | One shared example app (runs on both) |
| 8 | npm install + pre-publish | builder-bob packaging + documented checklist |
| 9 | README + risk disclaimer | Usage docs + use-at-your-own-risk disclaimer |
| 10 | MIT LICENSE | MIT, holder "2026 ivan-ng-ivan" |
| 11 | Suitable .gitignore | RN-library `.gitignore` |

## 4. Architecture

**Pure TypeScript.** `markdown-it` parses Markdown into a token stream; a renderer
walks the tokens and emits React Native components. Code blocks are tokenized with
`lowlight` (highlight.js) and rendered as colored `Text` spans, with graceful
fallback to monospace when a language is unknown.

```
Markdown string
   │  parser.ts (markdown-it: GFM, linkify, typographer off)
   ▼
Token[] (flat, with nesting + inline children)
   │  renderer.tsx (stack-based walk) + renderRules
   ▼
React Native tree (Text / View / Image)
```

### 4.1 Files (`src/`)

- `index.tsx` — public exports (`Markdown`, types).
- `Markdown.tsx` — component: reads `children`/`value`, parses, renders.
- `parser.ts` — configures and memoizes the `markdown-it` instance.
- `renderer.tsx` — token-stream → React tree walker (block + inline).
- `renderRules.tsx` — per-token-type renderers (headings, lists, tables, code…).
- `highlighter.ts` — `lowlight` code tokenization → styled spans (+ theme).
- `sanitize.ts` — URL scheme sanitization (`isSafeUri`).
- `styles.ts` — default `StyleSheet`, merged with user overrides.
- `types.ts` — `MarkdownProps`, `MarkdownStyles`, etc.

### 4.2 Public API

```ts
export type MarkdownStyles = Partial<Record<MarkdownStyleKey, TextStyle | ViewStyle | ImageStyle>>;

export interface MarkdownProps {
  /** Markdown source (alternative to `value`). */
  children?: string;
  /** Markdown source (alternative to `children`). */
  value?: string;
  /** Per-element style overrides merged over the defaults. */
  styles?: MarkdownStyles;
  /** Intercept link taps. Return `false` to prevent the default open. */
  onLinkPress?: (url: string) => boolean;
}

export const Markdown: React.FC<MarkdownProps>;
```

- Links are opened with `Linking.openURL` **after** `isSafeUri` sanitization.
- `onLinkPress` runs first; returning `false` prevents the default open.

### 4.3 Supported Markdown (v1)

Headings 1–6, paragraphs, bold, italic, strikethrough, ordered/unordered lists,
task lists, blockquotes, tables, fenced & indented code blocks (with syntax
highlighting), inline code, links (sanitized), images, horizontal rules,
autolinks, hard/soft line breaks.

### 4.4 Security

`sanitize.ts` allows only safe URI schemes (`http`, `https`, `mailto`, `tel`) and
relative URLs; blocks `javascript:`, `data:`, and other unsafe schemes for both
links and images. Embedded HTML is not executed (markdown-it `html: false`).

## 5. Testing (Jest)

- `parser` produces expected token types for representative Markdown.
- `sanitize` blocks unsafe schemes, allows safe ones.
- `renderer`: each feature (headings, emphasis, lists, task lists, tables, code,
  links, images, blockquote, hr) renders the expected component tree
  (assertions + snapshots via `react-test-renderer`).
- `onLinkPress` is called and can prevent default; unsafe links are not opened.
- Custom `styles` overrides are applied.

## 6. Packaging & npm Publish Checklist

1. Scoped name `@ivan.ng/react-native-markdown-renderer`, `publishConfig.access=public`.
2. `nvm use` (Node 22) → `yarn` → `yarn prepare` (builder-bob) → `npm pack --dry-run`.
3. `npm login` (2FA or automation token) → `npm publish`.

## 7. Docs (README)

Install, quick start, props/API table, supported-Markdown list, customization
(styles + `onLinkPress`), platform support (iOS 15+/Android 15+), security note,
and a concise **use-at-your-own-risk** disclaimer (with acceptable-use +
indemnification) + MIT.

## 8. Identity / Git

- Nested inside the ReactNativeScreenshotDetector workspace folder, own git repo.
- Commits authored as `ivan-ng-ivan <35828230+ivan-ng-ivan@users.noreply.github.com>`.
- No GitHub remote / no publish until the user requests it.

# react-native-markdown-renderer

Render **Markdown** as native React Native views on **iOS & Android** — display
only. Pure JavaScript (no native modules), so output is identical on both
platforms.

## Features

- 📝 CommonMark + GitHub Flavored Markdown (tables, task lists, strikethrough)
- 🎨 Syntax-highlighted code blocks
- 🧩 Pure JS — no native linking, works with the New Architecture
- 🔒 Safe by default: unsafe link/image URLs (`javascript:`, `data:`) are blocked
- 🏷️ Fully typed, customizable styles

## Supported Markdown

Headings, bold, italic, strikethrough, ordered/unordered lists, task lists,
blockquotes, tables, fenced & indented code blocks (with syntax highlighting),
inline code, links, images, horizontal rules, autolinks, and line breaks.

> Not supported in this version: raw HTML passthrough, LaTeX math, and Mermaid
> diagrams.

## Platform support

| Platform | Supported |
| -------- | --------- |
| iOS      | 15+       |
| Android  | 15+       |

Because the library is pure JavaScript, it runs anywhere React Native 0.81 runs;
the versions above are the officially supported targets.

## Installation

```sh
npm install @ivan.ng/react-native-markdown-renderer
```

or

```sh
yarn add @ivan.ng/react-native-markdown-renderer
```

No native steps — there is no native code to link.

## Usage

```tsx
import { ScrollView } from 'react-native';
import { Markdown } from '@ivan.ng/react-native-markdown-renderer';

export default function Screen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Markdown>{`# Hello

Some **bold**, _italic_, and \`inline code\`.

- [x] Task done
- [ ] Task pending
`}</Markdown>
    </ScrollView>
  );
}
```

## Props

| Prop          | Type                            | Description                                                            |
| ------------- | ------------------------------- | ---------------------------------------------------------------------- |
| `children`    | `string`                        | Markdown source (alternative to `value`).                              |
| `value`       | `string`                        | Markdown source; takes precedence over `children`.                     |
| `styles`      | `MarkdownStyles`                | Per-element style overrides, merged over the defaults.                 |
| `onLinkPress` | `(url: string) => boolean`      | Called when a link is tapped. Return `false` to prevent the default open. |

## Customizing styles

```tsx
import { Markdown, type MarkdownStyles } from '@ivan.ng/react-native-markdown-renderer';

const styles: MarkdownStyles = {
  heading1: { color: '#7c3aed' },
  link: { color: '#2563eb' },
  code_block: { backgroundColor: '#0b1020' },
};

<Markdown styles={styles}>{markdown}</Markdown>;
```

The exported `defaultStyles` object lists every styleable element key.

## Handling links

Links open with React Native's `Linking` API after the URL is sanitized. Provide
`onLinkPress` to intercept taps:

```tsx
<Markdown
  onLinkPress={(url) => {
    navigateInApp(url);
    return false; // prevent the default external open
  }}
>
  {markdown}
</Markdown>
```

## Security

Untrusted Markdown can contain unsafe URLs. This library only allows the `http`,
`https`, `mailto`, and `tel` schemes (plus relative URLs) for links and images;
`javascript:`, `data:`, and similar schemes are blocked. Embedded raw HTML is not
executed.

## Disclaimer

This library is provided "as is" under the [MIT License](LICENSE), without
warranty of any kind — **you use it at your own risk**. You are solely
responsible for ensuring your use of it (including any Markdown content you
render) complies with all applicable laws, regulations, app-store policies, and
privacy requirements. The author accepts no liability for any loss, damage, data
leak, hack, or legal consequence arising from its use. **By installing or using
this library, you agree to accept that risk yourself.**

**Acceptable use.** You agree not to use this library for any unlawful purpose,
or in any manner that infringes the privacy, intellectual-property, or other
rights of any person.

**Indemnification.** To the fullest extent permitted by law, you agree to
indemnify and hold harmless the author from any claims, damages, liabilities,
losses, or expenses (including legal fees) arising out of or related to your use
of this library or your violation of any law or third-party right.

## License

[MIT](LICENSE) © 2026 ivan-ng-ivan

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)

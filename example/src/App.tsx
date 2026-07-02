import { SafeAreaView, ScrollView, StyleSheet } from 'react-native';
import { Markdown } from '@ivan.ng/react-native-markdown-renderer';

const SAMPLE = `# Markdown Renderer

A **pure JavaScript** Markdown renderer for _React Native_ — works on iOS & Android.

## Text formatting

You can write **bold**, _italic_, ~~strikethrough~~, and \`inline code\`.
Autolinks like https://reactnative.dev work too, and [named links](https://github.com).

## Lists

- Bullet one
- Bullet two
  - Nested bullet
1. First
2. Second

## Task list

- [x] Parse Markdown
- [x] Render on iOS & Android
- [ ] Take over the world

## Blockquote

> Markdown makes formatted text simple.
> Even across multiple lines.

## Table

| Feature | iOS | Android |
| ------- | :-: | :-----: |
| Headings | ✅ | ✅ |
| Tables   | ✅ | ✅ |

## Code

\`\`\`ts
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
\`\`\`

---

Made with react-native-markdown-renderer.
`;

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Markdown
          onLinkPress={(url) => {
            console.log('Link pressed:', url);
            return true;
          }}
        >
          {SAMPLE}
        </Markdown>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    padding: 16,
  },
});

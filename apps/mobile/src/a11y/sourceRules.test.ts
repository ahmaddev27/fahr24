import { describe, expect, it } from 'vitest';
import { touch } from '../theme/tokens';

// Vite glob import; the mobile tsconfig has no vite/node types, so declare the shape used here.
declare global {
  interface ImportMeta {
    glob(
      pattern: string[],
      options: { query: string; import: string; eager: true },
    ): Record<string, string>;
  }
}

const raw = import.meta.glob(['../../app/**/*.tsx', '../**/*.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const sources = Object.entries(raw).map(([path, text]) => ({ path, text }));

/** Opening tags of one JSX element name, including multi-line props. */
function tags(text: string, name: string): string[] {
  return [...text.matchAll(new RegExp(`<${name}\\b[^>]*?(?:=>[^>]*?)*?>`, 'gs'))].map((m) => m[0]);
}

describe('accessibility source rules', () => {
  it('never disables font scaling', () => {
    const offenders = sources.filter((s) => /allowFontScaling=\{\s*false\s*\}/.test(s.text));
    expect(offenders.map((s) => s.path)).toEqual([]);
  });

  it('gives every Pressable a role', () => {
    expect(sources.length).toBeGreaterThan(10);
    const offenders = sources.filter((s) =>
      tags(s.text, 'Pressable').some((tag) => !tag.includes('accessibilityRole')),
    );
    expect(offenders.map((s) => s.path)).toEqual([]);
  });

  it('labels every TextInput and ActivityIndicator', () => {
    const offenders = sources.filter((s) =>
      [...tags(s.text, 'TextInput'), ...tags(s.text, 'ActivityIndicator')].some(
        (tag) => !tag.includes('accessibilityLabel'),
      ),
    );
    expect(offenders.map((s) => s.path)).toEqual([]);
  });

  it('gives every router Link a link role', () => {
    const offenders = sources.filter((s) =>
      tags(s.text, 'Link').some((tag) => !tag.includes('accessibilityRole="link"')),
    );
    expect(offenders.map((s) => s.path)).toEqual([]);
  });

  it('uses 44 pt as the minimum touch target', () => {
    expect(touch.minSize).toBeGreaterThanOrEqual(44);
  });
});

import { describe, expect, it } from 'vitest';
import { contrastRatio, isLargeText, requiredContrast } from './contrast';
import { colors, typography } from './tokens';

interface Pair {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
  readonly fontSize: number;
  readonly bold: boolean;
}

const body = typography.body;
const caption = typography.caption;
const accent = colors.link;

// Every text/background pair the screens render (see grep of colors.* in app and src).
const pairs: readonly Pair[] = [
  {
    name: 'text on background',
    foreground: colors.text,
    background: colors.background,
    fontSize: body,
    bold: false,
  },
  {
    name: 'text on surface',
    foreground: colors.text,
    background: colors.surface,
    fontSize: body,
    bold: false,
  },
  {
    name: 'caption text on surface',
    foreground: colors.text,
    background: colors.surface,
    fontSize: caption,
    bold: false,
  },
  {
    name: 'muted on background',
    foreground: colors.textMuted,
    background: colors.background,
    fontSize: caption,
    bold: false,
  },
  {
    name: 'muted on surface',
    foreground: colors.textMuted,
    background: colors.surface,
    fontSize: caption,
    bold: false,
  },
  {
    name: 'error on background',
    foreground: colors.error,
    background: colors.background,
    fontSize: caption,
    bold: false,
  },
  {
    name: 'error on surface',
    foreground: colors.error,
    background: colors.surface,
    fontSize: body,
    bold: true,
  },
  {
    name: 'onPrimary on primary',
    foreground: colors.onPrimary,
    background: colors.primary,
    fontSize: body,
    bold: true,
  },
  {
    name: 'text on primary (active chip)',
    foreground: colors.text,
    background: colors.primary,
    fontSize: body,
    bold: false,
  },
  {
    name: 'text on warning banner',
    foreground: colors.text,
    background: colors.warningBackground,
    fontSize: caption,
    bold: false,
  },
  {
    name: 'link text on background',
    foreground: accent,
    background: colors.background,
    fontSize: body,
    bold: false,
  },
  {
    name: 'link text on surface',
    foreground: accent,
    background: colors.surface,
    fontSize: body,
    bold: false,
  },
];

describe('theme contrast', () => {
  it('computes known WCAG ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
  });

  it('classifies large text', () => {
    expect(isLargeText(24, false)).toBe(true);
    expect(isLargeText(18.66, true)).toBe(true);
    expect(isLargeText(16, true)).toBe(false);
    expect(requiredContrast(16, false)).toBe(4.5);
  });

  it.each(pairs)('$name meets WCAG AA', (pair) => {
    const ratio = contrastRatio(pair.foreground, pair.background);
    expect(ratio, `${pair.name}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
      requiredContrast(pair.fontSize, pair.bold),
    );
  });
});

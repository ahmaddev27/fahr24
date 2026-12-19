export const colors = {
  background: '#FFFFFF',
  surface: '#F4F5F7',
  text: '#111827',
  textMuted: '#5B6472',
  primary: '#F5B800',
  link: '#7A5600',
  onPrimary: '#111827',
  border: '#E5E7EB',
  error: '#B91C1C',
  errorBackground: '#FEF2F2',
  warningBackground: '#FDE68A',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { sm: 6, md: 12, card: 18, pill: 999 } as const;

export const typography = { price: 28, title: 24, heading: 18, body: 16, caption: 13 } as const;

/** Minimum touch target in points: Apple HIG 44pt, WCAG 2.5.5 44 CSS px. Android's 48dp guideline is not targeted. */
export const touch = {
  minSize: 44,
  /** Style for any pressable that is not already tall enough. */
  target: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  /** Vertical padding that lifts an inline text link to at least 44pt tall. */
  link: { paddingVertical: 14 },
} as const;

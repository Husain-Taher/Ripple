export const rippleTokens = {
  light: {
    surface: '#F3F7F7',
    surfaceElevated: '#FFFFFF',
    ink: '#102B3F',
    inkMuted: '#4A6273',
    water: '#1677C8',
    lamp: '#E9A400',
    leaf: '#2F7D5B',
  },
  dark: {
    surface: '#0E1E2A',
    surfaceElevated: '#152A3A',
    ink: '#E8F1F2',
    inkMuted: '#9FB3BE',
    water: '#5BB6F0',
    lamp: '#FFC845',
    leaf: '#6FCB9F',
  },
  typography: {
    display: "'Bricolage Grotesque', system-ui, sans-serif",
    body: "'Atkinson Hyperlegible', system-ui, sans-serif",
  },
  motion: {
    dropDurationMs: 650,
    warmDurationMs: 450,
    panelDurationMs: 250,
    reducedFadeMs: 180,
  },
} as const;

export type RippleTheme = 'light' | 'dark';
export type RippleObjectState = 'active' | 'empty' | 'loading' | 'paused' | 'error';

export interface EstimateRange {
  low: number;
  likely: number;
  high: number;
}

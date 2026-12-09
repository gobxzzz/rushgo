import {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
} from '@expo-google-fonts/barlow';
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from '@expo-google-fonts/barlow-condensed';

export const fontAssets = {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
};

export const colors = {
  background: '#0A0B10',
  backgroundPure: '#000000',
  surface: '#1A1A1A',
  surfaceElevated: '#242428',
  input: '#14151B',
  border: '#2A2B33',
  text: '#FFFFFF',
  textMuted: '#A1A1AA',
  placeholder: '#7A7A85',
  primary: '#0055FF',
  primaryPressed: '#0044CC',
  accent: '#1E90FF',
  danger: '#FF453A',
  success: '#30D158',
  overlay: 'rgba(0,0,0,0.6)',
} as const;

export const fonts = {
  body: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodySemi: 'Barlow_600SemiBold',
  bodyBold: 'Barlow_700Bold',
  heading: 'BarlowCondensed_700Bold',
  headingSemi: 'BarlowCondensed_600SemiBold',
  display: 'BarlowCondensed_800ExtraBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 6, md: 8, lg: 12, xl: 20, pill: 999 } as const;

export const layout = {
  screenPadding: 24,
  minTouchTarget: 48,
  maxContentWidth: 480,
} as const;

export type TextVariant =
  | 'display' | 'title' | 'heading' | 'subheading'
  | 'body' | 'bodyStrong' | 'caption' | 'label' | 'button';

export const typography: Record<
  TextVariant,
  { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing?: number }
> = {
  display:    { fontFamily: fonts.display,    fontSize: 44, lineHeight: 46, letterSpacing: 0.2 },
  title:      { fontFamily: fonts.heading,    fontSize: 32, lineHeight: 36, letterSpacing: 0.2 },
  heading:    { fontFamily: fonts.heading,    fontSize: 24, lineHeight: 28 },
  subheading: { fontFamily: fonts.bodySemi,   fontSize: 18, lineHeight: 24 },
  body:       { fontFamily: fonts.body,       fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.bodySemi,   fontSize: 16, lineHeight: 24 },
  caption:    { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18 },
  label:      { fontFamily: fonts.bodySemi,   fontSize: 14, lineHeight: 18, letterSpacing: 0.3 },
  button:     { fontFamily: fonts.heading,    fontSize: 19, lineHeight: 22, letterSpacing: 0.4 },
};

export const theme = { colors, fonts, spacing, radius, layout, typography };
export type Theme = typeof theme;
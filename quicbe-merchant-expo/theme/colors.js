import { Platform } from 'react-native';

export const COLORS = {
  // Core Brand Palette (Matches QuicBe Merchant Logo)
  primary: '#043908',
  primaryLight: '#073B0B',
  primaryMid: '#0F5A16',
  primarySoft: '#E9F2E8',
  primaryMuted: '#1A521E',

  accent: '#F5B700',
  accentDark: '#E5A91A',
  accentSoft: '#FFF6D6',
  accentText: '#4F3700',

  // Surfaces & Borders
  surface: '#F6F8F5',
  surfaceAlt: '#EEF2EC',
  card: '#FFFFFF',
  border: '#E4EAE2',
  borderStrong: '#CFD9CC',

  // Typography
  text: '#102112',
  textSecondary: '#4A5D4C',
  textMuted: '#728374',
  textInverse: '#FFFFFF',
  textOnAccent: '#1B1A00',

  // Semantic & Status Colors (High-Contrast)
  success: '#146C2E',
  successBg: '#E6F4EA',
  successBorder: '#B7DFC1',

  warning: '#9A5B00',
  warningBg: '#FFF4DE',
  warningBorder: '#F3D28B',

  info: '#174EA6',
  infoBg: '#E8F0FE',
  infoBorder: '#BDD2FA',

  danger: '#B3261E',
  dangerBg: '#FCE8E6',
  dangerBorder: '#F2B8B5',

  neutral: '#425243',
  neutralBg: '#ECEFEB',
  neutralBorder: '#D2DBD0',

  // Overlays
  backdrop: 'rgba(4, 24, 6, 0.55)',
  whiteAlpha10: 'rgba(255, 255, 255, 0.10)',
  whiteAlpha16: 'rgba(255, 255, 255, 0.16)',
  whiteAlpha70: 'rgba(255, 255, 255, 0.72)',
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#043908',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#043908',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
    },
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: '#043908',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#043908',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
  }),
};

export const DESKTOP_BREAKPOINT = 768;

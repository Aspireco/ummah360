import type { ProgressSettings } from '@/types/progress';

export interface TextScalingDefaults {
  allowFontScaling: boolean;
  maxFontSizeMultiplier: number;
}

export interface ReadingSupportDefaults extends TextScalingDefaults {
  lineHeightMultiplier: number;
  letterSpacing: number;
}

export const getTextScalingDefaults = (): TextScalingDefaults => ({
  allowFontScaling: true,
  maxFontSizeMultiplier: 1.3,
});

export const getReadingSupportDefaults = (
  settings: ProgressSettings,
): ReadingSupportDefaults => {
  if (!settings.readingSupportEnabled) {
    return {
      ...getTextScalingDefaults(),
      lineHeightMultiplier: 1,
      letterSpacing: 0,
    };
  }

  return {
    allowFontScaling: true,
    maxFontSizeMultiplier: 1.45,
    lineHeightMultiplier: 1.18,
    letterSpacing: 0,
  };
};

import type { ProgressSettings } from '@/types/progress';

const feedbackAudioKeys = new Set([
  'greatJob',
  'tryAgain',
  'youFoundLetter',
  'beautifulEffort',
  'keepPracticing',
]);

export interface TextScalingDefaults {
  allowFontScaling: boolean;
  maxFontSizeMultiplier: number;
}

export interface ReadingSupportDefaults extends TextScalingDefaults {
  lineHeightMultiplier: number;
  letterSpacing: number;
}

export interface ReadableTextProps extends TextScalingDefaults {
  style: {
    lineHeight?: number;
    letterSpacing: number;
  };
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

export const createReadableTextProps = (
  settings: ProgressSettings,
  baseLineHeight?: number,
): ReadableTextProps => {
  const support = getReadingSupportDefaults(settings);
  const lineHeight = typeof baseLineHeight === 'number'
    ? Math.round(baseLineHeight * support.lineHeightMultiplier)
    : undefined;

  return {
    allowFontScaling: support.allowFontScaling,
    maxFontSizeMultiplier: support.maxFontSizeMultiplier,
    style: {
      lineHeight,
      letterSpacing: support.letterSpacing,
    },
  };
};

export const shouldUseSensoryFeedback = (settings: ProgressSettings): boolean =>
  settings.audioEnabled && !settings.reduceSoundEffects;

export const canPlayFeedbackAudio = (feedbackKey: string, settings: ProgressSettings): boolean =>
  shouldUseSensoryFeedback(settings) && feedbackAudioKeys.has(feedbackKey);

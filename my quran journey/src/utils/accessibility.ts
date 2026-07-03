export interface TextScalingDefaults {
  allowFontScaling: boolean;
  maxFontSizeMultiplier: number;
}

export const getTextScalingDefaults = (): TextScalingDefaults => ({
  allowFontScaling: true,
  maxFontSizeMultiplier: 1.3,
});

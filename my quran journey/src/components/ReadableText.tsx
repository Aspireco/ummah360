import { StyleSheet, Text as NativeText } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';
import { useProgress } from '@/store/progressStore';
import { createReadableTextProps } from '@/utils/accessibility';

export const ReadableText = ({ style, ...props }: TextProps) => {
  const { progress } = useProgress();
  const flattened = StyleSheet.flatten(style) as TextStyle | undefined;
  const baseLineHeight = typeof flattened?.lineHeight === 'number' ? flattened.lineHeight : undefined;
  const readableProps = createReadableTextProps(progress.settings, baseLineHeight);

  return (
    <NativeText
      {...props}
      allowFontScaling={readableProps.allowFontScaling}
      maxFontSizeMultiplier={readableProps.maxFontSizeMultiplier}
      style={[style, readableProps.style]}
    />
  );
};

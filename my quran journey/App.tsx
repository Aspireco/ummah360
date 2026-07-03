import { StatusBar } from 'expo-status-bar';
import { Text, TextInput } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from '@/navigation/AppNavigator';
import { ProgressProvider } from '@/store/progressStore';
import { getTextScalingDefaults } from '@/utils/accessibility';

type ScalableComponent = {
  defaultProps?: {
    allowFontScaling?: boolean;
    maxFontSizeMultiplier?: number;
  };
};

const capTextScaling = (component: ScalableComponent) => {
  const textScalingDefaults = getTextScalingDefaults();

  component.defaultProps = {
    ...component.defaultProps,
    ...textScalingDefaults,
  };
};

capTextScaling(Text as unknown as ScalableComponent);
capTextScaling(TextInput as unknown as ScalableComponent);

export default function App() {
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <AppNavigator />
        <StatusBar style="dark" />
      </ProgressProvider>
    </SafeAreaProvider>
  );
}

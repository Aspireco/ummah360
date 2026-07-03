import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import type { RootStackParamList } from '@/navigation/types';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';
import type { GuideId } from '@/types/progress';

type Props = NativeStackScreenProps<RootStackParamList, 'ChildOnboarding'>;

const guides: Array<{ id: GuideId; name: string; symbol: string; color: string; description: string }> = [
  {
    id: 'noor-lantern',
    name: 'Noor',
    symbol: 'N',
    color: colors.secondary,
    description: 'A calm guide for daily practice.',
  },
  {
    id: 'safa-sprout',
    name: 'Safa',
    symbol: 'S',
    color: colors.mint,
    description: 'A warm guide for tracing and sounds.',
  },
  {
    id: 'atlas-ink',
    name: 'Atlas',
    symbol: 'A',
    color: colors.sky,
    description: 'A careful guide for reading steps.',
  },
];

export const ChildOnboardingScreen = ({ navigation }: Props) => {
  const { progress, completeChildOnboarding } = useProgress();
  const [selectedGuide, setSelectedGuide] = useState<GuideId>(progress.profile?.guideId ?? 'noor-lantern');
  const childName = progress.profile?.displayName ?? 'learner';

  const startLearning = async () => {
    await completeChildOnboarding(selectedGuide);
    navigation.replace('PlacementTest');
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.title}>Welcome, {childName}.</Text>
        <Text style={styles.body}>Choose a garden guide. Then we will start with one small lesson.</Text>
      </View>

      <SectionPanel title="Choose your guide" caption="You can change this later with a parent." tone="cool">
        <View style={styles.guideGrid}>
          {guides.map((guide) => (
            <Pressable
              key={guide.id}
              accessibilityRole="button"
              accessibilityLabel={`Choose ${guide.name}`}
              style={[styles.guideCard, selectedGuide === guide.id && styles.guideCardActive]}
              onPress={() => setSelectedGuide(guide.id)}
            >
              <View style={[styles.guideMark, { backgroundColor: guide.color }]}>
                <Text style={styles.guideSymbol}>{guide.symbol}</Text>
              </View>
              <Text style={styles.guideName}>{guide.name}</Text>
              <Text style={styles.guideDescription}>{guide.description}</Text>
            </Pressable>
          ))}
        </View>
      </SectionPanel>

      <Pressable style={styles.primaryAction} onPress={() => void startLearning()}>
        <Text style={styles.primaryActionText}>Start my garden</Text>
      </Pressable>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.lg,
  },
  hero: {
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    color: colors.white,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  body: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  guideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  guideCard: {
    flexGrow: 1,
    minWidth: 124,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  guideCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceCool,
  },
  guideMark: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideSymbol: {
    color: colors.primaryDark,
    fontSize: 19,
    fontWeight: '900',
  },
  guideName: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  guideDescription: {
    ...typography.caption,
    color: colors.muted,
  },
  primaryAction: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
});

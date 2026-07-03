import { Pressable, StyleSheet, View } from 'react-native';
import { ReadableText as Text } from '@/components/ReadableText';
import { Screen } from '@/components/Screen';
import { SectionPanel } from '@/components/SectionPanel';
import { createHarakatLessonPlan } from '@/services/harakatLessonService';
import { useProgress } from '@/store/progressStore';
import { colors, radii, spacing, typography } from '@/theme/theme';

export const HarakatLessonScreen = () => {
  const { practiceHarakah, progress } = useProgress();
  const plan = createHarakatLessonPlan(progress);

  return (
    <Screen contentStyle={styles.screenContent}>
      <View style={styles.hero}>
        <View style={styles.markOrb}>
          <Text style={styles.markOrbText}>{plan.target.mark}</Text>
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>{plan.target.englishName}</Text>
          <Text style={styles.heroSubtitle}>
            {plan.target.soundHint}. Practice it on known letters before Quran-ready words.
          </Text>
        </View>
      </View>

      <SectionPanel title="Build the sound" caption={plan.masteryNote} tone="cool">
        <View style={styles.exampleRow}>
          {plan.examples.map((example) => (
            <View key={example.letterId} style={styles.exampleCard}>
              <Text style={styles.exampleDisplay}>{example.display}</Text>
              <Text style={styles.exampleLabel}>{example.letterName}</Text>
            </View>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Practice ${plan.target.englishName}`}
          style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
          onPress={() => {
            void practiceHarakah(plan.target.id);
          }}
        >
          <Text style={styles.primaryActionText}>Save harakah practice</Text>
        </Pressable>
      </SectionPanel>

      <SectionPanel title="Unlocked marks" caption="New marks open after enough Arabic foundation practice." tone="plain">
        <View style={styles.markGrid}>
          {plan.unlocked.map((item) => (
            <View key={item.id} style={styles.markCard}>
              <Text style={styles.markText}>{item.mark}</Text>
              <Text style={styles.markName}>{item.englishName}</Text>
              <Text style={styles.markHint}>{item.soundHint}</Text>
            </View>
          ))}
        </View>
      </SectionPanel>

      <SectionPanel title="Coming next" caption="Locked marks stay visible so parents know what is ahead." tone="warm">
        {plan.locked.length === 0 ? (
          <Text style={styles.bodyText}>All harakat stages are unlocked. Keep reviewing slowly.</Text>
        ) : (
          <View style={styles.markGrid}>
            {plan.locked.map((item) => (
              <View key={item.id} style={styles.lockedCard}>
                <Text style={styles.lockedMark}>{item.mark}</Text>
                <Text style={styles.markName}>{item.englishName}</Text>
                <Text style={styles.markHint}>Unlock level {item.unlockLevel}</Text>
              </View>
            ))}
          </View>
        )}
      </SectionPanel>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: spacing.lg,
  },
  hero: {
    minHeight: 142,
    borderRadius: radii.xl,
    backgroundColor: colors.inkPanel,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  markOrb: {
    width: 82,
    height: 82,
    borderRadius: 30,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOrbText: {
    color: colors.primaryDark,
    fontSize: 48,
    lineHeight: 60,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#D5E7DF',
    fontSize: 15,
    lineHeight: 22,
  },
  exampleRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  exampleCard: {
    minWidth: 118,
    minHeight: 112,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C9DED6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.xs,
  },
  exampleDisplay: {
    color: colors.primaryDark,
    fontSize: 56,
    lineHeight: 70,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  exampleLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryActionText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '900',
  },
  markGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  markCard: {
    minWidth: 100,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceCool,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  lockedCard: {
    minWidth: 100,
    flexGrow: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: '#E6D4A6',
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  markText: {
    color: colors.primaryDark,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
  },
  lockedMark: {
    color: colors.placeholder,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
  },
  markName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  markHint: {
    ...typography.caption,
    color: colors.muted,
    textAlign: 'center',
  },
  bodyText: {
    ...typography.body,
    color: colors.text,
  },
  pressed: {
    opacity: 0.8,
  },
});

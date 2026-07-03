import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/theme';
import { ChildOnboardingScreen } from '@/screens/ChildOnboardingScreen';
import { DailySessionScreen } from '@/screens/DailySessionScreen';
import { GamesScreen } from '@/screens/GamesScreen';
import { HarakatLessonScreen } from '@/screens/HarakatLessonScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { LetterLessonScreen } from '@/screens/LetterLessonScreen';
import { LetterMapScreen } from '@/screens/LetterMapScreen';
import { ParentAreaScreen } from '@/screens/ParentAreaScreen';
import { ParentOnboardingScreen } from '@/screens/ParentOnboardingScreen';
import { PlacementTestScreen } from '@/screens/PlacementTestScreen';
import { ProgressScreen } from '@/screens/ProgressScreen';
import { QuranReadinessScreen } from '@/screens/QuranReadinessScreen';
import { QuranWordsScreen } from '@/screens/QuranWordsScreen';
import { SpeakingPracticeScreen } from '@/screens/SpeakingPracticeScreen';
import { SurahDetailScreen } from '@/screens/SurahDetailScreen';
import { SurahListScreen } from '@/screens/SurahListScreen';
import type { RootStackParamList } from '@/navigation/types';
import { useProgress } from '@/store/progressStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator = () => {
  const { loading, progress } = useProgress();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const initialRouteName: keyof RootStackParamList = !progress.onboarding.parentComplete
    ? 'ParentOnboarding'
    : !progress.onboarding.childComplete
      ? 'ChildOnboarding'
      : !progress.onboarding.placementComplete
        ? 'PlacementTest'
      : 'Home';

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRouteName}
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.primaryDark,
          headerTitleStyle: { fontWeight: '900', fontSize: 18 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="ParentOnboarding" component={ParentOnboardingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ChildOnboarding" component={ChildOnboardingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="PlacementTest" component={PlacementTestScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="DailySession" component={DailySessionScreen} options={{ title: "Today's Path" }} />
        <Stack.Screen name="LetterMap" component={LetterMapScreen} options={{ title: 'Garden of Letters' }} />
        <Stack.Screen name="LetterLesson" component={LetterLessonScreen} options={{ title: 'Letter Lesson' }} />
        <Stack.Screen name="HarakatLesson" component={HarakatLessonScreen} options={{ title: 'Harakat Practice' }} />
        <Stack.Screen name="SpeakingPractice" component={SpeakingPracticeScreen} options={{ title: 'Speaking Practice' }} />
        <Stack.Screen name="QuranWords" component={QuranWordsScreen} options={{ title: 'Practice Words' }} />
        <Stack.Screen name="QuranReadiness" component={QuranReadinessScreen} options={{ title: 'Quran Readiness' }} />
        <Stack.Screen name="Surahs" component={SurahListScreen} options={{ title: 'Short Surahs' }} />
        <Stack.Screen name="SurahDetail" component={SurahDetailScreen} options={{ title: 'Surah Practice' }} />
        <Stack.Screen name="Games" component={GamesScreen} options={{ title: 'Games' }} />
        <Stack.Screen name="Progress" component={ProgressScreen} options={{ title: 'Progress' }} />
        <Stack.Screen name="ParentArea" component={ParentAreaScreen} options={{ title: 'Parent Area' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});

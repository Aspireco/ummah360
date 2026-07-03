export type RootStackParamList = {
  ParentOnboarding: undefined;
  ChildOnboarding: undefined;
  PlacementTest: undefined;
  Home: undefined;
  DailySession: undefined;
  LetterMap: undefined;
  LetterLesson: { letterId: string };
  SpeakingPractice: { targetType: 'letter' | 'word' | 'surah'; targetId: string };
  QuranWords: undefined;
  Surahs: undefined;
  SurahDetail: { surahNumber: number };
  Games: undefined;
  Progress: undefined;
  ParentArea: undefined;
};

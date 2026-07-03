# Quran Garden Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current Quran Garden MVP into a stronger first product foundation with parent/child onboarding, child profiles, adaptive daily practice, real tracing completion rules, and clearer Quran trust safeguards.

**Architecture:** Keep the existing Expo React Native app and local-first progress store. Add pure utility modules for placement, daily planning, parent gate generation, and trace validation so the behavior is testable without UI rendering. Wire those modules into the current screens with minimal navigation changes.

**Tech Stack:** Expo React Native, TypeScript, AsyncStorage, native stack navigation, custom TypeScript test runner.

## Global Constraints

- Do not add Quran ayah text, translations, transliterations, or recitation audio in this slice.
- Keep Quran content blocked unless verification metadata is complete.
- Keep the app local-first and do not add login or child personal data collection.
- Avoid ads, leaderboards, loot boxes, punishment sounds, and child-facing purchase prompts.
- Use TDD for production behavior changes.
- Preserve the existing app name and local dependency setup in `my quran journey`.

---

### Task 1: Learning Foundation Utilities

**Files:**
- Create: `my quran journey/src/utils/traceValidation.ts`
- Create: `my quran journey/src/services/learningPlanService.ts`
- Create: `my quran journey/src/services/parentGateService.ts`
- Modify: `my quran journey/src/types/progress.ts`
- Modify: `my quran journey/src/services/progressService.ts`
- Modify: `my quran journey/src/tests/runTests.ts`

**Interfaces:**
- Produces: `evaluateTrace(points, bounds): TraceEvaluation`
- Produces: `createDailyPlan(progress): DailyPlan`
- Produces: `scorePlacement(answers): PlacementResult`
- Produces: `createParentGateChallenge(seed): ParentGateChallenge`
- Produces: profile fields on `ChildProgress`

- [ ] Write failing tests in `src/tests/runTests.ts` for trace validation, daily plan selection, placement scoring, parent gate challenge generation, and profile persistence.
- [ ] Run `npm.cmd test` and verify the new tests fail because the utilities do not exist.
- [ ] Implement the utility modules and progress profile fields.
- [ ] Run `npm.cmd test` and verify all tests pass.

### Task 2: Onboarding And Home Plan UX

**Files:**
- Create: `my quran journey/src/screens/ParentOnboardingScreen.tsx`
- Create: `my quran journey/src/screens/ChildOnboardingScreen.tsx`
- Modify: `my quran journey/src/navigation/types.ts`
- Modify: `my quran journey/src/navigation/AppNavigator.tsx`
- Modify: `my quran journey/src/screens/HomeScreen.tsx`
- Modify: `my quran journey/src/store/progressStore.tsx`

**Interfaces:**
- Consumes: `ChildProgress.profile`, `createDailyPlan`, `setProfile`, `completeOnboarding`
- Produces: first-run parent setup and child guide setup before the home world.

- [ ] Add typed navigation routes for parent and child onboarding.
- [ ] Add progress store actions for profile and onboarding.
- [ ] Create parent onboarding with child display name, age band, daily goal, and privacy/Quran-review copy.
- [ ] Create child onboarding with guide selection and one-tap start.
- [ ] Update navigator initial route based on onboarding state.
- [ ] Update home screen to show the daily plan, child profile, next Arabic skill, Quran readiness action, revision action, and parent trust signal.
- [ ] Run `npm.cmd test` and `npm.cmd run typecheck`.

### Task 3: Stronger Tracing And Parent Gate UX

**Files:**
- Modify: `my quran journey/src/components/TraceCanvas.tsx`
- Modify: `my quran journey/src/screens/LetterLessonScreen.tsx`
- Modify: `my quran journey/src/screens/ParentAreaScreen.tsx`

**Interfaces:**
- Consumes: `evaluateTrace` and `createParentGateChallenge`
- Produces: tracing only completes after meaningful movement and parent gate is generated per session.

- [ ] Update `TraceCanvas` to require enough points, distance, and area coverage before completing.
- [ ] Show trace feedback for “keep tracing” and completion.
- [ ] Replace the hard-coded parent answer `12` with a generated challenge.
- [ ] Run `npm.cmd test` and `npm.cmd run typecheck`.

### Task 4: Verification

**Files:**
- Modify only files touched by Tasks 1-3 if verification exposes issues.

- [ ] Run `npm.cmd test`.
- [ ] Run `npm.cmd run typecheck`.
- [ ] Run `npm.cmd exec expo export --platform web` if available without new dependency downloads.
- [ ] Review `git diff --stat` and `git diff --check`.
- [ ] Continue into the next product layer if the foundation verifies.

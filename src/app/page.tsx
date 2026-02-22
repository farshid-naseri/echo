'use client';

// EchoEnglish - Main App Page

import React, { Suspense, lazy, useMemo } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import { ToastProvider } from '@/components/echo-english/shared/Toast';
import { ErrorBoundary, InstallPrompt, OfflineBanner, PhaseLoadingSkeleton } from '@/components/echo-english/shared';
import { MainLayout } from '@/components/echo-english/layout';
import { OnboardingScreen } from '@/components/echo-english/onboarding';

// Lazy load phase components for code splitting
const SetupPhase = lazy(() => import('@/components/echo-english/setup/SetupPhase').then(m => ({ default: m.SetupPhase })));
const PracticePhase = lazy(() => import('@/components/echo-english/practice/PracticePhase').then(m => ({ default: m.PracticePhase })));
const ShadowingPhase = lazy(() => import('@/components/echo-english/shadowing/ShadowingPhase').then(m => ({ default: m.ShadowingPhase })));
const RolePlayPhase = lazy(() => import('@/components/echo-english/roleplay/RolePlayPhase').then(m => ({ default: m.RolePlayPhase })));
const ConversationPhase = lazy(() => import('@/components/echo-english/conversation/ConversationPhase').then(m => ({ default: m.ConversationPhase })));
const SummaryPhase = lazy(() => import('@/components/echo-english/summary/SummaryPhase').then(m => ({ default: m.SummaryPhase })));

// Main app content with phase routing
function AppContent() {
  const { state } = useApp();
  const { phase } = state;
  
  // Memoize phase component to prevent unnecessary re-renders
  const phaseComponent = useMemo(() => {
    // Check onboarding
    if (!state.onboardingComplete) {
      return <OnboardingScreen />;
    }
    
    // Phase-based routing - all phases now show bottom nav
    switch (phase) {
      case 'setup':
        return (
          <MainLayout showBottomNav={true}>
            <SetupPhase />
          </MainLayout>
        );
      case 'practice':
        return (
          <MainLayout>
            <PracticePhase />
          </MainLayout>
        );
      case 'shadowing':
        return (
          <MainLayout>
            <ShadowingPhase />
          </MainLayout>
        );
      case 'roleplay':
        return (
          <MainLayout>
            <RolePlayPhase />
          </MainLayout>
        );
      case 'conversation':
        return (
          <MainLayout>
            <ConversationPhase />
          </MainLayout>
        );
      case 'summary':
        return (
          <MainLayout showBottomNav={false}>
            <SummaryPhase />
          </MainLayout>
        );
      default:
        return (
          <MainLayout showBottomNav={true}>
            <SetupPhase />
          </MainLayout>
        );
    }
  }, [phase, state.onboardingComplete]);

  return (
    <ErrorBoundary>
      <OfflineBanner />
      <Suspense fallback={<PhaseLoadingSkeleton />}>
        {phaseComponent}
      </Suspense>
      <InstallPrompt />
    </ErrorBoundary>
  );
}

// Main page component
export default function Home() {
  return (
    <AppProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AppProvider>
  );
}

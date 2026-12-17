'use client';

import React from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FirebaseProvider, useFirebaseAuth } from '@/components/FirebaseProvider';
import { SignInGate } from '@/components/SignInGate';
import { TaskWorkspace } from '@/components/TaskWorkspace';

function AppShell() {
  const { user, authReady } = useFirebaseAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="h-5 w-28 bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-2/3 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInGate />;
  }

  return <TaskWorkspace />;
}

export default function HomePage() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <AppShell />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}

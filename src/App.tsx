import { AppStateProvider, useAppState } from './state/AppStateContext';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { DashScreen } from './screens/DashScreen';
import { BodyweightScreen } from './screens/BodyweightScreen';
import { CyclingScreen } from './screens/CyclingScreen';
import { RunningScreen } from './screens/RunningScreen';
import { SettingsModal } from './screens/SettingsModal';
import { WorkoutPlayerModal } from './components/player/WorkoutPlayerModal';

function AppShell() {
  const { uiPrefs, activePlayerSession } = useAppState();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Header />

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        {uiPrefs.lastTab === 'dash' && <DashScreen />}
        {uiPrefs.lastTab === 'bodyweight' && <BodyweightScreen />}
        {uiPrefs.lastTab === 'cycling' && <CyclingScreen />}
        {uiPrefs.lastTab === 'running' && <RunningScreen />}
      </main>

      <BottomNav />
      <SettingsModal />
      {activePlayerSession && <WorkoutPlayerModal session={activePlayerSession} />}
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}

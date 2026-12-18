import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { NuvoraProvider, useNuvora } from './context/NuvoraContext';
import { LandingPage } from './pages/LandingPage';
import { ObjectIntelligencePage } from './pages/ObjectIntelligencePage';
import { SecondLifeGeneratorPage } from './pages/SecondLifeGeneratorPage';
import { RepairIntelligencePage } from './pages/RepairIntelligencePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { DonationFinderPage } from './pages/DonationFinderPage';
import { CircularUniversePage } from './pages/CircularUniversePage';
import { ImpactPage } from './pages/ImpactPage';
import { RewardsPage } from './pages/RewardsPage';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';

const ActiveRouteView: React.FC = () => {
  const { activeView } = useNuvora();

  switch (activeView) {
    case 'home':
      return <LandingPage />;
    case 'intelligence':
      return <ObjectIntelligencePage />;
    case 'generator':
      return <SecondLifeGeneratorPage />;
    case 'repair':
      return <RepairIntelligencePage />;
    case 'marketplace':
      return <MarketplacePage />;
    case 'finder':
      return <DonationFinderPage />;
    case 'universe':
      return <CircularUniversePage />;
    case 'impact':
      return <ImpactPage />;
    case 'rewards':
      return <RewardsPage />;
    case 'assistant':
      return <AssistantPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'profile':
      return <ProfileSettingsPage />;
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <NuvoraProvider>
        <AppShell>
          <ActiveRouteView />
        </AppShell>
      </NuvoraProvider>
    </ErrorBoundary>
  );
}

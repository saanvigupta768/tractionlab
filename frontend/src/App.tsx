import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { DemoBanner } from './components/DemoBanner';

// Public & Testing Pages
import { HomePage } from './pages/Home/HomePage';
import { OnboardingPage } from './pages/Onboarding/OnboardingPage';
import { AuthPage } from './pages/Auth/AuthPage';
import { PublicLandingPage } from './pages/PublicLanding/PublicLandingPage';
import { PublicListingPage } from './pages/PublicListing/PublicListingPage';

// Builder Pages
import { BuilderDashboardPage } from './pages/Dashboard/BuilderDashboardPage';
import { MarketingStudioPage } from './pages/Studio/MarketingStudioPage';
import { DemandScorePage } from './pages/DemandScore/DemandScorePage';
import { RevenueValuationPage } from './pages/RevenueValuation/RevenueValuationPage';
import { MarketplacePage } from './pages/Marketplace/MarketplacePage';
import { SettingsPage } from './pages/Settings/SettingsPage';

// Buyer Pages
import { BuyerOverviewPage } from './pages/Buyer/BuyerOverviewPage';
import { BuyerMarketPage } from './pages/Buyer/BuyerMarketPage';
import { BuyerDiligencePage } from './pages/Buyer/BuyerDiligencePage';
import { BuyerValuationPage } from './pages/Buyer/BuyerValuationPage';
import { BuyerMarketplacePage } from './pages/Buyer/BuyerMarketplacePage';
import { BuyerSettingsPage } from './pages/Buyer/BuyerSettingsPage';

const RoleGuard: React.FC<{ role: 'builder' | 'buyer'; children: React.ReactElement }> = ({
  role,
  children,
}) => {
  const { userRole } = useApp();
  if (userRole !== role) {
    return <Navigate to={userRole === 'buyer' ? '/buyer/overview' : '/dashboard'} replace />;
  }
  return children;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <DemoBanner />
        <Routes>
          {/* Public Top-Level Experiences */}
          <Route path="/" element={<HomePage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          {/* Public Landing & Listing Testing Pages */}
          <Route path="/l/:appId" element={<PublicLandingPage />} />
          <Route path="/apps/:appId/listing" element={<PublicListingPage />} />

          {/* Authenticated Workspace Shell */}
          <Route element={<AppLayout />}>
            {/* BUILDER ROUTES */}
            <Route
              path="/dashboard"
              element={
                <RoleGuard role="builder">
                  <BuilderDashboardPage />
                </RoleGuard>
              }
            />
            <Route
              path="/studio"
              element={
                <RoleGuard role="builder">
                  <MarketingStudioPage />
                </RoleGuard>
              }
            />
            <Route
              path="/demand-score"
              element={
                <RoleGuard role="builder">
                  <DemandScorePage />
                </RoleGuard>
              }
            />
            <Route
              path="/revenue-valuation"
              element={
                <RoleGuard role="builder">
                  <RevenueValuationPage perspective="builder" />
                </RoleGuard>
              }
            />
            <Route
              path="/marketplace"
              element={
                <RoleGuard role="builder">
                  <MarketplacePage perspective="builder" />
                </RoleGuard>
              }
            />
            <Route
              path="/settings"
              element={
                <RoleGuard role="builder">
                  <SettingsPage perspective="builder" />
                </RoleGuard>
              }
            />

            {/* BUYER ROUTES */}
            <Route
              path="/buyer/overview"
              element={
                <RoleGuard role="buyer">
                  <BuyerOverviewPage />
                </RoleGuard>
              }
            />
            <Route
              path="/buyer/market"
              element={
                <RoleGuard role="buyer">
                  <BuyerMarketPage />
                </RoleGuard>
              }
            />
            <Route
              path="/buyer/diligence"
              element={
                <RoleGuard role="buyer">
                  <BuyerDiligencePage />
                </RoleGuard>
              }
            />
            <Route
              path="/buyer/valuation"
              element={
                <RoleGuard role="buyer">
                  <BuyerValuationPage />
                </RoleGuard>
              }
            />
            <Route
              path="/buyer/marketplace"
              element={
                <RoleGuard role="buyer">
                  <BuyerMarketplacePage />
                </RoleGuard>
              }
            />
            <Route
              path="/buyer/settings"
              element={
                <RoleGuard role="buyer">
                  <BuyerSettingsPage />
                </RoleGuard>
              }
            />

            {/* Backward-Compatible Redirects for Old Routes */}
            <Route path="/apps" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/validator"
              element={<Navigate to="/demand-score?tab=validation" replace />}
            />
            <Route
              path="/market-intelligence"
              element={<Navigate to="/studio?tab=market" replace />}
            />
            <Route
              path="/matches"
              element={<Navigate to="/marketplace?tab=matches" replace />}
            />
            <Route path="/buyer" element={<Navigate to="/buyer/overview" replace />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;

import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SearchPage } from './pages/SearchPage';
import { InventoryPage } from './pages/InventoryPage';
import { NewRequestPage } from './pages/NewRequestPage';
import { MyRequestsPage } from './pages/MyRequestsPage';
import { NearbyRequestsPage } from './pages/NearbyRequestsPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { BlindInvitesPage } from './pages/BlindInvitesPage';
import { BlindOffersPage } from './pages/BlindOffersPage';
import { HubDeskPage } from './pages/HubDeskPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />

            {/* Guest-only auth routes */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <RegisterPage />
                </GuestRoute>
              }
            />

            {/* Protected routes */}
            <Route
              path="/inventory"
              element={
                <ProtectedRoute>
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/new"
              element={
                <ProtectedRoute>
                  <NewRequestPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/mine"
              element={
                <ProtectedRoute>
                  <MyRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/nearby"
              element={
                <ProtectedRoute>
                  <NearbyRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/:id/offers"
              element={
                <ProtectedRoute>
                  <BlindOffersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/:id"
              element={
                <ProtectedRoute>
                  <RequestDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/blind/invites"
              element={
                <ProtectedRoute>
                  <BlindInvitesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hub"
              element={
                <ProtectedRoute>
                  <HubDeskPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>

        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            duration: 3800,
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

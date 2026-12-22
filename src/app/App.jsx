import { Suspense, lazy } from 'react';
import { Box, Button, Stack } from '@mui/material';
import { Route, Routes, Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import { YearProvider } from './YearContext';
import AppLayout from './AppLayout';
import { routes } from './routes';
import LoginPage from '../features/auth/LoginPage';
// The first-login form brings the form libraries (react-hook-form, zod): load them only for new users.
const FirstLoginPage = lazy(() => import('../features/auth/FirstLoginPage'));
import { EmptyState, ErrorState, Loading } from '../shared/components/ui';
import UpdatePrompt from './UpdatePrompt';
import ErrorBoundary from './ErrorBoundary';

export default function App() {
  const { t } = useTranslation();
  const { me, role, loading, error, logout, refreshMe } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <Loading />;
  // Still logged in, but the profile could not be loaded (no internet, server restarting): never show the login form.
  if (error)
    return (
      <Box component="main" sx={{ maxWidth: 480, mx: 'auto', px: 2, py: 8 }}>
        <Stack sx={{ gap: 3, alignItems: 'center' }}>
          <Box component="img" src="/sslogo.png" alt={t('common.appName')} sx={{ height: 88, width: 88, borderRadius: '50%', bgcolor: '#fff', p: 0.5 }} />
          <ErrorState error={error} />
          <Button size="large" variant="contained" onClick={refreshMe}>
            {t('common.retry')}
          </Button>
          <Button onClick={logout}>{t('auth.logout')}</Button>
        </Stack>
      </Box>
    );
  if (!me) return <LoginPage />;
  if (me.mustChangePassword)
    return (
      <Suspense fallback={<Loading />}>
        <FirstLoginPage />
      </Suspense>
    );
  if (!me.schools.length)
    return (
      <EmptyState
        title={t('errors.NO_SCHOOL')}
        action={
          <Button variant="contained" onClick={logout}>
            {t('auth.logout')}
          </Button>
        }
      />
    );
  return (
    <YearProvider>
      <UpdatePrompt />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<AppLayout />}>
            {routes(role).map((r) => (
              <Route
                key={r.path}
                path={r.path}
                element={
                  <ErrorBoundary resetKey={pathname}>
                    <Suspense fallback={<Loading />}>{r.element}</Suspense>
                  </ErrorBoundary>
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </YearProvider>
  );
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { QueryClientProvider } from '@tanstack/react-query';
import './theme/fonts';
import { i18nReady } from './i18n';
import './styles.css';
import { LookProvider, lookReady } from './theme/LookContext';
import { AuthProvider } from './app/AuthContext';
import { NotifyProvider } from './shared/hooks/useNotify';
import { ConfirmProvider } from './shared/hooks/useConfirm';
import App from './app/App';
import ErrorBoundary from './app/ErrorBoundary';
import { startQueue } from './features/attendance/offlineQueue';
import { applyTextSize } from './shared/hooks/useTextSize';
import { LeaveGuard } from './shared/hooks/useUnsaved';
import { queryClient } from './api/queryClient';
import { watchPages, watchTaps } from './shared/motion/motion';
import { watchInstall } from './shared/hooks/useInstall';

watchInstall();
startQueue();
applyTextSize();

// One route that holds the whole app (App.jsx has the pages). It is a data router because only that can ask before
// unsaved work is left (LeaveGuard).
const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <NotifyProvider>
        <ConfirmProvider>
          <LeaveGuard />
          <AuthProvider>
            <ErrorBoundary>
              <App />
            </ErrorBoundary>
          </AuthProvider>
        </ConfirmProvider>
      </NotifyProvider>
    ),
  },
]);

watchTaps();
watchPages(router);

const root = ReactDOM.createRoot(document.getElementById('root'));
// Render once the starting language and look are loaded (instant from the offline cache; English and plain icons on error).
Promise.allSettled([i18nReady, lookReady]).then(() =>
  root.render(
    <React.StrictMode>
      <LookProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </LookProvider>
    </React.StrictMode>,
  ),
);

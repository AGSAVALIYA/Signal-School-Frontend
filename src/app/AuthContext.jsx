import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import i18n from '../i18n';
import { api } from '../api/client';
import { queryClient } from '../api/queryClient';
import { session } from '../api/session';
import { useSession } from '../api/hooks';
import { clearQueue } from '../features/attendance/offlineQueue';
import { clearSheetDrafts } from '../features/attendance/sheetDraft';
import { useLook } from '../theme/LookContext';

const AuthContext = createContext(null);

// Shared phones: nothing of one user's school stays readable for the next one.
const forgetData = () => {
  queryClient.clear();
  if (typeof caches !== 'undefined') caches.delete('api-read').catch(() => {});
};

export function AuthProvider({ children }) {
  const s = useSession();
  const [loaded, setMe] = useState(null);
  const [error, setError] = useState(null);
  const { setLook } = useLook();
  // Another tab may have logged out, or logged in as somebody else: this tab's profile no longer counts.
  const me = s.accessToken && loaded && (!s.userId || loaded.id === s.userId) ? loaded : null;

  const applyMe = useCallback(
    (user) => {
      setMe(user);
      setError(null);
      const current = user.schools.find((x) => x.id === session.get().schoolId) || user.schools.find((x) => x.isDefault) || user.schools[0];
      session.set({ userId: user.id, schoolId: current?.id ?? null });
      // Everyone in a school sees the look the principal chose.
      if (current?.theme) setLook(current.theme);
      const lng = user.preferredLanguage || session.get().language || current?.defaultLanguage;
      if (lng && lng !== i18n.language) i18n.changeLanguage(lng);
    },
    [setLook],
  );

  const refreshMe = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get('/me');
      applyMe(data);
      return data;
    } catch (err) {
      setError(err);
      return null;
    }
  }, [applyMe]);

  const missing = Boolean(s.accessToken) && !me;
  useEffect(() => {
    // Not logged in (any more), or a user whose profile is not loaded yet.
    if (!s.accessToken) forgetData();
    else if (missing) api.get('/me').then(({ data }) => applyMe(data), setError);
  }, [s.accessToken, missing, applyMe]);

  const login = useCallback(
    async (identifier, password) => {
      const { data } = await api.post('/auth/login', { identifier, password });
      // A language tapped on the login screen of this device wins over the one saved in the profile, and is saved.
      const { language, languagePicked } = session.get();
      const picked = languagePicked ? language : null;
      session.set({ accessToken: data.accessToken, refreshToken: data.refreshToken, logoutReason: null, yearId: null, languagePicked: false });
      const user = picked && picked !== data.user.preferredLanguage ? { ...data.user, preferredLanguage: picked } : data.user;
      applyMe(user);
      if (user.preferredLanguage !== data.user.preferredLanguage || !data.user.preferredLanguage)
        api.patch('/me', { preferredLanguage: user.preferredLanguage || i18n.language }).catch(() => {});
      return data.user;
    },
    [applyMe],
  );

  // The session ends at once: whoever closes the app right after the tap, or has a phone whose storage is slow or damaged,
  // must not leave the next person logged in.
  const logout = useCallback(() => {
    const { refreshToken } = session.get();
    clearQueue();
    clearSheetDrafts();
    session.clear();
    setMe(null);
    api.post('/auth/logout', { refreshToken }).catch(() => {});
  }, []);

  const switchSchool = useCallback(
    (schoolId) => {
      session.set({ schoolId, yearId: null });
      queryClient.clear();
      const next = me?.schools.find((x) => x.id === schoolId);
      if (next?.theme) setLook(next.theme);
    },
    [me, setLook],
  );

  const value = useMemo(() => {
    const school = me?.schools.find((x) => x.id === s.schoolId) || null;
    return { me, school, role: school?.role, loading: missing && !error, error: missing ? error : null, login, logout, refreshMe, applyMe, switchSchool };
  }, [me, s.schoolId, missing, error, login, logout, refreshMe, applyMe, switchSchool]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import i18n from '../i18n';
import { api } from '../api/client';
import { queryClient } from '../api/queryClient';
import { saveLanguage } from '../api/language';
import { session } from '../api/session';
import { useSession } from '../api/hooks';
import { clearQueue } from '../features/attendance/offlineQueue';
import { clearKept } from '../shared/utils/kept';
import { useLook } from '../theme/LookContext';

const AuthContext = createContext(null);
const AGAIN = 5 * 60000;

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
      // The person's own colours, else those the principal chose for the school.
      setLook(user.look ?? current?.look);
      // A language tapped on this phone (also on the login screen) and not saved yet wins over the one in the profile.
      const { language, languagePicked } = session.get();
      const lng = (languagePicked && language) || user.preferredLanguage || language || current?.defaultLanguage;
      if (lng && lng !== i18n.language) i18n.changeLanguage(lng);
      if (lng && lng !== user.preferredLanguage) saveLanguage(lng);
      else session.set({ languagePicked: false });
    },
    [setLook],
  );

  // An answer that arrives after somebody else has logged in on this phone is not for them.
  const applyMine = useCallback(
    (user) => {
      const { accessToken, userId } = session.get();
      if (accessToken && (!userId || userId === user.id)) applyMe(user);
    },
    [applyMe],
  );

  const refreshMe = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get('/me');
      applyMine(data);
      return data;
    } catch (err) {
      setError(err);
      return null;
    }
  }, [applyMine]);

  const missing = Boolean(s.accessToken) && !me;
  useEffect(() => {
    // Not logged in (any more), or a user whose profile is not loaded yet.
    if (!s.accessToken) forgetData();
    else if (missing) api.get('/me').then(({ data }) => applyMine(data), setError);
  }, [s.accessToken, missing, applyMine]);

  // What somebody may do can change while the app stays open for days on a phone: asked again when it is looked at after a while.
  const known = Boolean(me);
  useEffect(() => {
    if (!known) return undefined;
    let asked = Date.now();
    const look = () => {
      if (document.visibilityState !== 'visible' || Date.now() - asked < AGAIN) return;
      asked = Date.now();
      api.get('/me').then(
        ({ data }) => applyMine(data),
        () => {},
      ); // no internet: next time
    };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [known, applyMine]);

  const login = useCallback(
    async (identifier, password) => {
      const { data } = await api.post('/auth/login', { identifier, password });
      session.set({ accessToken: data.accessToken, refreshToken: data.refreshToken, logoutReason: null, yearId: null });
      applyMe(data.user);
      return data.user;
    },
    [applyMe],
  );

  // The session ends at once: whoever closes the app right after the tap, or has a phone whose storage is slow or damaged,
  // must not leave the next person logged in.
  const logout = useCallback(() => {
    const { refreshToken } = session.get();
    clearQueue();
    clearKept();
    session.clear();
    setMe(null);
    api.post('/auth/logout', { refreshToken }).catch(() => {});
  }, []);

  const switchSchool = useCallback(
    (schoolId) => {
      session.set({ schoolId, yearId: null });
      queryClient.clear();
      const next = me?.schools.find((x) => x.id === schoolId);
      setLook(me?.look ?? next?.look);
    },
    [me, setLook],
  );

  const value = useMemo(() => {
    const school = me?.schools.find((x) => x.id === s.schoolId) || null;
    return {
      me,
      school,
      role: school?.role, // what kind of work: always a built-in one
      access: school && { role: school.role, permissions: school.permissions }, // what this person may do: can(access, 'marks.write')
      loading: missing && !error,
      error: missing ? error : null,
      login,
      logout,
      refreshMe,
      applyMe: applyMine,
      switchSchool,
    };
  }, [me, s.schoolId, missing, error, login, logout, refreshMe, applyMine, switchSchool]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

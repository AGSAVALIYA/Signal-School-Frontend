import { api } from './client';
import { session } from './session';

// Keeps the language somebody chose: at once on this phone, and in the profile as soon as that works. Until the profile has
// it (weak internet, the app closed right after the tap), the choice on the phone counts; `applyMe` then sends it again.
export function saveLanguage(code) {
  session.set({ language: code, languagePicked: true });
  if (!session.get().accessToken) return; // on the login screen: saved after logging in
  api
    .patch('/me', { preferredLanguage: code })
    .then(() => {
      if (session.get().language === code) session.set({ languagePicked: false });
      return api.get('/me'); // the copy that is used when the app starts without internet gets it too
    })
    .catch(() => {});
}

// The link in the office's WhatsApp message to a new teacher: it opens the login form with number and password filled in,
// so that nobody has to copy them on a small phone. They stand behind the "#", which browsers never send to a server.
export const inviteLink = (login, password) => `${window.location.origin}/#${new URLSearchParams({ login, password })}`;

function read() {
  const given = new URLSearchParams(window.location.hash.slice(1));
  if (!given.get('login')) return null;
  // Out of the address at once: not in the history, not on a screenshot.
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  return { login: given.get('login'), password: given.get('password') ?? '' };
}

// Read when the app starts; good for one login.
let invite = read();
export const getInvite = () => invite;
export const forgetInvite = () => (invite = null);

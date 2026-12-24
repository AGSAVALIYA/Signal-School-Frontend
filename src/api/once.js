// A save that must happen only once, however often it is sent. When the connection drops, nobody knows whether the server
// got it; sent again with the same key, the server answers with what it already saved instead of adding it twice.

export const withKey = (key, config) => ({ ...config, headers: { ...config?.headers, 'Idempotency-Key': key } });

// For one opened form. (crypto.randomUUID exists only on https, and schools also run the app on their own network.)
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;

// For a form that stays open: the same content keeps its key until it is saved (`done`), a corrected one gets a new key.
export function keyring() {
  let last = {};
  return {
    keyFor(body) {
      const text = JSON.stringify(body);
      if (last.text !== text) last = { text, key: newKey() };
      return last.key;
    },
    done: () => (last = {}),
  };
}

// For content that is the same when it is chosen again, such as a part of an Excel file: 53-bit hash (cyrb53).
export function contentKey(value) {
  const text = JSON.stringify(value);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${text.length.toString(36)}-${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).padStart(8, '0')}`;
}

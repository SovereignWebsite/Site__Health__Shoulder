// Load a shared part from the cast host: fetch it (no credentials, CORS, no redirects), compute the sha256 of the
// bytes, compare with the same-origin pin, and only then parse. A mismatch, a redirect or a failed fetch throws
// before anything is parsed. No DOM here, so node tests can drive it with a fake fetch (review SV-1, SV-2).
export const FETCH_OPTIONS = Object.freeze({ credentials: 'omit', mode: 'cors', redirect: 'error' });

export async function loadPinned(part, { fetchImpl = fetch, parse = (text) => JSON.parse(text) } = {}) {
  const res = await fetchImpl(part.url, FETCH_OPTIONS);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const bytes = await res.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== part.sha256) throw new Error('sha256 mismatch');
  return parse(new TextDecoder().decode(bytes));
}

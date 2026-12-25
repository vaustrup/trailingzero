// Counts page views with GoatCounter (https://trailingzero.goatcounter.com), without cookies.
// Sends the page's address without anything after ? or # (chart settings, people's journeys), its title, the site the visitor
// came from and the screen width. GoatCounter adds browser, system, language and country from the request itself.
// GoatCounter's own script isn't used because it always sends the part after the ?.
//
// Nothing is counted in frames (embeds, and pages other sites frame), on other addresses than HOST (local servers, copies of
// the site), on error pages, or for visitors who opted out on /privacy/. What is said there has to match this file.

const HOST = 'trailingzero.net';
const COUNTER = 'https://trailingzero.goatcounter.com/count';
const OFF = 'no-count'; // localStorage

export function optedOut(): boolean {
  try { return localStorage.getItem(OFF) === '1'; } catch { return false; }
}

/** Remembers the choice; false if the browser doesn't allow that. */
export function setOptedOut(off: boolean): boolean {
  try {
    if (off) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF);
    return true;
  } catch { return false; }
}

/** The other site's address without page or settings; empty within this site. */
function from(): string {
  try {
    const u = new URL(document.referrer);
    return u.host === location.host ? '' : `${u.protocol}//${u.host}/`;
  } catch { return ''; }
}

function send() {
  if (optedOut()) return;
  const q = new URLSearchParams({ p: location.pathname, t: document.title, s: String(screen.width), rnd: Math.random().toString(36).slice(2, 7) });
  const r = from();
  if (r) q.set('r', r);
  if (navigator.webdriver) q.set('b', '153'); // GoatCounter's number for automated browsers, which it leaves out
  fetch(`${COUNTER}?${q}`, { mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {});
}

/** Counts this page view, once the page is actually on screen. */
export function countVisit() {
  if (location.hostname !== HOST || window.top !== window.self) return;
  if (document.visibilityState === 'visible') return send();
  document.addEventListener('visibilitychange', function seen() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', seen);
    send();
  });
}

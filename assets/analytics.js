// jaszatrener.pl — statystyki strony bez ciasteczek. Strona stoi na GitHub Pages, zdarzenia przyjmuje serwer
// GymDuet (POST https://gymduet.pl/api/v1/public/site/event, zapytanie między domenami, treść text/plain —
// bez preflightu). Panel z wynikami jest na serwerze GymDuet, nie na tej stronie.
//
// - jedna odsłona („pv”) po załadowaniu strony,
// - kliknięcia elementów z atrybutem data-track="<klucz>" (klucz ^[a-z0-9_.:-]{1,64}$),
// - kontakt: każde kliknięcie kanału, gdziekolwiek na stronie, to dokładnie jedno zdarzenie
//   „contact:instagram|messenger|email|ankieta” (kanał z adresu linku; Instagram i Facebook w stopce to
//   profile, nie kontakt), otwarcie okna wyboru kanału: „contact:open” (assets/pop-e.js),
// - quiz: „quiz:start” po pierwszej odpowiedzi i „quiz:finish” przy wyniku, raz na odsłonę (assets/pop-a.js),
// - sekcja z data-track-form="contact" w widoku: „form:view:contact”,
// - głębokość przewinięcia „scroll:50:home” / „scroll:90:home”,
// - nic nie wysyłamy przy Do Not Track i Global Privacy Control ani z innego adresu niż jaszatrener.pl
//   (podgląd lokalny wysyła do własnego serwera: dev-server.mjs),
// - skrypt niczego nie zapisuje w przeglądarce i niczego z jej pamięci nie czyta,
// - brak skryptu albo serwera statystyk nie wpływa na działanie strony (window.gdTrack?.(...)).
(() => {
  'use strict';
  const SITE_HOSTS = ['jaszatrener.pl', 'www.jaszatrener.pl'];
  const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
  const PATH = '/api/v1/public/site/event';
  const ENDPOINT = SITE_HOSTS.includes(location.hostname)
    ? 'https://gymduet.pl' + PATH
    : LOCAL_HOSTS.includes(location.hostname) ? PATH : null;
  const KEY_RE = /^[a-z0-9_.:-]{1,64}$/;
  const UTM_RE = /^[a-z0-9_.-]{1,64}$/;
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];
  const FORM_ID_RE = /^[a-z0-9_.-]{1,40}$/;
  const MAX_AUTO_EVENTS = 40;
  // Klucze po normalizacji ścieżki w pageSlug (bez końcowego ukośnika, bez .html i index).
  const SLUGS = {
    '/': 'home',
    '/oferta': 'oferta',
    '/metamorfozy': 'metamorfozy',
    '/o-mnie': 'o-mnie',
    '/jak-to-dziala': 'jak-to-dziala',
    '/opinie': 'opinie',
    '/faq': 'faq',
    '/kontakt': 'kontakt',
    '/polityka-prywatnosci': 'polityka',
    '/regulamin': 'regulamin',
    '/404': '404',
  };

  // Zawsze zdefiniowane, żeby kod strony mógł wołać bez sprawdzania; aktywne niżej.
  window.gdTrack = () => undefined;

  const optedOut = () =>
    navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1' || navigator.globalPrivacyControl === true;

  /** Parametry kampanii: tylko utm_source / utm_medium / utm_campaign, małe litery; inna wartość = pole pomijamy. */
  const utmParams = (search) => {
    const out = {};
    let params;
    try {
      params = new URLSearchParams(search);
    } catch {
      return out;
    }
    for (const key of UTM_KEYS) {
      const value = (params.get(key) || '').trim().toLowerCase();
      if (UTM_RE.test(value)) out[key] = value;
    }
    return out;
  };

  /** Ścieżka → stały fragment klucza przewinięcia (jak pageSlug w website/src/lib/track.ts). */
  const pageSlug = (path) => {
    const forced = document.documentElement.dataset.trackSlug || '';
    if (/^[a-z0-9_.-]{1,40}$/.test(forced)) return forced;
    const clean = path.replace(/[#?].*$/, '').replace(/\.html$/, '').replace(/(^|\/)index$/, '').replace(/\/+$/, '') || '/';
    return SLUGS[clean] || (clean.replace(/^\//, '').replace(/[^a-z0-9_.:-]+/g, '-').slice(0, 40) || 'other');
  };

  /** Tylko adres źródłowy (protokół + host) — bez ścieżki i zapytania, w których bywają dane osobowe. */
  const referrerOrigin = () => {
    try {
      if (!document.referrer) return '';
      const u = new URL(document.referrer);
      if (u.host === location.host) return '';
      return /^https?:$/.test(u.protocol) ? u.origin : '';
    } catch {
      return '';
    }
  };

  const send = (event) => {
    const body = JSON.stringify(event);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    } catch {
      // sendBeacon niedostępny albo odrzucony — spróbuj fetch niżej.
    }
    if (!window.fetch) return;
    fetch(ENDPOINT, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'text/plain' },
      mode: 'no-cors',
      credentials: 'omit',
      keepalive: true,
    }).catch(() => undefined);
  };

  if (!ENDPOINT || optedOut()) return;

  const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'pl';
  const utm = utmParams(location.search);
  const webdriver = navigator.webdriver === true;
  const base = () => Object.assign({
    p: location.pathname,
    r: referrerOrigin(),
    l: lang,
  }, utm, webdriver ? { wd: 1 } : {});

  send(Object.assign({ t: 'pv' }, base()));

  /** Kanał kontaktu z adresu linku albo null. Profile w stopce (Instagram) nie są kontaktem, e-mail jest. */
  const contactChannel = (link) => {
    const href = link.href || '';
    // E-mail jest ukryty przed robotami (kontakt.js): liczy się kliknięcie, które go odsłania albo otwiera pocztę.
    if (link.dataset.odsloniety) return null;
    if (link.dataset.chron === 'mail' || /^mailto:/i.test(href)) return 'email';
    let host = '';
    try {
      host = new URL(href).hostname.replace(/^www\./, '');
    } catch {
      return null;
    }
    if (host === 'm.me') return 'messenger';
    if (host === 'forms.gle' || (host === 'docs.google.com' && href.includes('/forms/'))) return 'ankieta';
    if (host === 'ig.me' || (host === 'instagram.com' && !link.closest('footer'))) return 'instagram';
    return null;
  };

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest('[data-track]');
    const key = target && target.dataset.track;
    // <summary> w <details>: liczymy tylko rozwinięcie (w chwili kliknięcia details jest jeszcze zamknięty).
    const closing = target && target.tagName === 'SUMMARY' && target.parentElement instanceof HTMLDetailsElement && target.parentElement.open;
    // Klucze „contact:*” wysyła wyłącznie kod niżej — jedno kliknięcie, jedno zdarzenie kontaktu.
    if (key && KEY_RE.test(key) && !key.startsWith('contact:') && !closing) send(Object.assign({ t: 'click', k: key }, base()));
    const link = event.target.closest('a[href]');
    const channel = link && contactChannel(link);
    if (channel) send(Object.assign({ t: 'click', k: 'contact:' + channel }, base()));
  }, { capture: true, passive: true });

  // --- zdarzenia z kodu (window.gdTrack) i automatyczne -------------------------------------------
  let autoSent = 0;
  const sentOnce = new Set();
  const track = (key) => {
    if (typeof key !== 'string' || !KEY_RE.test(key) || autoSent >= MAX_AUTO_EVENTS) return;
    autoSent += 1;
    send(Object.assign({ t: 'click', k: key }, base()));
  };
  const trackOnce = (key) => {
    if (sentOnce.has(key)) return;
    sentOnce.add(key);
    track(key);
  };
  // Kroki quizu liczymy raz na odsłonę, także gdy ktoś przejdzie go jeszcze raz.
  window.gdTrack = (key) => {
    if (typeof key === 'string' && key.startsWith('quiz:')) trackOnce(key);
    else track(key);
  };

  // Sekcja kontaktu w widoku (≥ 50% elementu albo ≥ 50% ekranu, gdy element wyższy).
  const formId = (el) => {
    const id = el instanceof HTMLElement ? el.dataset.trackForm : undefined;
    return id && FORM_ID_RE.test(id) ? id : null;
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const visible = entry.intersectionRect.height;
        const viewport = entry.rootBounds ? entry.rootBounds.height : window.innerHeight;
        const needed = 0.5 * Math.min(entry.boundingClientRect.height, viewport);
        if (visible <= 0 || visible < needed) continue;
        const id = formId(entry.target);
        if (id) trackOnce('form:view:' + id);
        observer.unobserve(entry.target);
      }
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    const observeForms = () => document.querySelectorAll('[data-track-form]').forEach((el) => observer.observe(el));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeForms, { once: true });
    else observeForms();
  }

  // Głębokość przewinięcia.
  const scrollSlug = pageSlug(location.pathname);
  const depths = [50, 90];
  let scrollTimer = 0;
  const checkScroll = () => {
    scrollTimer = 0;
    const doc = document.documentElement;
    const viewport = window.innerHeight;
    const total = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
    if (viewport <= 0 || total < viewport * 1.5) return;
    const reached = ((window.scrollY + viewport) / total) * 100;
    for (const depth of depths) {
      if (reached >= depth) trackOnce('scroll:' + depth + ':' + scrollSlug);
    }
    if (depths.every((d) => sentOnce.has('scroll:' + d + ':' + scrollSlug))) {
      window.removeEventListener('scroll', onScroll);
    }
  };
  const onScroll = () => {
    if (!scrollTimer) scrollTimer = window.setTimeout(checkScroll, 250);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
})();

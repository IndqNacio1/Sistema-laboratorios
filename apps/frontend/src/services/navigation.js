import { appRoutes } from '../routes/appRoutes.js';

const changeEvent = 'laboratorio-navigation';
const paths = new Set(['/', '/login', '/crear-cuenta', '/recuperar-cuenta', ...appRoutes.flatMap(route => [route.path, ...(route.aliases || [])])]);

export function getLocationSnapshot() {
  return window.location.pathname + window.location.search + window.location.hash;
}

export function subscribeNavigation(listener) {
  window.addEventListener('popstate', listener);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(changeEvent, listener);
  };
}

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.href);
  if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) throw new Error('La navegación debe permanecer dentro de la aplicación.');
  const next = url.pathname + url.search + url.hash;
  if (next === getLocationSnapshot()) return;
  window.history[replace ? 'replaceState' : 'pushState'](null, '', next);
  window.dispatchEvent(new Event(changeEvent));
}

export function shouldNavigate(event, link) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !link) return false;
  const target = link.getAttribute('target');
  if ((target && target.toLowerCase() !== '_self') || link.hasAttribute('download') || link.hasAttribute('data-full-navigation') || link.relList?.contains('external')) return false;
  const href = link.getAttribute('href');
  if (!href || href.startsWith('#')) return false;
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin || !paths.has(url.pathname)) return false;
  if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return false;
  return true;
}

export function installNavigation() {
  const click = event => {
    const element = event.target?.closest ? event.target : event.target?.parentElement;
    const link = element?.closest('a[href]');
    if (!shouldNavigate(event, link)) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  };
  document.addEventListener('click', click);
  return () => document.removeEventListener('click', click);
}

import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * CVLN 404 — mini-jeu commun aux applications du groupe (public/cvln-404.js, sans dépendance).
 *
 * Le visiteur rétablit la route coupée vers la page la plus proche ; des liens directs restent
 * visibles. Le composant distingue 404, page retirée, serveur en réveil et hors ligne. La sonde
 * `health` tient le serveur pour réveillé dès qu'il répond autre chose que 502 ou 503.
 *
 * `children` est le contenu de repli : affiché tant que le script n'est pas chargé (et lu par les
 * tests), il est remplacé par le jeu dès que l'élément <cvln-404> est défini.
 */
const SCRIPT_ID = 'cvln-404-script';

function publicBase() {
  try {
    if (typeof process !== 'undefined' && process.env && process.env.PUBLIC_URL) return process.env.PUBLIC_URL;
  } catch (e) { /* bundler without process */ }
  return '';
}

function loadScript() {
  if (typeof window === 'undefined' || !window.customElements) return;
  if (window.customElements.get('cvln-404') || document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.src = `${publicBase()}/cvln-404.js`;
  script.defer = true;
  document.head.appendChild(script);
}

export default function Cvln404Game({ app, routes = [], home = '/', archive, health, status = 'auto', logo, lang = 'fr', children }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(loadScript, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // Internal routes go through the app's router (no full reload); 'reload' stays with the component.
    const onNavigate = (event) => {
      const route = event.detail && event.detail.route;
      if (route === 'back') { event.preventDefault(); navigate(-1); }
      else if (typeof route === 'string' && route.startsWith('/')) { event.preventDefault(); navigate(route); }
    };
    el.addEventListener('cvln-404-navigate', onNavigate);
    return () => el.removeEventListener('cvln-404-navigate', onNavigate);
  }, [navigate]);

  return React.createElement('cvln-404', {
    ref,
    app,
    status,
    home,
    archive,
    health,
    logo,
    lang,
    path: pathname,
    routes: JSON.stringify(routes),
    'data-testid': 'cvln-404-game',
  }, children);
}

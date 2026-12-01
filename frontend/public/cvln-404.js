/*! cvln-404 v6 · la page d'erreur CVLN devient un mini-jeu · sans dépendance
 *
 * <script src="/cvln-404.js" defer></script>
 * <cvln-404 app="academy" status="auto" health="/api/health" home="/" archive="/archives"
 *           routes='["/","/formations","/dashboard"]' logo="/logo.svg" lang="fr"></cvln-404>
 *
 * Le jeu : la route vers la page demandée est coupée. Le visiteur tourne les tuiles pour relier
 * « Vous êtes ici » à l'une des stations proposées (les pages les plus proches de l'adresse tapée).
 * La ligne rétablie, un signal la parcourt et la page s'ouvre. Des liens directs restent visibles
 * pour qui ne veut pas jouer ; pendant un réveil de serveur ou une coupure réseau, le jeu fait patienter.
 *
 * status : auto (défaut) | 404 | 410 | 503 | off.
 * Événements : cvln-404-navigate (detail.route : chemin, 'back' ou 'reload' ; annulable),
 *              cvln-404-report (app, status, path, ref), cvln-404-solved (moves, seconds, route).
 * Méthode : el.ready() signale que le service est revenu (sinon la sonde `health` s'en charge).
 * Le composant n'envoie rien lui-même et ne lit aucune donnée personnelle.
 */
(() => {
  if (customElements.get('cvln-404')) return;

  // name, accent, ground, ink, headline FR, text FR, action FR, tagline, headline EN
  const APPS = {
    'kiltikonet': ['Kiltikonet', '#ffb75d', '#161319', '#f5f6ff', 'La route a changé.', 'La culture continue de circuler, même quand un chemin disparaît.', 'Retrouver Kiltikonet', 'Réseau culturel', 'The route has changed.'],
    'culture-connect': ['Culture Connect', '#ff826b', '#21121c', '#f5f6ff', 'Le rendez-vous a bougé.', 'Les rencontres continuent. Retrouve les événements et les expériences culturelles.', 'Voir les événements', 'Rencontres & événements', 'The meeting point has moved.'],
    'observatory': ['Observatory', '#69e2ff', '#071521', '#f5f6ff', 'Zone non cartographiée.', 'Cette coordonnée ne correspond à aucune page. Reprends ton exploration du territoire.', 'Retour à la carte', 'Observation géospatiale', 'Uncharted area.'],
    'orbital': ['Orbital', '#bea7ff', '#141126', '#f5f6ff', 'Hors orbite.', 'Cette destination a quitté sa trajectoire. Reviens dans ton espace professionnel.', 'Retour à Orbital', 'Espace professionnel', 'Out of orbit.'],
    'network': ['Kiltikonet Network', '#7ee6a2', '#0b1e19', '#f5f6ff', 'Un relais est introuvable.', 'Le réseau reste actif. Reconnecte-toi à un autre point de notre écosystème.', 'Explorer le réseau', 'Réseau territorial', 'A relay is missing.'],
    'kora': ['KORA', '#f2efff', '#100b22', '#f5f6ff', 'The show goes on.', 'Ce contenu a quitté l’écran. Il reste tant de choses à ressentir.', 'Reprendre le spectacle', 'Feel everything', 'The show goes on.'],
    'factory-maker': ['Factory Maker Studio', '#f4c276', '#171511', '#f5f6ff', 'Scène introuvable.', 'La Factory est toujours en activité. Reviens au plateau pour poursuivre la création.', 'Retour à la Factory', 'Music · Film · Business', 'Stage not found.'],
    'frekcore': ['FREKCORE', '#64f5bd', '#071a16', '#f5f6ff', 'Adresse non résolue.', 'Le noyau ne trouve pas cette ressource. Reviens au point d’entrée du système.', 'Retour au noyau', 'FREK-ID / Infrastructure', 'Address not resolved.'],
    'laurent-ia': ['Laurent.ia', '#9cbeff', '#0d1220', '#f5f6ff', 'Je ne trouve pas ce chemin.', 'Cette page ne fait pas partie du contexte disponible. Reviens à notre conversation.', 'Revenir à Laurent.ia', 'Intelligence artificielle', 'I can’t find this path.'],
    'academy': ['CVLN Academy', '#246bda', '#f4f6fb', '#172846', 'Un chapitre reste à écrire.', 'Cette leçon est introuvable. Retrouve ton parcours et continue à apprendre.', 'Reprendre mon parcours', 'Apprendre / Transmettre', 'A chapter is still unwritten.'],
    'agent-factory': ['CVLN Agent Factory', '#ffb36a', '#161b22', '#f5f6ff', 'Mission interrompue.', 'La ressource demandée est absente. Reviens à l’atelier pour retrouver tes agents.', 'Retour à l’atelier', 'Orchestration d’agents', 'Mission interrupted.'],
    'command-center': ['CVLN Command Center', '#7effa5', '#0b1911', '#f5f6ff', 'Point de contrôle perdu.', 'Le centre de commande reste accessible. Reviens au tableau de bord pour rétablir la navigation.', 'Retour au tableau de bord', 'Pilotage / Supervision', 'Checkpoint lost.'],
    'meta-cvln': ['Meta CVLN', '#c7a2ff', '#151028', '#f5f6ff', 'Le portail est instable.', 'Cette porte ne mène plus à un espace disponible. Reviens au point de passage principal.', 'Retour au portail', 'Espaces numériques', 'The portal is unstable.'],
    'wallet': ['CVLN Wallet', '#efcb75', '#141812', '#f5f6ff', 'Le passage est introuvable.', 'Cette adresse n’est pas une page du Wallet. Retourne à ton espace pour consulter tes opérations.', 'Retour au Wallet', 'Portefeuille numérique', 'This passage is missing.'],
    'kiltikonet-os': ['Kiltikonet OS', '#91c6ff', '#0b1423', '#f5f6ff', 'Module non trouvé.', 'Le système ne parvient pas à ouvrir cette destination. Reviens à ton espace de travail.', 'Retour à l’espace de travail', 'Système opérationnel', 'Module not found.']
  };

  // Per-app wording of the game's goal (FR), keeping each brand's voice.
  const GOAL = {
    'kiltikonet': 'Rétablis la route.', 'culture-connect': 'Rouvre l’accès au rendez-vous.', 'observatory': 'Recartographie le passage.',
    'orbital': 'Remets la trajectoire en orbite.', 'network': 'Reconnecte le relais.', 'kora': 'Raccorde l’écran.',
    'factory-maker': 'Recâble le plateau.', 'frekcore': 'Recâble le noyau.', 'laurent-ia': 'Renoue le fil de la conversation.',
    'academy': 'Retrace ton parcours.', 'agent-factory': 'Réassemble la mission.', 'command-center': 'Rétablis la liaison de contrôle.',
    'meta-cvln': 'Stabilise le portail.', 'wallet': 'Rétablis le passage.', 'kiltikonet-os': 'Reconnecte le module.'
  };

  const T = {
    fr: {
      here: 'Vous êtes ici', how: 'Touchez une tuile pour la tourner. Reliez « Vous êtes ici » à une station : la page s’ouvre.',
      keys: 'Clavier : flèches pour se déplacer, Entrée pour tourner.', moves: 'coups', secs: 's', best: 'record',
      hint: 'Indice', shuffle: 'Nouvelle ligne', direct: 'Sans jouer :', solved: (m, s) => `Ligne rétablie en ${m} coups et ${s} s.`,
      opening: (r) => `Ouverture de ${r}…`, back: 'Page précédente', report: 'Signaler ce lien', reported: 'Merci, le lien est signalé.',
      ref: 'Référence', copied: 'copiée', home: 'Accueil', archive: 'Archives',
      s404: 'Erreur 404 · route coupée', s410: '410 · station fermée', s503: '503 · serveur en réveil', soff: 'Hors ligne',
      h410: 'Cette page a été retirée.', d410: 'Son contenu est conservé. Rétablissez la ligne vers les archives ou l’accueil.',
      h503: (n) => `${n} se réveille.`, d503: 'Le service était en veille, comptez jusqu’à une minute. Jouez en attendant : la page vous attend au bout de la ligne.',
      hoff: 'Vous êtes hors ligne.', doff: 'Votre appareil n’a plus de réseau. Le jeu fonctionne sans connexion, et la page repart au retour du signal.',
      wait: (s) => `réveil · ${s} s`, ready: 'Le service est prêt.', resume: 'Reprendre ma navigation', board: 'Plateau du jeu',
      tile: (r, c, k) => `Tuile ligne ${r}, colonne ${c}${k ? ', reliée' : ''}`, station: 'Station'
    },
    en: {
      here: 'You are here', how: 'Tap a tile to turn it. Connect “You are here” to a station and the page opens.',
      keys: 'Keyboard: arrows to move, Enter to turn.', moves: 'moves', secs: 's', best: 'best',
      hint: 'Hint', shuffle: 'New line', direct: 'Skip the game:', solved: (m, s) => `Line restored in ${m} moves and ${s} s.`,
      opening: (r) => `Opening ${r}…`, back: 'Previous page', report: 'Report this link', reported: 'Thanks, the link is reported.',
      ref: 'Reference', copied: 'copied', home: 'Home', archive: 'Archive',
      s404: 'Error 404 · route cut', s410: '410 · station closed', s503: '503 · server waking up', soff: 'Offline',
      h410: 'This page has been retired.', d410: 'Its content is kept. Restore the line to the archive or the home page.',
      h503: (n) => `${n} is waking up.`, d503: 'The service was asleep; allow up to a minute. Play while you wait: your page is at the end of the line.',
      hoff: 'You are offline.', doff: 'Your device has lost its connection. The game works offline, and the page resumes when the signal returns.',
      wait: (s) => `waking up · ${s} s`, ready: 'The service is ready.', resume: 'Continue browsing', board: 'Game board',
      tile: (r, c, k) => `Tile row ${r}, column ${c}${k ? ', connected' : ''}`, station: 'Station'
    }
  };

  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, -1, 0, S], [E, 0, 1, W], [S, 1, 0, N], [W, 0, -1, E]];
  const rot = (m, r) => { for (let i = 0; i < (r & 3); i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (p) => ('/' + String(p || '').trim().replace(/^\/+/, '')).toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function nearest(path, routes) {
    const p = norm(path), seg = p.split('/').pop();
    const ranked = routes.filter((r) => norm(r) !== p).map((r) => {
      const rn = norm(r), rs = rn.split('/').pop();
      const dist = Math.min(lev(p, rn), lev(seg, rs) + (p.split('/').length !== rn.split('/').length ? 1 : 0));
      return { r, score: Math.max(0, 1 - dist / Math.max(p.length, rn.length, 4)) };
    }).sort((a, b) => b.score - a.score);
    const strong = ranked.filter((x) => x.score >= 0.5);
    return (strong.length ? strong : ranked).slice(0, 3);
  }
  function ref(app, status, path) {
    let h = 2166136261;
    for (const c of app + '|' + status + '|' + norm(path)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return `CVLN-${status === 'off' ? 'NET' : status}-${(h >>> 0).toString(16).slice(-4).toUpperCase()}`;
  }
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

  // A random spanning tree over the grid (every cell reachable), plus the outside links:
  // "you are here" on the left edge, one station per exit row on the right edge.
  function puzzle(rows, cols, startRow, exitRows) {
    const mask = Array.from({ length: rows }, () => Array(cols).fill(0));
    const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
    const stack = [[startRow, 0]]; seen[startRow][0] = true;
    while (stack.length) {
      const [r, c] = stack[stack.length - 1];
      const opts = DIRS.filter(([, dr, dc]) => { const rr = r + dr, cc = c + dc; return rr >= 0 && rr < rows && cc >= 0 && cc < cols && !seen[rr][cc]; });
      if (!opts.length) { stack.pop(); continue; }
      // Lean right a little, so lines read left to right like a route.
      const east = opts.find((o) => o[0] === E);
      const [bit, dr, dc, back] = east && Math.random() < 0.3 ? east : opts[Math.floor(Math.random() * opts.length)];
      mask[r][c] |= bit; mask[r + dr][c + dc] |= back; seen[r + dr][c + dc] = true; stack.push([r + dr, c + dc]);
    }
    mask[startRow][0] |= W;
    exitRows.forEach((er) => { mask[er][cols - 1] |= E; });
    return mask;
  }

  const CSS = `
:host{display:block;--accent:#9cf;--ground:#10151e;--ink:#f5f6ff;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink)}
*{box-sizing:border-box;min-width:0}
.wrap{color:var(--ink);position:relative;overflow:hidden;background:radial-gradient(ellipse at 70% 30%,color-mix(in srgb,var(--accent) 9%,var(--ground)),var(--ground) 70%);border-radius:var(--cvln-404-radius,0);min-height:var(--cvln-404-min-height,100dvh);display:grid;grid-template-rows:auto 1fr auto}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px clamp(16px,4vw,40px)}
.id{display:flex;align-items:center;gap:10px}.id b{display:block;font-size:15px}.id small{display:block;font-size:13px;opacity:.65}
.mark{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:var(--logo-bg,color-mix(in srgb,var(--accent) 12%,var(--ground)));border:2px solid var(--accent);font-weight:850;font-size:13px;color:var(--accent);flex:none}
.mark img{width:72%;height:72%;object-fit:contain}
.status{font-size:13px;font-weight:700;color:var(--accent);text-align:right;max-width:52%}
.mid{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(16px,3vw,40px);align-items:center;padding:0 clamp(16px,4vw,40px) 16px}
h1{font-size:clamp(30px,4.6vw,52px);line-height:1.03;letter-spacing:-.045em;margin:0 0 10px;font-weight:800}
.lead{margin:0 0 14px;opacity:.8;max-width:34em}
.goal{font-size:clamp(18px,2vw,22px);font-weight:750;color:var(--accent);margin:0 0 4px;letter-spacing:-.01em}
.how{margin:0;font-size:14px;opacity:.75}
.stats{display:flex;flex-wrap:wrap;gap:6px 14px;margin:12px 0;font-size:14px;font-variant-numeric:tabular-nums}
.stats b{font-size:20px;letter-spacing:-.02em}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.direct{margin-top:14px;font-size:14px}
.direct span{opacity:.65;margin-right:2px}
.direct a{color:inherit;font-family:ui-monospace,monospace;font-size:14px;padding:4px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--ink) 22%,transparent);text-decoration:none}
.direct a:hover{border-color:var(--accent);color:var(--accent)}
button{font:inherit;color:inherit;cursor:pointer}
button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.cta{border:0;border-radius:999px;background:var(--accent);color:var(--ground);padding:10px 18px;font-weight:750;min-height:44px}
.ghost{border:1px solid color-mix(in srgb,var(--ink) 24%,transparent);background:transparent;border-radius:999px;padding:9px 16px;min-height:44px}
.board{display:grid;grid-template-columns:auto 1fr auto;align-items:stretch;gap:0}
.side{display:grid;align-items:center;gap:4px}
.lbl{display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;line-height:1.15;text-align:center;padding:0 6px}
.lbl.start{color:var(--accent)}
.lbl.start i{display:block;width:44px;height:44px;border-radius:50%;border:4px solid var(--accent);margin:0 auto 4px;display:grid;place-items:center;font-style:normal;font-weight:850;font-size:14px;background:var(--ground)}
.lbl.exit{justify-content:flex-start;font-family:ui-monospace,monospace;font-weight:600;gap:6px;max-width:9.5em;overflow-wrap:anywhere}
.lbl.exit::before{content:"";width:16px;height:16px;flex:none;border-radius:50%;border:4px solid color-mix(in srgb,var(--ink) 35%,transparent);background:var(--ground)}
.lbl.exit.on{color:var(--accent)}.lbl.exit.on::before{border-color:var(--accent);box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 20%,transparent)}
.grid{display:grid;gap:4px;padding:6px;border-radius:16px;background:color-mix(in srgb,var(--ink) 5%,transparent);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);position:relative}
.tile{aspect-ratio:1;border:0;padding:0;border-radius:10px;background:color-mix(in srgb,var(--ink) 4%,var(--ground));position:relative;touch-action:manipulation}
.tile svg{position:absolute;inset:0;width:100%;height:100%;transition:transform .14s ease-out}
.tile path{stroke:color-mix(in srgb,var(--ink) 30%,transparent);stroke-width:14;stroke-linecap:round;fill:none}
.tile circle{fill:color-mix(in srgb,var(--ink) 30%,transparent)}
.tile.on path{stroke:var(--accent)}.tile.on circle{fill:var(--accent)}
.tile.on{background:color-mix(in srgb,var(--accent) 10%,var(--ground))}
.tile.hint{box-shadow:inset 0 0 0 3px var(--accent)}
.train{position:absolute;width:18px;height:18px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 30%,transparent),0 0 24px var(--accent);translate:-50% -50%;pointer-events:none;z-index:3}
.banner{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--accent) 16%,var(--ground));border:1px solid var(--accent);margin-top:12px}
.bot{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;padding:12px clamp(16px,4vw,40px) 18px;border-top:1px solid color-mix(in srgb,var(--ink) 12%,transparent);font-size:13px}
.ref{border:0;background:none;padding:0;font-family:ui-monospace,monospace;opacity:.75;text-decoration:underline dotted;text-underline-offset:3px;font-size:13px}
.note{position:absolute;left:50%;bottom:70px;translate:-50% 0;background:#111318;color:#fff;border:1px solid #ffffff30;border-radius:10px;padding:8px 14px;font-size:13px;max-width:90%;z-index:5}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes pop{50%{transform:scale(1.06)}}
.won .tile.on{animation:pop .5s ease-out}
@media(max-width:820px){.mid{grid-template-columns:minmax(0,1fr)}.board{order:2}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

  class CVLN404 extends HTMLElement {
    static get observedAttributes() { return ['app', 'status', 'routes', 'path', 'home', 'archive', 'logo', 'logo-bg', 'lang', 'health']; }
    constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); this.timer = null; this.clock = null; }
    connectedCallback() {
      this.onOnline = () => { if (this.state === 'off') this.ready(); };
      addEventListener('online', this.onOnline);
      this.resolve();
    }
    disconnectedCallback() { removeEventListener('online', this.onOnline); clearInterval(this.timer); clearInterval(this.clock); }
    attributeChangedCallback() { if (this.isConnected) { clearTimeout(this.deb); this.deb = setTimeout(() => this.resolve(), 0); } }
    set logo(v) { this.logoSrc = v; if (this.wrap) this.render(); }

    get slug() { return APPS[this.getAttribute('app')] ? this.getAttribute('app') : 'kiltikonet'; }
    get conf() { return APPS[this.slug]; }
    get en() { return this.getAttribute('lang') === 'en'; }
    get t() { return T[this.en ? 'en' : 'fr']; }
    get routes() { try { const r = JSON.parse(this.getAttribute('routes') || '[]'); return Array.isArray(r) && r.length ? r.map(String) : ['/']; } catch { return ['/']; } }
    get path() { return this.getAttribute('path') || location.pathname; }

    async resolve() {
      clearInterval(this.timer); this.isReady = false;
      const want = this.getAttribute('status') || 'auto';
      if (want !== 'auto') this.state = want;
      else if (!navigator.onLine) this.state = 'off';
      else { this.state = '404'; const h = this.getAttribute('health'); if (h && !(await this.ping(h))) this.state = '503'; }
      this.render();
    }
    async ping(url) {
      try { const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined }); return !(r.status === 502 || r.status === 503); }
      catch { return false; }
    }
    // Destinations: nearest pages for a 404; archive and home for a retired page;
    // the requested page itself when waiting for a server or the network.
    destinations() {
      const t = this.t, home = this.getAttribute('home') || '/';
      if (this.state === '410') return [{ r: this.getAttribute('archive') || home, name: t.archive }, { r: home, name: t.home }];
      if (this.state === '503' || this.state === 'off') return [{ r: norm(this.path), name: norm(this.path) }, { r: home, name: t.home }];
      const near = nearest(this.path, this.routes).map((x) => ({ r: x.r, name: x.r }));
      if (!near.some((x) => norm(x.r) === norm(home)) && near.length < 3) near.push({ r: home, name: home });
      return near.length ? near : [{ r: home, name: home }];
    }

    render() {
      const [name, accent, ground, ink, h, d, , tag, hEn] = this.conf;
      const t = this.t, s = this.state;
      this.dest = this.destinations();
      const wrap = document.createElement('div');
      wrap.className = 'wrap';
      Object.entries({ '--accent': accent, '--ground': ground, '--ink': ink }).forEach(([k, v]) => wrap.style.setProperty(k, v));
      if (this.getAttribute('logo-bg')) wrap.style.setProperty('--logo-bg', this.getAttribute('logo-bg'));
      const head = { 404: this.en ? hEn : h, 410: t.h410, 503: t.h503(name), off: t.hoff }[s] || h;
      const lead = { 404: this.en ? '' : d, 410: t.d410, 503: t.d503, off: t.doff }[s];
      const best = store.get('cvln404.best.' + this.slug);
      wrap.innerHTML = `
        <header class="top"><div class="id"><span class="mark"></span><span><b>${esc(name)}</b><small>${esc(tag)}</small></span></div>
          <span class="status" role="status">${esc({ 404: t.s404, 410: t.s410, 503: t.s503, off: t.soff }[s] || t.s404)}</span></header>
        <div class="mid">
          <div class="copy">
            <h1>${esc(head)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
            <p class="goal">${esc(this.en ? 'Fix the line.' : GOAL[this.slug])}</p>
            <p class="how">${esc(t.how)} <span class="sr">${esc(t.keys)}</span></p>
            <div class="stats" aria-live="polite"><span><b data-k="moves">0</b> ${esc(t.moves)}</span><span><b data-k="secs">0</b> ${esc(t.secs)}</span>${best ? `<span>${esc(t.best)} : <b>${best.moves}</b> ${esc(t.moves)}</span>` : ''}</div>
            <div class="row"><button class="ghost" type="button" data-a="hint">${esc(t.hint)}</button><button class="ghost" type="button" data-a="shuffle">${esc(t.shuffle)}</button></div>
            <div class="direct"><span>${esc(t.direct)}</span> ${this.dest.map((x) => `<a href="${esc(x.r)}" data-go="${esc(x.r)}">${esc(x.name)}</a>`).join(' ')}</div>
          </div>
          <div class="board" role="group" aria-label="${esc(t.board)}"></div>
        </div>
        <footer class="bot">
          <div class="row"><button class="ghost" type="button" data-a="back">${esc(t.back)}</button><button class="ghost" type="button" data-a="report">${esc(t.report)}</button></div>
          <button class="ref" type="button" data-a="ref" title="${esc(t.ref)}">${esc(ref(this.slug, s, this.path))}</button>
        </footer>`;
      const mark = wrap.querySelector('.mark');
      const src = this.logoSrc || this.getAttribute('logo');
      if (src && /^(data:image\/|https?:\/\/|\/)/.test(src)) { const im = new Image(); im.alt = ''; im.src = src; mark.append(im); }
      else mark.textContent = name.replace(/^CVLN /, '').slice(0, 2);
      wrap.addEventListener('click', (e) => this.act(e));
      wrap.addEventListener('keydown', (e) => this.key(e));
      this.root.replaceChildren(Object.assign(document.createElement('style'), { textContent: CSS }), wrap);
      this.wrap = wrap;
      this.newGame();
      if (s === '503') this.wake();
    }

    newGame() {
      clearInterval(this.clock); this.moves = 0; this.secs = 0; this.started = false; this.done = false;
      const exits = this.dest.length;
      this.cols = this.offsetWidth < 520 ? 4 : 5;
      this.rows = Math.max(4, exits + 1);
      this.startRow = Math.floor((this.rows - 1) / 2);
      this.exitRows = exits === 1 ? [this.rows - 1 - this.startRow] : this.dest.map((_, k) => Math.round(k * (this.rows - 1) / (exits - 1)));
      this.mask = puzzle(this.rows, this.cols, this.startRow, this.exitRows);
      do { this.turn = this.mask.map((row) => row.map(() => Math.floor(Math.random() * 4))); } while (this.reach().exit >= 0);
      this.drawBoard(); this.updateStats();
    }
    // Connection test: walk from "you are here" through tiles whose turned masks meet.
    reach() {
      const R = this.rows, C = this.cols, m = (r, c) => rot(this.mask[r][c], this.turn[r][c]);
      const on = Array.from({ length: R }, () => Array(C).fill(false)), prev = {};
      if (!(m(this.startRow, 0) & W)) return { on, exit: -1, path: [] };
      const q = [[this.startRow, 0]]; on[this.startRow][0] = true; let exit = -1, end = null;
      while (q.length) {
        const [r, c] = q.shift();
        if (c === C - 1 && (m(r, c) & E) && this.exitRows.includes(r) && exit < 0) { exit = this.exitRows.indexOf(r); end = [r, c]; }
        for (const [bit, dr, dc, back] of DIRS) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || rr >= R || cc < 0 || cc >= C || on[rr][cc]) continue;
          if ((m(r, c) & bit) && (m(rr, cc) & back)) { on[rr][cc] = true; prev[rr + ',' + cc] = [r, c]; q.push([rr, cc]); }
        }
      }
      const path = [];
      for (let p = end; p; p = prev[p[0] + ',' + p[1]]) path.unshift(p);
      return { on, exit, path };
    }
    tileSVG(mask) {
      const seg = { [N]: 'M50 50V0', [E]: 'M50 50H100', [S]: 'M50 50V100', [W]: 'M50 50H0' };
      const d = [N, E, S, W].filter((b) => mask & b).map((b) => seg[b]).join(' ');
      const ends = [N, E, S, W].filter((b) => mask & b).length;
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/>${ends === 1 ? '<circle cx="50" cy="50" r="13"/>' : ends > 2 ? '<circle cx="50" cy="50" r="10"/>' : ''}</svg>`;
    }
    drawBoard() {
      const t = this.t, board = this.wrap.querySelector('.board');
      const rowsTpl = `repeat(${this.rows},minmax(0,1fr))`;
      board.innerHTML = `
        <div class="side" style="grid-template-rows:${rowsTpl};padding:6px 0">${Array.from({ length: this.rows }, (_, r) => r === this.startRow ? `<div class="lbl start"><span><i>${esc(this.state === 'off' || this.state === '503' ? '···' : this.state)}</i>${esc(t.here)}</span></div>` : '<div></div>').join('')}</div>
        <div class="grid" style="grid-template-columns:repeat(${this.cols},minmax(0,1fr))">${this.mask.map((row, r) => row.map((_, c) => `<button class="tile" type="button" data-r="${r}" data-c="${c}"></button>`).join('')).join('')}</div>
        <div class="side" style="grid-template-rows:${rowsTpl};padding:6px 0">${Array.from({ length: this.rows }, (_, r) => { const k = this.exitRows.indexOf(r); return k >= 0 ? `<div class="lbl exit" data-x="${k}">${esc(this.dest[k].name)}</div>` : '<div></div>'; }).join('')}</div>`;
      board.querySelectorAll('.tile').forEach((b) => { const r = +b.dataset.r, c = +b.dataset.c; b.innerHTML = this.tileSVG(this.mask[r][c]); b.firstChild.style.transform = `rotate(${this.turn[r][c] * 90}deg)`; b.dataset.deg = this.turn[r][c] * 90; });
      this.paint();
    }
    paint() {
      const { on, exit } = this.reach(), t = this.t;
      this.wrap.querySelectorAll('.tile').forEach((b) => { const r = +b.dataset.r, c = +b.dataset.c; b.classList.toggle('on', on[r][c]); b.setAttribute('aria-label', t.tile(r + 1, c + 1, on[r][c])); });
      this.wrap.querySelectorAll('.lbl.exit').forEach((l) => l.classList.toggle('on', +l.dataset.x === exit));
      if (exit >= 0 && !this.done) this.win(exit);
    }
    spin(b, steps = 1) {
      if (this.done) return;
      const r = +b.dataset.r, c = +b.dataset.c;
      this.turn[r][c] = (this.turn[r][c] + steps) & 3;
      const deg = +b.dataset.deg + steps * 90; b.dataset.deg = deg; b.firstChild.style.transform = `rotate(${deg}deg)`;
      b.classList.remove('hint');
      if (!this.started) { this.started = true; this.clock = setInterval(() => { this.secs++; this.updateStats(); }, 1000); }
      this.moves += 1; this.updateStats(); this.paint();
    }
    updateStats() {
      const m = this.wrap.querySelector('[data-k="moves"]'), s = this.wrap.querySelector('[data-k="secs"]');
      if (m) m.textContent = this.moves; if (s) s.textContent = this.secs;
    }
    // Hint: turn one tile of the solved route that is still wrong (costs one move, shown).
    hint() {
      if (this.done) return;
      const R = this.rows, C = this.cols, prev = {}, q = [[this.startRow, 0]], seen = { [this.startRow + ',0']: 1 };
      let end = null;
      while (q.length && !end) {
        const [r, c] = q.shift();
        if (c === C - 1 && (this.mask[r][c] & E) && this.exitRows.includes(r)) { end = [r, c]; break; }
        for (const [bit, dr, dc] of DIRS) { const rr = r + dr, cc = c + dc, k = rr + ',' + cc; if ((this.mask[r][c] & bit) && rr >= 0 && rr < R && cc >= 0 && cc < C && !seen[k]) { seen[k] = 1; prev[k] = [r, c]; q.push([rr, cc]); } }
      }
      for (let p = end; p; p = prev[p[0] + ',' + p[1]]) {
        const [r, c] = p;
        if (rot(this.mask[r][c], this.turn[r][c]) !== this.mask[r][c]) {
          let k = 1; while (rot(this.mask[r][c], (this.turn[r][c] + k) & 3) !== this.mask[r][c]) k++;
          const b = this.wrap.querySelector(`.tile[data-r="${r}"][data-c="${c}"]`); b.classList.add('hint'); b.focus();
          setTimeout(() => this.spin(b, k), 350); return;
        }
      }
    }
    win(exit) {
      this.done = true; clearInterval(this.clock);
      const t = this.t, route = this.dest[exit].r, grid = this.wrap.querySelector('.grid');
      this.wrap.classList.add('won');
      const best = store.get('cvln404.best.' + this.slug);
      if (!best || this.moves < best.moves) store.set('cvln404.best.' + this.slug, { moves: this.moves, secs: this.secs });
      this.dispatchEvent(new CustomEvent('cvln-404-solved', { bubbles: true, composed: true, detail: { moves: this.moves, seconds: this.secs, route } }));
      this.note(t.solved(this.moves, this.secs));
      // The signal runs along the restored line, then the page opens.
      const { path } = this.reach(), gr = grid.getBoundingClientRect();
      const pts = path.map(([r, c]) => { const b = grid.querySelector(`.tile[data-r="${r}"][data-c="${c}"]`).getBoundingClientRect(); return [b.left - gr.left + b.width / 2, b.top - gr.top + b.height / 2]; });
      if (pts.length) { pts.unshift([0, pts[0][1]]); pts.push([gr.width, pts[pts.length - 1][1]]); }
      const finish = () => {
        if (this.state === '503' && !this.isReady) return this.note(t.wait(this.wakeT || 0));
        setTimeout(() => this.navigate(route), 500);
      };
      if (!pts.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
      const dot = document.createElement('div'); dot.className = 'train'; grid.append(dot);
      let i = 0; const stepMs = 110;
      const tick = () => { const [x, y] = pts[i]; dot.style.left = x + 'px'; dot.style.top = y + 'px'; dot.style.transition = `left ${stepMs}ms linear, top ${stepMs}ms linear`; i++; if (i < pts.length) setTimeout(tick, stepMs); else setTimeout(finish, stepMs); };
      dot.style.left = pts[0][0] + 'px'; dot.style.top = pts[0][1] + 'px'; requestAnimationFrame(tick);
    }

    // Waiting for a sleeping server: probe every 5 s; the game keeps the visitor busy.
    wake() {
      this.wakeT = 0; clearInterval(this.timer);
      const h = this.getAttribute('health'), st = this.wrap.querySelector('.status');
      this.timer = setInterval(async () => {
        this.wakeT++; if (st && !this.isReady) st.textContent = this.t.wait(this.wakeT);
        if (h && this.wakeT % 5 === 0 && await this.ping(h)) this.ready();
        if (this.wakeT >= 120) clearInterval(this.timer);
      }, 1000);
    }
    ready() {
      if (this.isReady) return; this.isReady = true; clearInterval(this.timer);
      const t = this.t, mid = this.wrap && this.wrap.querySelector('.mid'); if (!mid) return;
      const st = this.wrap.querySelector('.status'); if (st) st.textContent = t.ready;
      const b = document.createElement('div'); b.className = 'banner'; b.setAttribute('role', 'status');
      b.innerHTML = `<b>${esc(t.ready)}</b><button class="cta" type="button" data-a="reload">${esc(t.resume)}</button>`;
      mid.append(b);
      if (this.done) setTimeout(() => this.navigate('reload'), 600);
    }

    navigate(route) {
      const ev = new CustomEvent('cvln-404-navigate', { detail: { route }, cancelable: true, bubbles: true, composed: true });
      if (!this.dispatchEvent(ev)) return;
      if (route === 'back') history.back(); else if (route === 'reload') location.reload(); else location.assign(route);
    }
    key(e) {
      const b = e.target.closest && e.target.closest('.tile'); if (!b) return;
      const r = +b.dataset.r, c = +b.dataset.c, mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (mv) { e.preventDefault(); const n = this.wrap.querySelector(`.tile[data-r="${r + mv[0]}"][data-c="${c + mv[1]}"]`); if (n) n.focus(); }
    }
    async act(e) {
      const go = e.target.closest('[data-go]');
      if (go) { e.preventDefault(); return this.navigate(go.dataset.go); }
      const tile = e.target.closest('.tile'); if (tile) return this.spin(tile);
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, t = this.t;
      if (a === 'hint') this.hint();
      if (a === 'shuffle') { this.wrap.classList.remove('won'); this.newGame(); }
      if (a === 'back') this.navigate(history.length > 1 ? 'back' : (this.getAttribute('home') || '/'));
      if (a === 'reload') this.navigate('reload');
      if (a === 'ref') { try { await navigator.clipboard.writeText(b.textContent); this.note(`${t.ref} ${t.copied}`); } catch { this.note(b.textContent); } }
      if (a === 'report') {
        this.dispatchEvent(new CustomEvent('cvln-404-report', { bubbles: true, composed: true, detail: { app: this.slug, status: this.state, path: norm(this.path), ref: ref(this.slug, this.state, this.path) } }));
        this.note(t.reported);
      }
    }
    note(text) {
      let n = this.wrap.querySelector('.note');
      if (!n) { n = document.createElement('div'); n.className = 'note'; n.setAttribute('role', 'status'); this.wrap.append(n); }
      n.textContent = text; clearTimeout(this.nt); this.nt = setTimeout(() => n.remove(), 3200);
    }
  }

  customElements.define('cvln-404', CVLN404);
})();

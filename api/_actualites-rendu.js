// api/_actualites-rendu.js — mise en page des « Actualités » du site (tâche 17b du projet portail-client-invest
// de l'application Profero). Fichier préfixé « _ » : NON déployé en fonction Vercel, seulement importé par
// api/actualites.js.
//
// Module PUR : aucune lecture réseau, aucune horloge, aucun effet de bord. Il reçoit la réponse de la source
// publique de l'application (articles déjà validés par Profero, colonnes publiables seulement) et rend du HTML
// complet côté serveur, lisible par les moteurs de recherche.
//
// Charte : le style est celui des pages guides du site (copie exacte du <style> de
// /fiscalite-investissement-locatif/, puis quelques ajouts propres aux actualités en fin de feuille).
//
// Règles éditoriales (skill quotidien-immobilier) :
//   - mention « Information générale, ne constitue pas un conseil personnalisé. » sur chaque article ;
//   - sources avec lien ; une donnée manquante reste visible (« lien indisponible »,
//     « date de publication non indiquée par la source ») ;
//   - aucune liste vide silencieuse : « Aucun article publié pour le moment » ; une lecture impossible
//     est une page « momentanément indisponibles » (503), jamais une liste vide.

const SITE = "https://www.groupe-profero.com";
const MENTION = "Information générale, ne constitue pas un conseil personnalisé.";
const FORME_SLUG = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,80}-[0-9a-f]{8}$/;
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** Échappement HTML de tout texte venu de la source. */
function esc(v) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
/** JSON pour <script type="application/ld+json"> : jamais de « </script> » possible. */
const jsonLd = (o) => JSON.stringify(o, null, 2).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

const DATE_ISO = /^(\d{4})-(\d{2})-(\d{2})/;
function dateIso(v) {
  const m = DATE_ISO.exec(String(v ?? ""));
  if (!m) return null;
  const [a, mo, j] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && j >= 1 && j <= 31 ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
/** "2026-12-15" → "15 décembre 2026" ; illisible → "". */
function dateLongue(v) {
  const d = dateIso(v);
  if (!d) return "";
  const [a, m, j] = d.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
}
/** Lien sûr (http/https) ou null : la source l'a déjà filtré, le site le revérifie. */
function lienSur(v) {
  const t = String(v ?? "").trim();
  if (!/^https?:\/\/[^\s<>"']+$/i.test(t)) return null;
  try { const u = new URL(t); return u.protocol === "https:" || u.protocol === "http:" ? u.href : null; } catch { return null; }
}
const couper = (t, n) => { const s = String(t ?? "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`; };

/**
 * Réponse de la source → liste d'articles affichables (revérifiée), ou null si la réponse est illisible.
 * @returns {{ ouvert: boolean, articles: object[] } | null}
 */
function lireReponse(r) {
  if (!r || typeof r !== "object" || Array.isArray(r) || typeof r.ouvert !== "boolean" || !Array.isArray(r.articles)) return null;
  if (!r.ouvert) return { ouvert: false, articles: [] };
  const articles = [];
  for (const a of r.articles) {
    if (!a || typeof a !== "object") continue;
    const titre = String(a.titre ?? "").trim();
    const slug = String(a.slug ?? "");
    if (!titre || !FORME_SLUG.test(slug)) continue;
    articles.push({
      slug,
      titre,
      rubrique: String(a.rubrique ?? "").trim() || "Actualité",
      edition: dateIso(a.edition),
      publie_le: dateIso(a.publie_le) ? String(a.publie_le) : null,
      chapo: String(a.chapo ?? "").trim(),
      corps: (Array.isArray(a.corps) ? a.corps : []).map((p) => String(p ?? "").trim()).filter(Boolean),
      impact: String(a.impact ?? "").trim(),
      sources: (Array.isArray(a.sources) ? a.sources : []).filter((s) => s && typeof s === "object").map((s) => ({
        nom: String(s.nom ?? "").trim() || "Source",
        lien: lienSur(s.lien),
        date: dateIso(s.date_publication),
      })),
    });
  }
  return { ouvert: true, articles };
}

const urlListe = () => `${SITE}/actualites/`;
const urlArticle = (a) => `${SITE}/actualites/${a.slug}`;
const datePublication = (a) => dateIso(a.publie_le) || a.edition;

// ─── Feuille de style : copie exacte des pages guides + ajouts « actualités » ───────────────────────────
const CSS_SITE = `
    :root {
      --navy-950: #030712;
      --navy-900: #071426;
      --navy-850: #0c1f3a;
      --navy-800: #11294d;
      --blue-700: #133477;
      --blue-600: #1f48a0;
      --blue-100: #e9eef9;
      --gold-600: #b8872c;
      --gold-500: #d6a84c;
      --gold-200: #f3deb2;
      --cream: #f7f1e5;
      --paper: #f3eadb;
      --white: #ffffff;
      --ink: #111827;
      --muted: #667085;
      --line: rgba(15, 23, 42, .12);
      --shadow: 0 24px 70px rgba(7, 17, 31, .16);
      --radius: 22px;
      --max: 1180px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: "Inter", sans-serif;
      color: var(--ink);
      background: var(--cream);
      overflow-x: hidden;
    }
    body.menu-open { overflow: hidden; }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; display: block; }
    button { font: inherit; }

    .container { width: min(var(--max), calc(100% - 40px)); margin: 0 auto; }

    h1, h2, h3, h4.serif {
      font-family: "Cormorant Garamond", serif;
      font-weight: 600;
      letter-spacing: -.025em;
    }
    h1 {
      font-size: clamp(2.5rem, 5.4vw, 4.6rem);
      line-height: 1.02;
      color: var(--white);
    }
    h2 {
      font-size: clamp(2rem, 3.6vw, 3.35rem);
      line-height: 1.04;
      color: var(--navy-950);
    }
    h3 { font-size: 1.5rem; line-height: 1.14; color: var(--navy-950); }
    p { line-height: 1.78; color: var(--muted); font-size: 1rem; }
    .lead { font-size: 1.08rem; line-height: 1.85; max-width: 680px; }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--gold-600);
      font-size: .72rem;
      font-weight: 800;
      letter-spacing: .18em;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .eyebrow::before { content: ""; width: 34px; height: 1px; background: currentColor; opacity: .7; }

    .section { padding: 96px 0; position: relative; }
    .section.alt { background: var(--paper); }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 40px;
      margin-bottom: 46px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      border: 1px solid transparent;
      min-height: 50px;
      padding: 14px 22px;
      border-radius: 999px;
      font-size: .82rem;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform .22s ease, background .22s ease, color .22s ease, border-color .22s ease, box-shadow .22s ease;
      white-space: nowrap;
    }
    .btn:hover { transform: translateY(-2px); }
    .btn-primary {
      color: var(--navy-950);
      background: linear-gradient(135deg, #fff0c8, #d6a84c 58%, #b8872c);
      box-shadow: 0 16px 42px rgba(214,168,76,.34);
    }
    .btn-primary:hover { box-shadow: 0 20px 50px rgba(201, 146, 45, .35); }
    .btn-outline-light {
      color: var(--white);
      border-color: rgba(255, 255, 255, .26);
      background: rgba(255, 255, 255, .04);
      backdrop-filter: blur(12px);
    }
    .btn-outline-light:hover { border-color: var(--gold-500); color: var(--gold-200); }
    .btn-outline-dark {
      color: var(--navy-950);
      border-color: rgba(7, 17, 31, .2);
      background: rgba(255, 255, 255, .4);
    }
    .btn-outline-dark:hover { border-color: var(--navy-950); background: var(--white); }

    /* NAV */
    .nav { position: fixed; top: 18px; left: 0; right: 0; z-index: 100; pointer-events: none; }
    .nav-inner {
      width: min(var(--max), calc(100% - 32px));
      height: 74px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      padding: 0 18px 0 22px;
      border: 1px solid rgba(255, 255, 255, .16);
      border-radius: 999px;
      background: rgba(7, 17, 31, .72);
      backdrop-filter: blur(20px);
      box-shadow: 0 18px 50px rgba(0,0,0,.2);
      pointer-events: auto;
    }
    .brand { display: flex; align-items: center; gap: 12px; color: var(--white); min-width: 235px; }
    .logo-img {
      width: 42px;
      height: 42px;
      object-fit: contain;
      display: block;
      background: transparent;
      filter: drop-shadow(0 6px 10px rgba(0,0,0,.22));
      flex-shrink: 0;
    }
    .brand-text {
      color: var(--white);
      text-shadow: 0 1px 20px rgba(214,168,76,.06);
      letter-spacing: .10em;
      display: flex;
      flex-direction: column;
      gap: 2px;
      line-height: 1;
      font-weight: 800;
      text-transform: uppercase;
    }
    .brand-text strong { display: block; color: rgba(255,255,255,.96); font-size: .95rem; font-weight: 800; letter-spacing: .10em; }
    .brand-text em { display: block; font-style: normal; color: var(--gold-500); font-size: .74rem; font-weight: 800; letter-spacing: .26em; margin-top: 2px; }
    .brand-text span { display: block; color: rgba(255,255,255,.58); font-weight: 600; font-size: .60rem; letter-spacing: .18em; margin-top: 5px; }
    .footer .brand-text strong { color: rgba(255,255,255,.96); }
    .footer .brand-text em { color: var(--gold-500); }

    .nav-links { display: flex; align-items: center; gap: 22px; list-style: none; }
    .nav-links a {
      color: rgba(255,255,255,.76);
      font-size: .75rem;
      font-weight: 800;
      letter-spacing: .11em;
      text-transform: uppercase;
      transition: color .2s ease;
    }
    .nav-links a:hover { color: var(--gold-200); }
    .nav-action { display: flex; align-items: center; gap: 10px; }
    .mobile-toggle {
      display: none;
      width: 46px;
      height: 46px;
      border: 1px solid rgba(255,255,255,.22);
      border-radius: 50%;
      background: transparent;
      color: var(--white);
      cursor: pointer;
    }
    .mobile-toggle span { display: block; width: 18px; height: 2px; margin: 4px auto; background: currentColor; }

    /* HERO */
    .hero {
      position: relative;
      padding: 168px 0 96px;
      background:
        radial-gradient(circle at 80% 14%, rgba(214,168,76,.30), transparent 26%),
        radial-gradient(circle at 12% 40%, rgba(19,52,119,.50), transparent 34%),
        linear-gradient(135deg, #02040A 0%, #071426 46%, #02040A 100%);
      overflow: hidden;
    }
    .hero-globe {
      position: absolute;
      right: -8%;
      top: 12%;
      width: min(46vw, 560px);
      aspect-ratio: 1;
      border-radius: 50%;
      background-image: url("/assets/images/globe-terre-nuit.webp");
      background-size: cover;
      background-position: center;
      opacity: .30;
      filter: saturate(.9) contrast(1.05);
      pointer-events: none;
    }
    .hero-grid { position: relative; z-index: 2; display: grid; grid-template-columns: 1.32fr .68fr; gap: 54px; align-items: center; }
    .hero-kicker {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
      padding: 9px 16px;
      border-radius: 999px;
      border: 1px solid rgba(243,222,178,.24);
      background: rgba(255,255,255,.05);
      color: var(--gold-200);
      font-size: .7rem;
      font-weight: 800;
      letter-spacing: .16em;
      text-transform: uppercase;
    }
    .hero h1 strong { color: var(--gold-200); font-weight: 600; }
    .hero-sub { color: rgba(255,255,255,.76); font-size: 1.1rem; line-height: 1.8; max-width: 640px; margin-top: 22px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 32px; }
    .hero-proof { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 30px; }
    .proof-pill {
      padding: 9px 15px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,.14);
      background: rgba(255,255,255,.05);
      color: rgba(255,255,255,.72);
      font-size: .8rem;
    }
    .proof-pill b { color: var(--gold-200); font-weight: 700; }
    .hero-card {
      border-radius: 26px;
      padding: 30px;
      background:
        linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.025)),
        linear-gradient(135deg, #071426, #02040A);
      border: 1px solid rgba(243,222,178,.16);
      box-shadow: var(--shadow);
    }
    .hero-card .tag {
      display: inline-block;
      margin-bottom: 14px;
      padding: 6px 13px;
      border-radius: 999px;
      border: 1px solid rgba(243,222,178,.28);
      color: var(--gold-200);
      font-size: .68rem;
      font-weight: 800;
      letter-spacing: .14em;
      text-transform: uppercase;
    }
    .hero-card-title {
      font-family: "Cormorant Garamond", serif;
      font-weight: 600;
      letter-spacing: -.025em;
      color: var(--white);
      font-size: 1.75rem;
      line-height: 1.15;
      margin-bottom: 16px;
    }
    .hero-card ul { list-style: none; display: grid; gap: 12px; }
    .hero-card li {
      display: flex;
      gap: 11px;
      color: rgba(255,255,255,.72);
      font-size: .93rem;
      line-height: 1.6;
    }
    .hero-card li::before { content: "→"; color: var(--gold-500); flex-shrink: 0; }

    .updated {
      margin-top: 26px;
      color: rgba(255,255,255,.46);
      font-size: .8rem;
      letter-spacing: .04em;
    }

    /* BREADCRUMB */
    .crumb { background: var(--navy-950); padding: 14px 0; border-top: 1px solid rgba(255,255,255,.07); }
    .crumb ol { list-style: none; display: flex; flex-wrap: wrap; gap: 9px; color: rgba(255,255,255,.42); font-size: .8rem; }
    .crumb a { color: rgba(255,255,255,.62); transition: color .2s ease; }
    .crumb a:hover { color: var(--gold-200); }
    .crumb li + li::before { content: "›"; margin-right: 9px; opacity: .5; }

    /* CARTES */
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; }
    .card {
      border-radius: 24px;
      padding: 30px;
      background: var(--white);
      border: 1px solid rgba(15,23,42,.09);
      box-shadow: 0 18px 48px rgba(15,23,42,.06);
    }
    .card h3 { margin-bottom: 12px; }
    .card ul { list-style: none; display: grid; gap: 11px; margin-top: 14px; }
    .card li { position: relative; padding-left: 22px; color: var(--muted); font-size: .95rem; line-height: 1.65; }
    .card li::before { content: ""; position: absolute; left: 0; top: .62em; width: 8px; height: 8px; border-radius: 50%; background: var(--gold-500); }
    .card-num {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      margin-bottom: 18px;
      border-radius: 14px;
      background: rgba(184,135,44,.12);
      color: var(--gold-600);
      font-family: "Cormorant Garamond", serif;
      font-size: 1.35rem;
      font-weight: 700;
    }
    .card.dark {
      background: linear-gradient(135deg, rgba(7,17,31,.98), rgba(12,31,58,.96));
      border-color: rgba(214,168,76,.20);
      color: var(--white);
    }
    .card.dark h3 { color: var(--white); }
    .card.dark p, .card.dark li { color: rgba(255,255,255,.74); }
    .card.dark .card-num { background: rgba(243,222,178,.12); color: var(--gold-200); }

    /* ERREURS */
    .mistake { display: grid; grid-template-columns: auto 1fr; gap: 20px; align-items: start; padding: 24px 26px; border-radius: 22px; background: var(--white); border: 1px solid rgba(15,23,42,.09); }
    .mistake-num {
      font-family: "Cormorant Garamond", serif;
      font-size: 2.1rem;
      font-weight: 700;
      line-height: 1;
      color: rgba(184,135,44,.5);
    }
    .mistake h3 { font-size: 1.24rem; margin-bottom: 8px; }
    .mistakes { display: grid; gap: 16px; }

    /* QUESTIONS */
    .qlist { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 18px; }
    .qitem {
      padding: 24px 26px;
      border-radius: 20px;
      background: rgba(255,255,255,.65);
      border: 1px solid rgba(15,23,42,.08);
    }
    .qitem strong { display: block; color: var(--navy-950); font-size: 1.02rem; margin-bottom: 8px; line-height: 1.4; }
    .qitem span { color: var(--muted); font-size: .93rem; line-height: 1.7; }

    /* MÉTHODE */
    .steps { display: grid; gap: 14px; counter-reset: step; }
    .step {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 22px;
      align-items: start;
      padding: 26px 28px;
      border-radius: 22px;
      background: var(--white);
      border: 1px solid rgba(15,23,42,.09);
    }
    .step-index {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: var(--navy-950);
      color: var(--gold-200);
      font-size: .85rem;
      font-weight: 800;
      flex-shrink: 0;
    }
    .step h3 { font-size: 1.22rem; margin-bottom: 7px; }

    /* CAUTION */
    .caution {
      margin-top: 34px;
      padding: 26px 30px;
      border-radius: 22px;
      background: rgba(184,135,44,.09);
      border: 1px solid rgba(184,135,44,.22);
      display: grid;
      gap: 8px;
    }
    .caution strong { color: var(--navy-950); font-size: .95rem; letter-spacing: .02em; }
    .caution span { color: var(--muted); font-size: .93rem; line-height: 1.75; }

    /* FAQ */
    .faq-shell { display: grid; gap: 24px; }
    .faq-intro-card {
      border-radius: 28px;
      padding: 34px;
      background: linear-gradient(135deg, rgba(7,17,31,.98), rgba(12,31,58,.96));
      color: var(--white);
      border: 1px solid rgba(214,168,76,.18);
      box-shadow: 0 22px 60px rgba(7,17,31,.14);
    }
    .faq-intro-card h2 { color: var(--white); margin-bottom: 14px; }
    .faq-intro-card p { color: rgba(255,255,255,.74); max-width: 980px; }
    .faq-category {
      border-radius: 26px;
      background: var(--white);
      border: 1px solid rgba(15,23,42,.10);
      box-shadow: 0 18px 48px rgba(15,23,42,.06);
      overflow: hidden;
      padding: 8px 0;
    }
    .faq-category details {
      margin: 0 18px 12px;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid rgba(15,23,42,.08);
      background: linear-gradient(180deg, rgba(255,255,255,1), rgba(250,248,243,.9));
    }
    .faq-category details:last-child { margin-bottom: 18px; }
    .faq-category summary {
      list-style: none;
      cursor: pointer;
      padding: 18px 56px 18px 20px;
      font-weight: 700;
      color: var(--navy-950);
      position: relative;
      line-height: 1.45;
    }
    .faq-category summary::-webkit-details-marker { display: none; }
    .faq-category summary::after {
      content: "+";
      position: absolute;
      right: 18px;
      top: 50%;
      transform: translateY(-50%);
      width: 30px;
      height: 30px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: rgba(214,168,76,.12);
      color: var(--gold-600);
      font-size: 1.1rem;
      font-weight: 900;
    }
    .faq-category details[open] summary::after { content: "–"; }
    .faq-answer { padding: 0 20px 18px; color: var(--muted); line-height: 1.75; font-size: .96rem; }

    /* CTA FINAL */
    .cta-final {
      padding: 96px 0;
      background:
        radial-gradient(circle at 82% 16%, rgba(214,168,76,.26), transparent 28%),
        radial-gradient(circle at 10% 70%, rgba(19,52,119,.45), transparent 34%),
        linear-gradient(135deg, #02040A 0%, #071426 48%, #02040A 100%);
    }
    .cta-inner { max-width: 780px; }
    .cta-final h2 { color: var(--white); margin-bottom: 18px; }
    .cta-final p { color: rgba(255,255,255,.74); font-size: 1.05rem; }
    .cta-actions { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 32px; }

    /* FOOTER */
    .footer { background: var(--navy-950); color: rgba(255,255,255,.66); padding: 64px 0 32px; }
    .footer-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 42px; margin-bottom: 42px; }
    .footer h4 { color: var(--white); font-size: .78rem; letter-spacing: .16em; text-transform: uppercase; margin-bottom: 18px; font-weight: 800; }
    .footer p { color: rgba(255,255,255,.58); max-width: 340px; font-size: .92rem; }
    .footer .brand { margin-bottom: 18px; }
    .footer ul { list-style: none; display: grid; gap: 11px; }
    .footer a { color: rgba(255,255,255,.58); font-size: .92rem; transition: color .2s ease; }
    .footer a:hover { color: var(--gold-200); }
    .footer-bottom {
      border-top: 1px solid rgba(255,255,255,.1);
      padding-top: 26px;
      display: flex;
      justify-content: space-between;
      gap: 24px;
      color: rgba(255,255,255,.42);
      font-size: .85rem;
    }
    .footer-bottom a { color: inherit; font-size: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: rgba(255,255,255,.25); }
    .footer-bottom a:hover { color: var(--gold-200); text-decoration-color: rgba(243,222,178,.5); }

    /* REVEAL */
    .reveal { opacity: 0; transform: translateY(22px); transition: opacity .75s ease, transform .75s ease; }
    .reveal.visible { opacity: 1; transform: translateY(0); }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .reveal { opacity: 1; transform: none; transition: none; }
    }

    @media (max-width: 1120px) {
      .nav-links { display: none; }
      .mobile-toggle { display: block; }
      .nav-action .btn { display: none; }
      .mobile-menu {
        position: fixed;
        top: 104px;
        left: 16px;
        right: 16px;
        z-index: 99;
        display: none;
        padding: 22px;
        border-radius: 28px;
        background: rgba(7,17,31,.94);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(255,255,255,.14);
        box-shadow: var(--shadow);
      }
      .mobile-menu.open { display: block; }
      .mobile-menu a {
        display: block;
        padding: 16px;
        border-bottom: 1px solid rgba(255,255,255,.08);
        color: rgba(255,255,255,.84);
        font-weight: 800;
        letter-spacing: .1em;
        text-transform: uppercase;
        font-size: .8rem;
      }
      .mobile-menu a:last-child { border-bottom: none; }
      .hero-grid { grid-template-columns: 1fr; }
      .section-head { flex-direction: column; align-items: flex-start; }
      .footer-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (min-width: 1121px) { .mobile-menu { display: none !important; } }

    @media (max-width: 860px) {
      .grid-2, .grid-3, .qlist { grid-template-columns: 1fr; }
    }

    @media (max-width: 720px) {
      .container { width: min(100% - 28px, var(--max)); }
      .nav { top: 10px; }
      .nav-inner { width: calc(100% - 20px); height: 66px; padding-left: 14px; }
      .brand { min-width: 0; }
      .logo-img { width: 36px; height: 36px; }
      .brand-text strong { font-size: .78rem; }
      .brand-text em { font-size: .62rem; letter-spacing: .20em; }
      .brand-text span { font-size: .54rem; }
      .hero { padding: 128px 0 70px; }
      .hero-globe { width: 78vw; right: -26vw; top: 58%; opacity: .16; }
      .hero-actions .btn, .cta-actions .btn { width: 100%; }
      .section, .cta-final { padding: 68px 0; }
      .card, .step, .mistake, .faq-intro-card { padding: 26px; }
      .mistake, .step { grid-template-columns: 1fr; gap: 12px; }
      .footer-grid { grid-template-columns: 1fr; }
      .footer-bottom { flex-direction: column; }
    }

    /* ADDITIONS PAGE FISCALITÉ */
    .ilink {
      color: var(--blue-700);
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-thickness: 1px;
      text-decoration-color: rgba(184,135,44,.55);
      transition: color .2s ease, text-decoration-color .2s ease;
    }
    .ilink:hover { color: var(--gold-600); text-decoration-color: var(--gold-500); }
    .card.dark .ilink, .faq-intro-card .ilink, .cta-final .ilink {
      color: var(--gold-200);
      text-decoration-color: rgba(243,222,178,.5);
    }
    .card.dark .ilink:hover, .faq-intro-card .ilink:hover, .cta-final .ilink:hover { color: var(--white); }

    .regime-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }
    .regime-tag {
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(19,52,119,.08);
      border: 1px solid rgba(19,52,119,.16);
      color: var(--blue-700);
      font-size: .66rem;
      font-weight: 800;
      letter-spacing: .13em;
      text-transform: uppercase;
    }
    .card.dark .regime-tag {
      background: rgba(243,222,178,.12);
      border-color: rgba(243,222,178,.26);
      color: var(--gold-200);
    }
    .regime-line {
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid rgba(15,23,42,.09);
      color: var(--muted);
      font-size: .89rem;
      line-height: 1.65;
    }
    .card.dark .regime-line { border-top-color: rgba(255,255,255,.14); color: rgba(255,255,255,.7); }
    .regime-line b { color: var(--navy-950); font-weight: 700; }
    .card.dark .regime-line b { color: var(--gold-200); }

    .note {
      margin-top: 20px;
      padding: 18px 22px;
      border-radius: 18px;
      background: rgba(19,52,119,.05);
      border: 1px solid rgba(19,52,119,.14);
      color: var(--muted);
      font-size: .9rem;
      line-height: 1.72;
    }
    .note b { color: var(--navy-950); }

    /* la colonne du hero ne doit pas etre etiree par un mot long */
    .hero-grid > * { min-width: 0; }
    .hero h1 { overflow-wrap: break-word; }

    .disclaimer-band { background: var(--navy-950); padding: 34px 0; }
    .disclaimer-inner {
      display: grid;
      gap: 10px;
      padding: 24px 28px;
      border-radius: 20px;
      background: rgba(255,255,255,.04);
      border: 1px solid rgba(243,222,178,.20);
    }
    .disclaimer-inner strong {
      color: var(--gold-200);
      font-size: .72rem;
      font-weight: 800;
      letter-spacing: .16em;
      text-transform: uppercase;
    }
    .disclaimer-inner span { color: rgba(255,255,255,.72); font-size: .93rem; line-height: 1.78; }

    @media (max-width: 720px) {
      .disclaimer-inner { padding: 20px 18px; }
      .note { padding: 16px 18px; }
      .hero h1 { font-size: clamp(1.95rem, 8.4vw, 3.1rem); }
      .hero-card-title { font-size: 1.5rem; }
      .hero-sub, .hero-kicker, .proof-pill { max-width: 100%; }
      .hero-kicker { white-space: normal; line-height: 1.5; }
    }
  
    /* Bloc auteur et sources officielles */
    .author-section { padding: 72px 0; }
    .author-card, .sources-card {
      max-width: 880px; margin: 0 auto; background: var(--white);
      border: 1px solid var(--line); border-radius: var(--radius); padding: 32px;
    }
    .author-card { display: grid; grid-template-columns: 88px 1fr; gap: 26px; align-items: start; }
    .author-photo { width: 88px; height: 88px; border-radius: 50%; object-fit: cover; object-position: center 18%; border: 2px solid var(--gold-500); }
    .author-body .eyebrow { margin-bottom: 10px; }
    .author-name { color: var(--navy-950); font-size: 1.05rem; margin-bottom: 8px; }
    .author-name strong { font-weight: 600; }
    .author-meta { font-size: .9rem; margin-top: 12px; }
    .sources-card { margin-top: 20px; }
    .sources-title { color: var(--navy-950); font-weight: 600; margin-bottom: 6px; }
    .sources-intro { font-size: .95rem; margin-bottom: 14px; }
    .sources-list { list-style: none; display: grid; gap: 10px; }
    .sources-list li { line-height: 1.55; color: var(--muted); font-size: .95rem; padding-left: 18px; position: relative; overflow-wrap: anywhere; }
    .sources-list li::before { content: ""; position: absolute; left: 0; top: .62em; width: 7px; height: 7px; border-radius: 50%; background: var(--gold-500); }
    .sources-list a { color: var(--navy-950); text-decoration: underline; text-decoration-color: var(--gold-500); text-underline-offset: 3px; }
    .sources-list a:hover { color: var(--gold-600); }
    .sources-list span { font-size: .85rem; }
    @media (max-width: 720px) {
      .author-section { padding: 52px 0; }
      .author-card, .sources-card { padding: 24px 20px; }
      .author-card { grid-template-columns: 1fr; gap: 16px; }
      .author-photo { width: 72px; height: 72px; }
    }
`;

const CSS_ACTUALITES = `
    /* ADDITIONS PAGES ACTUALITÉS (mêmes variables, mêmes composants que les guides) */
    .hero-actu { padding: 168px 0 84px; }
    .hero-actu .hero-sub { max-width: 760px; }
    .actu-list { display: grid; gap: 22px; }
    .actu-card { display: grid; gap: 12px; }
    .actu-card h3 { margin-bottom: 0; }
    .actu-card h3 a { transition: color .2s ease; }
    .actu-card h3 a:hover { color: var(--gold-600); }
    .actu-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; color: var(--muted); font-size: .85rem; }
    .actu-mention { color: var(--muted); font-size: .8rem; font-style: italic; line-height: 1.6; }
    .actu-body { max-width: 820px; margin: 0 auto; display: grid; gap: 22px; }
    .actu-body > p { color: var(--ink); opacity: .86; font-size: 1.04rem; line-height: 1.85; }
    .actu-impact h2 { font-size: clamp(1.6rem, 2.6vw, 2.2rem); color: var(--white); margin-bottom: 12px; }
    .actu-impact p { color: rgba(255,255,255,.78); }
    .actu-empty { text-align: left; }
    .actu-back { margin-top: 8px; }
    .sources-list .sans-lien { color: var(--navy-950); }
    @media (max-width: 720px) {
      .hero-actu { padding: 128px 0 60px; }
      .actu-body > p { font-size: 1rem; }
    }
`;

// ─── Morceaux communs (repris des pages guides, lien « Actualités » ajouté) ─────────────────────────────
const LOGO = `<img alt="Groupe Profero — Invest &amp; Rénovation" class="logo-img" src="/assets/images/profero-emblem.webp" srcset="/assets/images/profero-emblem-96w.webp 96w, /assets/images/profero-emblem.webp 140w" sizes="(max-width: 720px) 36px, 46px" width="140" height="156"`;

const NAV = `<nav aria-label="Navigation principale" class="nav">
<div class="nav-inner">
<a aria-label="Accueil Groupe Profero" class="brand" href="/">
${LOGO} fetchpriority="high"/>
<div class="brand-text"><strong>PROFERO</strong><em>GROUPE</em><span>Invest &amp; Rénovation</span></div>
</a>
<ul class="nav-links">
<li><a href="/#methode">Méthode</a></li>
<li><a href="/#offres">Offres</a></li>
<li><a href="/#simulateur">Simulateur</a></li>
<li><a href="/actualites/">Actualités</a></li>
<li><a href="/#faq">FAQ</a></li>
</ul>
<div class="nav-action">
<a class="btn btn-primary plausible-event-name=Clic+CTA plausible-event-cta=etudier-mon-projet plausible-event-zone=header" href="/#contact">Étudier mon projet</a>
<button aria-expanded="false" aria-label="Ouvrir le menu" class="mobile-toggle" type="button">
<span></span><span></span>
</button>
</div>
</div>
</nav>
<div class="mobile-menu" id="mobileMenu">
<a href="/#methode">Méthode</a>
<a href="/#offres">Offres</a>
<a href="/#simulateur">Simulateur</a>
<a href="/actualites/">Actualités</a>
<a href="/#faq">FAQ</a>
<a class="plausible-event-name=Clic+CTA plausible-event-cta=etudier-mon-projet plausible-event-zone=menu-mobile" href="/#contact">Étudier mon projet</a>
</div>`;

const CTA = `<section class="cta-final" id="analyse">
<div class="container">
<div class="cta-inner reveal">
<div class="eyebrow" style="color: var(--gold-500);">Passer à l’analyse</div>
<h2>Une actualité vous concerne ? Parlons de votre projet</h2>
<p>
        Une évolution de taux, une loi ou une décision de justice ne produit pas les mêmes effets selon votre situation, votre résidence fiscale et votre horizon d’investissement. Un premier échange permet de poser le cadre et d’identifier les points à faire valider par les professionnels compétents.
      </p>
<div class="cta-actions">
<a class="btn btn-primary plausible-event-name=Clic+CTA plausible-event-cta=demander-une-etude-personnalisee plausible-event-zone=cta-final" href="/#contact">Demander une étude personnalisée</a>
<a class="btn btn-outline-light plausible-event-name=Clic+CTA plausible-event-cta=decouvrir-la-methode-profero plausible-event-zone=cta-final" href="/#methode">Découvrir la méthode Profero</a>
</div>
</div>
</div>
</section>`;

const FOOTER = `<footer class="footer">
<div class="container footer-grid">
<div>
<a class="brand" href="/">
${LOGO} loading="lazy" decoding="async"/>
<div class="brand-text"><strong>PROFERO</strong><em>GROUPE</em><span>Invest &amp; Rénovation</span></div>
</a>
<p>Un groupe de conseil patrimonial immobilier, fiscal et d’investissement à rayonnement national, basé à Angers, dédié aux investisseurs souhaitant structurer et développer leur patrimoine en France.</p>
</div>
<div>
<h4>Navigation</h4>
<ul>
<li><a href="/">Accueil</a></li>
<li><a href="/#methode">Méthode</a></li>
<li><a href="/#offres">Offres</a></li>
<li><a href="/#simulateur">Simulateur</a></li>
<li><a href="/actualites/">Actualités</a></li>
<li><a href="/#faq">FAQ</a></li>
<li><a href="/investir-en-france-expatrie/">Guide expatrié</a></li>
</ul>
</div>
<div>
<h4>Contact</h4>
<ul>
<li><a class="plausible-event-name=Clic+Email plausible-event-zone=footer" href="mailto:contact@groupe-profero.com">contact@groupe-profero.com</a></li>
<li><a class="plausible-event-name=Clic+Telephone plausible-event-zone=footer" href="tel:+33255991417">02 55 99 14 17</a></li>
<li><a href="/#contact">Secteur France · Siège à Avrillé, près d’Angers</a></li>
</ul>
</div>
</div>
<div class="container footer-bottom">
<span>© 2026 Groupe Profero. Tous droits réservés.</span>
<span><a href="/mentions-legales.html">Mentions légales</a> · <a href="/politique-confidentialite.html">Politique de confidentialité</a></span>
</div>
</footer>`;

const SCRIPT = `<script>
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  const toggle = document.querySelector('.mobile-toggle');
  const menu = document.querySelector('#mobileMenu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('open');
      document.body.classList.toggle('menu-open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    menu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        menu.classList.remove('open');
        document.body.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
</script>`;

const ORGANISATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Profero Invest",
  alternateName: "Groupe Profero",
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: `${SITE}/assets/images/profero-emblem.webp` },
};

function tete({ titre, description, canonical, robots, type = "website", ld }) {
  const t = esc(titre);
  const d = esc(description);
  return `<!DOCTYPE html>
<html lang="fr"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>${t}</title>
<meta name="description" content="${d}"/>
${canonical ? `<link rel="canonical" href="${esc(canonical)}"/>\n` : ""}<meta content="${esc(robots)}" name="robots"/>
<link href="/assets/images/favicon-32.png" rel="icon" sizes="32x32" type="image/png"/>
<link href="/assets/images/apple-touch-icon.png" rel="apple-touch-icon" sizes="180x180"/>
<meta content="#030712" name="theme-color"/>
${canonical ? `<meta property="og:title" content="${t}"/>
<meta property="og:description" content="${d}"/>
<meta property="og:url" content="${esc(canonical)}"/>
<meta property="og:type" content="${type}"/>
<meta property="og:locale" content="fr_FR"/>
<meta property="og:site_name" content="Profero Invest"/>
<meta property="og:image" content="${SITE}/og-image.jpg"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${t}"/>
<meta name="twitter:description" content="${d}"/>
<meta name="twitter:image" content="${SITE}/og-image.jpg"/>
` : ""}<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&amp;family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet"/>
<style>
${CSS_SITE}
${CSS_ACTUALITES}
</style>
<link rel="stylesheet" href="/assets/css/motion.css"/>
<noscript><style>.reveal{opacity:1!important;transform:translateY(0)!important}</style></noscript>
${ld ? `<script type="application/ld+json">\n${jsonLd(ld)}\n</script>\n` : ""}<script async src="https://plausible.io/js/pa-Uj6T6aAjNsvEMKtgjJiyR.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()
</script>
</head>
<body>
`;
}

function fil(elements) {
  const li = elements.map(([nom, href]) => (href ? `<li><a href="${esc(href)}">${esc(nom)}</a></li>` : `<li aria-current="page">${esc(nom)}</li>`)).join("\n");
  return `<nav class="crumb" aria-label="Fil d’Ariane">
<div class="container">
<ol>
${li}
</ol>
</div>
</nav>`;
}

const BANDE_PRUDENCE = `<section class="disclaimer-band" aria-label="Mention de prudence">
<div class="container">
<div class="disclaimer-inner">
<strong>À lire avant tout</strong>
<span>${MENTION} Les articles résument des publications officielles (Banque de France, Journal officiel, Cour de cassation, BOFiP, service-public.fr, ANIL, INSEE), citées avec leur lien et leur date : la source fait foi. Chaque situation doit être étudiée avec les professionnels compétents avant toute décision.</span>
</div>
</div>
</section>`;

const fin = () => `${CTA}\n\n${FOOTER}\n\n${SCRIPT}\n</body></html>\n`;

function ligneDate(a) {
  const pub = dateLongue(datePublication(a));
  return pub ? `<time datetime="${esc(datePublication(a))}">${esc(pub)}</time>` : "date d’édition non indiquée";
}

/** Page « Actualités » : liste des articles (ou état vide honnête). */
function pageListe(reponse) {
  const articles = reponse.articles;
  const description = "Actualité immobilière pour les investisseurs : taux de crédit, conditions bancaires, lois, fiscalité, jurisprudence et marché, expliqués par Profero Invest à partir des sources officielles.";
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${urlListe()}#webpage`,
        url: urlListe(),
        name: "Actualités immobilières | Profero Invest",
        description,
        inLanguage: "fr-FR",
        isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "Profero Invest" },
        publisher: { "@id": `${SITE}/#organization` },
        breadcrumb: { "@id": `${urlListe()}#breadcrumb` },
        ...(articles.length ? { mainEntity: { "@type": "ItemList", itemListElement: articles.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: urlArticle(a), name: a.titre })) } } : {}),
      },
      ORGANISATION,
      {
        "@type": "BreadcrumbList",
        "@id": `${urlListe()}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Actualités", item: urlListe() },
        ],
      },
    ],
  };
  const cartes = articles.length
    ? articles.map((a) => `<article class="card actu-card reveal">
<div class="actu-meta"><span class="regime-tag">${esc(a.rubrique)}</span><span>${ligneDate(a)}</span></div>
<h3><a href="/actualites/${esc(a.slug)}">${esc(a.titre)}</a></h3>
${a.chapo ? `<p>${esc(a.chapo)}</p>` : ""}
<p><a class="ilink" href="/actualites/${esc(a.slug)}">Lire l’article</a></p>
<p class="actu-mention">${MENTION}</p>
</article>`).join("\n")
    : `<div class="card actu-empty reveal">
<h3>Aucun article publié pour le moment</h3>
<p>Les prochains articles paraîtront ici dès leur validation par Profero.</p>
</div>`;
  return `${tete({
    titre: "Actualités immobilières | Profero Invest",
    description,
    canonical: urlListe(),
    // Tant qu'aucun article n'est publié, la page n'a pas de contenu : on ne demande pas son indexation.
    robots: articles.length ? "index, follow, max-image-preview:large, max-snippet:-1" : "noindex, follow",
    ld,
  })}${NAV}

<header class="hero hero-actu">
<div aria-hidden="true" class="hero-globe"></div>
<div class="container">
<div class="hero-kicker">Quotidien immobilier · Sources officielles</div>
<h1>Actualités <strong>immobilières</strong></h1>
<p class="hero-sub">Taux, conditions bancaires, lois, fiscalité, jurisprudence et marché : chaque jour ouvré, Profero explique ce qui change pour un investisseur, à partir des publications officielles citées avec leur lien.</p>
</div>
</header>

${fil([["Accueil", "/"], ["Actualités", null]])}

${BANDE_PRUDENCE}

<section class="section">
<div class="container">
<div class="actu-list">
${cartes}
</div>
</div>
</section>

${fin()}`;
}

/** Page d'un article. */
function pageArticle(a) {
  const url = urlArticle(a);
  const description = couper(a.chapo || a.titre, 158);
  const pub = datePublication(a);
  const liensSources = a.sources.map((s) => s.lien).filter(Boolean);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: couper(a.titre, 110),
        description,
        ...(pub ? { datePublished: pub, dateModified: pub } : {}),
        inLanguage: "fr-FR",
        articleSection: a.rubrique,
        image: [`${SITE}/og-image.jpg`],
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        author: { "@id": `${SITE}/#organization` },
        publisher: { "@id": `${SITE}/#organization` },
        isAccessibleForFree: true,
        ...(liensSources.length ? { citation: liensSources } : {}),
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      ORGANISATION,
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Actualités", item: urlListe() },
          { "@type": "ListItem", position: 3, name: couper(a.titre, 110), item: url },
        ],
      },
    ],
  };
  const sources = a.sources.length
    ? a.sources.map((s) => {
      const date = s.date ? `publié le ${esc(dateLongue(s.date))}` : "date de publication non indiquée par la source";
      const nom = s.lien ? `<a href="${esc(s.lien)}" target="_blank" rel="noopener">${esc(s.nom)}</a>` : `<span class="sans-lien">${esc(s.nom)}</span> <span>(lien indisponible)</span>`;
      return `<li>${nom} <span>— ${date}</span></li>`;
    }).join("\n")
    : `<li><span>Source non indiquée pour cet article.</span></li>`;
  return `${tete({
    titre: `${couper(a.titre, 70)} | Profero Invest`,
    description,
    canonical: url,
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    type: "article",
    ld,
  })}${NAV}

<header class="hero hero-actu">
<div aria-hidden="true" class="hero-globe"></div>
<div class="container">
<div class="hero-kicker">Actualités · ${esc(a.rubrique)}</div>
<h1>${esc(a.titre)}</h1>
${a.chapo ? `<p class="hero-sub">${esc(a.chapo)}</p>` : ""}
<p class="updated">Publié le ${ligneDate(a)} · Profero Invest</p>
</div>
</header>

${fil([["Accueil", "/"], ["Actualités", "/actualites/"], [couper(a.titre, 60), null]])}

<section class="section">
<div class="container">
<article class="actu-body">
${a.corps.map((p) => `<p>${esc(p)}</p>`).join("\n")}
${a.impact ? `<div class="card dark actu-impact">
<h2>Ce que ça change pour un investisseur</h2>
<p>${esc(a.impact)}</p>
</div>` : ""}
<aside class="sources-card" aria-label="Sources">
<p class="sources-title">Sources</p>
<p class="sources-intro">Publications officielles résumées dans cet article. La source fait foi.</p>
<ul class="sources-list">
${sources}
</ul>
</aside>
<div class="caution">
<strong>${MENTION}</strong>
<span>Cet article résume une publication officielle à une date donnée. Il ne tient pas compte de votre situation personnelle et doit être vérifié avec les textes en vigueur et les professionnels compétents avant toute décision.</span>
</div>
<p class="actu-back"><a class="ilink" href="/actualites/">← Toutes les actualités</a></p>
</article>
</div>
</section>

${fin()}`;
}

/** Plan du site des actualités (seulement quand la rubrique est ouverte). */
function sitemap(reponse) {
  const lignes = [`  <url>\n    <loc>${urlListe()}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.7</priority>\n  </url>`];
  for (const a of reponse.articles) {
    const d = datePublication(a);
    lignes.push(`  <url>\n    <loc>${esc(urlArticle(a))}</loc>\n${d ? `    <lastmod>${esc(dateIso(d))}</lastmod>\n` : ""}    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lignes.join("\n")}\n</urlset>\n`;
}

/** Retire le lien « Actualités » (pages d'erreur : la rubrique peut être fermée, on n'y renvoie pas). */
const sansLienActualites = (html) => html.replace(/<li><a href="\/actualites\/">Actualités<\/a><\/li>\n|<a href="\/actualites\/">Actualités<\/a>\n/g, "");

/** Page « introuvable » (rubrique fermée, article inconnu) : jamais indexée. */
function pageIntrouvable() {
  return sansLienActualites(`${tete({ titre: "Page introuvable | Profero Invest", description: "Cette page n’existe pas.", canonical: null, robots: "noindex, nofollow" })}${NAV}

<header class="hero hero-actu">
<div aria-hidden="true" class="hero-globe"></div>
<div class="container">
<div class="hero-kicker">Erreur 404</div>
<h1>Cette page <strong>n’existe pas</strong></h1>
<p class="hero-sub">L’adresse demandée ne correspond à aucune page du site.</p>
<div class="hero-actions"><a class="btn btn-primary" href="/">Revenir à l’accueil</a></div>
</div>
</header>

${FOOTER}

${SCRIPT}
</body></html>
`);
}

/** Page « momentanément indisponibles » (source illisible) : une impossibilité reste visible. */
function pageIndisponible() {
  return sansLienActualites(`${tete({ titre: "Actualités momentanément indisponibles | Profero Invest", description: "Les actualités sont momentanément indisponibles.", canonical: null, robots: "noindex, nofollow" })}${NAV}

<header class="hero hero-actu">
<div aria-hidden="true" class="hero-globe"></div>
<div class="container">
<div class="hero-kicker">Actualités</div>
<h1>Les actualités sont <strong>momentanément indisponibles</strong></h1>
<p class="hero-sub">Nous ne parvenons pas à les charger pour le moment. Réessayez dans quelques minutes.</p>
<div class="hero-actions"><a class="btn btn-primary" href="/">Revenir à l’accueil</a></div>
</div>
</header>

${FOOTER}

${SCRIPT}
</body></html>
`);
}

module.exports = {
  lireReponse, pageListe, pageArticle, sitemap, pageIntrouvable, pageIndisponible,
  esc, dateLongue, lienSur, FORME_SLUG, MENTION,
};

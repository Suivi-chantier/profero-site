// api/actualites.js — fonction Vercel des « Actualités » du site (tâche 17b du projet portail-client-invest
// de l'application Profero).
//
// Adresses (réécritures dans vercel.json) :
//   /actualites/                 → liste des articles
//   /actualites/<adresse>        → un article (adresse = date-titre-8 caractères d'identifiant)
//   /actualites/sitemap.xml      → plan du site des actualités
//
// D'où viennent les articles : de la source publique de l'application Profero, lue de SERVEUR à SERVEUR
// (GET https://planning-chantiers.vercel.app/api/opportunite-publique?actualites=1). Cette source ne sert que
// les articles VALIDÉS par Profero, colonnes publiables seulement, et SEULEMENT si l'interrupteur de
// l'application (« site_actualites_public ») est ouvert. Aucune clé, aucun secret ici : rien à protéger dans
// ce dépôt, et le navigateur du visiteur ne parle jamais à l'application.
//
// Comportement :
//   - rubrique FERMÉE (cas par défaut) : 404 « Cette page n'existe pas », noindex, pour les trois adresses.
//     La page n'existe pas pour le visiteur ; elle n'est ni dans le menu ni dans sitemap.xml du site ;
//   - ouverte : HTML complet rendu ici (lisible par les moteurs de recherche), une adresse par article ;
//   - source illisible (panne, délai dépassé, réponse inattendue) : 503 « momentanément indisponibles »,
//     noindex, sans cache — jamais une liste vide.
//
// Variable d'environnement facultative : ACTUALITES_SOURCE_URL (adresse de la source, pour un essai).

const rendu = require("./_actualites-rendu.js");

const SOURCE_PAR_DEFAUT = "https://planning-chantiers.vercel.app/api/opportunite-publique?actualites=1";
const DELAI_MS = 4000;
// Cache du site : 5 min (+ 1 min en relecture). Avec celui de la source (≈ 2 min), une fermeture de
// l'interrupteur se propage en moins de 10 minutes.
const CACHE_OK = "public, max-age=0, s-maxage=300, stale-while-revalidate=60";
const CACHE_INTROUVABLE = "public, max-age=0, s-maxage=60";

async function lireSourceParDefaut() {
  const url = process.env.ACTUALITES_SOURCE_URL || SOURCE_PAR_DEFAUT;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), DELAI_MS);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function envoyer(res, req, statut, type, corps, cache, robots) {
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", cache);
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (robots) res.setHeader("X-Robots-Tag", robots);
  res.statusCode = statut;
  res.end(req.method === "HEAD" ? undefined : corps);
}

function creerHandler({ lireSource = lireSourceParDefaut } = {}) {
  return async function handler(req, res) {
    const html = "text/html; charset=utf-8";
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      return envoyer(res, req, 405, "text/plain; charset=utf-8", "Méthode non autorisée", "no-store", "noindex");
    }
    const q = req.query || {};
    const article = typeof q.article === "string" ? q.article.replace(/\/+$/, "") : "";
    const plan = q.sitemap === "1";

    // Adresse d'article de forme impossible : inutile d'interroger la source.
    if (article && !rendu.FORME_SLUG.test(article)) return envoyer(res, req, 404, html, rendu.pageIntrouvable(), CACHE_INTROUVABLE, "noindex");

    const reponse = rendu.lireReponse(await lireSource());
    if (!reponse) {
      res.setHeader("Retry-After", "300");
      return envoyer(res, req, 503, html, rendu.pageIndisponible(), "no-store", "noindex");
    }
    if (!reponse.ouvert) return envoyer(res, req, 404, html, rendu.pageIntrouvable(), CACHE_INTROUVABLE, "noindex");

    if (plan) return envoyer(res, req, 200, "application/xml; charset=utf-8", rendu.sitemap(reponse), CACHE_OK, null);
    if (article) {
      const a = reponse.articles.find((x) => x.slug === article);
      if (!a) return envoyer(res, req, 404, html, rendu.pageIntrouvable(), CACHE_INTROUVABLE, "noindex");
      return envoyer(res, req, 200, html, rendu.pageArticle(a), CACHE_OK, null);
    }
    return envoyer(res, req, 200, html, rendu.pageListe(reponse), CACHE_OK, null);
  };
}

module.exports = creerHandler();
module.exports.creerHandler = creerHandler;

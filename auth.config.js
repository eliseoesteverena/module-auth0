/**
 * auth.config.js — Configuración de Auth0
 *
 * ⚠️  Este archivo contiene datos de tu tenant.
 *     NO lo incluyas en repositorios públicos si usas valores sensibles.
 *     Para producción, considera inyectar estos valores desde variables de entorno
 *     o un endpoint de configuración propio.
 *
 * Los valores de "domain" y "clientId" son seguros de exponer en el frontend
 * (son públicos por diseño en Auth0), pero el audience puede revelar
 * la existencia de tu API, así que evalúa según tu contexto.
 */

const AUTH_CONFIG = {
  // ── Obligatorios ────────────────────────────────────────────────────────
  domain: 'dev-0z2lkf1fu6a4t6wl.us.auth0.com',     // ej: "dev-abc123.us.auth0.com"
  clientId: '1p8viINEFGY9y145ZdCh8ZRLGHoozBqq',           // ej: "xKj9...abc"

  // ── Opcionales ──────────────────────────────────────────────────────────

  // redirectUri: a dónde Auth0 redirige tras el login.
  // Si lo omites, auth.js usa window.location.origin + '/destino.html'
  // redirectUri: 'https://tuapp.com/destino.html',

  // logoutUri: a dónde redirigir tras logout.
  // Si lo omites, auth.js usa window.location.origin + '/index.html'
  // logoutUri: 'https://tuapp.com/',

  // audience: el identificador de tu API en Auth0 (solo si usas APIs propias).
  // Si lo omites, el access token servirá para llamar a /userinfo de Auth0.
  // audience: 'https://api.tuapp.com',

  // cacheLocation: 'memory' (default, más seguro) | 'localstorage' (persiste entre tabs)
  // cacheLocation: 'memory',

  // useRefreshTokens: true para renovación silenciosa de tokens (recomendado).
  // Requiere activar "Refresh Token Rotation" en Auth0 → Application → Settings.
   useRefreshTokens: true,
};

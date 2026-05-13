/**
 * auth.js — Módulo de autenticación Auth0 agnóstico
 *
 * Dependencia (vía CDN, ya incluida en el HTML):
 *   https://cdn.auth0.com/js/auth0-spa-js/2.1/auth0-spa-js.production.js
 *
 * Uso:
 *   import { Auth } from './auth.js';  — o simplemente inclúyelo antes de tu script.
 *   await Auth.init(config);
 */

const Auth = (() => {
  let client = null;

  // ─── Configuración por defecto ────────────────────────────────────────────
  const defaults = {
    // redirectUri: dónde Auth0 devuelve al usuario tras autenticarse.
    // Debe estar registrada en Auth0 → Application → Allowed Callback URLs.
    redirectUri: `${window.location.origin}/destino.html`,

    // logoutUri: a dónde redirigir tras cerrar sesión.
    // Debe estar en Auth0 → Application → Allowed Logout URLs.
    logoutUri: `${window.location.origin}/index.html`,

    // cacheLocation: 'memory' (más seguro) | 'localstorage' (persiste entre tabs)
    cacheLocation: 'memory',

    // useRefreshTokens: true permite renovar tokens sin re-login.
    // Requiere "Refresh Token Rotation" activo en Auth0.
    useRefreshTokens: true,
  };

  // ─── init ─────────────────────────────────────────────────────────────────
  /**
   * Inicializa el cliente Auth0.
   * Llama a esto lo antes posible (antes de cualquier UI que dependa del estado de sesión).
   *
   * @param {Object} config
   * @param {string} config.domain      — ej: "tu-tenant.us.auth0.com"
   * @param {string} config.clientId    — Client ID de tu Application en Auth0
   * @param {string} [config.redirectUri]
   * @param {string} [config.logoutUri]
   * @param {string} [config.cacheLocation]
   * @param {boolean} [config.useRefreshTokens]
   */
  async function init(config = {}) {
    if (!config.domain || !config.clientId) {
      throw new Error('[Auth] Se requieren "domain" y "clientId".');
    }

    const options = { ...defaults, ...config };

    client = await auth0.createAuth0Client({
      domain: options.domain,
      clientId: options.clientId,
      authorizationParams: {
        redirect_uri: options.redirectUri,
      },
      cacheLocation: options.cacheLocation,
      useRefreshTokens: options.useRefreshTokens,
    });

    // Manejar el callback de Auth0 si hay un código en la URL
    if (
      window.location.search.includes('code=') &&
      window.location.search.includes('state=')
    ) {
      await _handleCallback(options);
    }

    return client;
  }

  // ─── handleCallback ───────────────────────────────────────────────────────
  async function _handleCallback(options) {
    try {
      await client.handleRedirectCallback();
    } catch (err) {
      console.error('[Auth] Error al procesar el callback:', err);
    } finally {
      // Limpiar los parámetros de la URL (code, state)
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  // ─── login ────────────────────────────────────────────────────────────────
  /**
   * Redirige al usuario a la pantalla de login/registro de Auth0.
   *
   * @param {Object} [params]
   * @param {string} [params.screen_hint='login'] — 'login' | 'signup'
   */
  async function login(params = {}) {
    _assertInit();
    await client.loginWithRedirect({
      authorizationParams: {
        screen_hint: params.screen_hint || 'login',
        ...params,
      },
    });
  }

  // ─── logout ───────────────────────────────────────────────────────────────
  /**
   * Cierra la sesión del usuario en la app y en Auth0.
   *
   * @param {Object} [options]
   * @param {string} [options.logoutUri] — Override del logoutUri inicial
   */
  function logout(options = {}) {
    _assertInit();
    const returnTo = options.logoutUri || defaults.logoutUri;
    client.logout({ logoutParams: { returnTo } });
  }

  // ─── isAuthenticated ──────────────────────────────────────────────────────
  /**
   * Devuelve true si el usuario tiene una sesión activa.
   * @returns {Promise<boolean>}
   */
  async function isAuthenticated() {
    _assertInit();
    return await client.isAuthenticated();
  }

  // ─── getUser ──────────────────────────────────────────────────────────────
  /**
   * Devuelve el perfil del usuario autenticado, o null si no hay sesión.
   * @returns {Promise<Object|null>}
   */
  async function getUser() {
    _assertInit();
    const authenticated = await client.isAuthenticated();
    if (!authenticated) return null;
    return await client.getUser();
  }

  // ─── getToken ─────────────────────────────────────────────────────────────
  /**
   * Devuelve el Access Token (JWT) para llamar a tu API.
   * Lo renueva silenciosamente si está expirado (requiere useRefreshTokens: true
   * o que la sesión SSO de Auth0 siga activa).
   *
   * @param {Object} [options]
   * @param {string} [options.audience] — API audience registrada en Auth0
   * @returns {Promise<string>}
   */
  async function getToken(options = {}) {
    _assertInit();
    return await client.getTokenSilently(options);
  }

  // ─── requireAuth ─────────────────────────────────────────────────────────
  /**
   * Guard para páginas protegidas.
   * Si el usuario NO está autenticado, lo redirige al login.
   * Úsalo al inicio de cualquier página que requiera sesión.
   *
   * @returns {Promise<Object>} — El usuario si está autenticado
   */
  async function requireAuth() {
    _assertInit();
    const authenticated = await client.isAuthenticated();
    if (!authenticated) {
      await client.loginWithRedirect({
        authorizationParams: {
          redirect_uri: window.location.href, // volver a la misma página
        },
      });
      return null; // el redirect detendrá la ejecución
    }
    return await client.getUser();
  }

  // ─── Helpers privados ─────────────────────────────────────────────────────
  function _assertInit() {
    if (!client) {
      throw new Error('[Auth] Llama a Auth.init(config) antes de usar este método.');
    }
  }

  // ─── API pública ──────────────────────────────────────────────────────────
  return { init, login, logout, isAuthenticated, getUser, getToken, requireAuth };
})();

# Módulo de Autenticación Auth0 (Vanilla JS + CDN)

Módulo de autenticación **agnóstico y autocontenido** para proyectos web que usan JavaScript vainilla.
Implementa el flujo **Authorization Code + PKCE** recomendado por Auth0 para Single Page Applications (SPAs).

---

## Estructura de archivos

```
auth0-module/
├── auth.js          — Módulo principal (lógica de autenticación)
├── auth.config.js   — Configuración del tenant (domain, clientId, etc.)
├── index.html       — Página de login/registro (ejemplo)
└── destino.html     — Página protegida (ejemplo de uso del guard)
```

---

## Dependencia externa

El SDK de Auth0 se carga vía CDN. Debe incluirse en el `<head>` de **cada página que use autenticación**, antes de `auth.js`:

```html
<script src="https://cdn.auth0.com/js/auth0-spa-js/2.1/auth0-spa-js.production.js"></script>
```

No se requiere Node.js, npm ni ningún proceso de build.

---

## Configuración inicial (Auth0 Dashboard)

### 1. Crear una Application

- Ir a **Auth0 Dashboard → Applications → Create Application**
- Tipo: **Single Page Application**
- Tomar nota de: `Domain` y `Client ID`

### 2. Configurar URLs permitidas

En la sección **Settings** de la Application:

| Campo                    | Valor de ejemplo                            |
|--------------------------|---------------------------------------------|
| Allowed Callback URLs    | `http://localhost:5500/destino.html`        |
| Allowed Logout URLs      | `http://localhost:5500/index.html`          |
| Allowed Web Origins      | `http://localhost:5500`                     |

> ⚠️ En producción, reemplazar `localhost` por el dominio real.
> Separar múltiples URLs con comas si son necesarias.

### 3. (Opcional) Habilitar Refresh Token Rotation

Para que `useRefreshTokens: true` funcione:
**Auth0 Dashboard → Applications → [tu app] → Settings → Refresh Token Rotation → Enable**

---

## Configuración del módulo (`auth.config.js`)

```js
const AUTH_CONFIG = {
  domain:   'tu-tenant.us.auth0.com',   // ← Obligatorio
  clientId: 'tu_client_id',             // ← Obligatorio

  // Opcionales (si se omiten, auth.js usa defaults basados en window.location.origin):
  // redirectUri: 'https://tuapp.com/destino.html',
  // logoutUri:   'https://tuapp.com/',
  // audience:    'https://api.tuapp.com',  // solo si tienes una API propia en Auth0
  // cacheLocation: 'memory',               // 'memory' | 'localstorage'
  // useRefreshTokens: true,
};
```

---

## API de `auth.js`

Todos los métodos son `async` y retornan una Promise, excepto `logout`.

### `Auth.init(config)`

Inicializa el cliente Auth0. **Debe llamarse antes que cualquier otro método**, idealmente en un bloque inmediato al cargar la página.

```js
await Auth.init(AUTH_CONFIG);
```

También procesa automáticamente el callback de Auth0 (parámetros `code` y `state` en la URL) y limpia la URL tras el proceso.

---

### `Auth.login(params?)`

Redirige al usuario a la pantalla de Auth0.

```js
await Auth.login();                          // login por defecto
await Auth.login({ screen_hint: 'signup' }); // abrir directamente el registro
```

---

### `Auth.logout(options?)`

Cierra la sesión del usuario en la app **y en Auth0**.

```js
Auth.logout();
Auth.logout({ logoutUri: 'https://tuapp.com/adios.html' }); // override
```

---

### `Auth.isAuthenticated()`

Devuelve `true` si hay una sesión activa.

```js
const loggedIn = await Auth.isAuthenticated();
```

---

### `Auth.getUser()`

Devuelve el perfil del usuario autenticado o `null`.

```js
const user = await Auth.getUser();
// user: { sub, name, email, email_verified, picture, updated_at, ... }
```

---

### `Auth.getToken(options?)`

Devuelve el Access Token (JWT) para autenticar llamadas a tu API.
Lo renueva silenciosamente si está expirado (requiere `useRefreshTokens: true`).

```js
const token = await Auth.getToken();

// Con audience para una API registrada en Auth0:
const token = await Auth.getToken({ authorizationParams: { audience: 'https://api.tuapp.com' } });

// Uso en fetch:
const res = await fetch('/api/datos', {
  headers: { Authorization: `Bearer ${token}` }
});
```

---

### `Auth.requireAuth()`

Guard para páginas protegidas. Si el usuario NO está autenticado, lo redirige al login y devuelve `null`. Si está autenticado, devuelve el perfil del usuario.

```js
// Al inicio de cualquier página protegida:
const user = await Auth.requireAuth();
if (!user) return; // la redirección ya ocurrió

// Continuar con lógica de la página...
```

---

## Patrón de uso por tipo de página

### Página pública con login/registro (`index.html`)

```html
<script src="https://cdn.auth0.com/js/auth0-spa-js/2.1/auth0-spa-js.production.js"></script>
<script src="auth.config.js"></script>
<script src="auth.js"></script>
<script>
  (async () => {
    await Auth.init(AUTH_CONFIG);

    // Si ya está autenticado, saltar la pantalla de login
    if (await Auth.isAuthenticated()) {
      window.location.replace('destino.html');
    }
  })();

  async function handleLogin()  { await Auth.login({ screen_hint: 'login'  }); }
  async function handleSignup() { await Auth.login({ screen_hint: 'signup' }); }
</script>
```

### Página protegida (`destino.html`)

```html
<script src="https://cdn.auth0.com/js/auth0-spa-js/2.1/auth0-spa-js.production.js"></script>
<script src="auth.config.js"></script>
<script src="auth.js"></script>
<script>
  (async () => {
    await Auth.init(AUTH_CONFIG);

    const user = await Auth.requireAuth(); // redirige al login si no hay sesión
    if (!user) return;

    console.log('Usuario:', user.name, user.email);
    document.getElementById('nombre').textContent = user.name;
  })();
</script>
```

---

## Flujo de autenticación

```
Usuario hace clic en "Iniciar sesión"
        │
        ▼
Auth.login() → Redirect a Auth0 Universal Login
        │
        ▼ (el usuario ingresa credenciales en Auth0)
        │
Auth0 redirige a redirectUri con ?code=...&state=...
        │
        ▼
Auth.init() detecta el code, llama handleRedirectCallback()
        │
        ▼
Limpieza de URL → página de destino lista con sesión activa
```

---

## Notas de seguridad

- **`cacheLocation: 'memory'`** (default): el token se pierde al cerrar la pestaña. Más seguro frente a XSS.
- **`cacheLocation: 'localstorage'`**: persiste entre pestañas y recargas, pero expone el token a ataques XSS. Usar solo si es necesario y el riesgo es aceptado.
- El flujo PKCE (usado por `auth0-spa-js`) elimina la necesidad de un `client_secret` en el frontend.
- `domain` y `clientId` son valores públicos por diseño (Auth0 los expone en la URL de login). No son secretos.
- `auth.config.js` **no debe incluirse en repositorios públicos** si contiene valores de producción, por convención de buenas prácticas —aunque técnicamente no son secretos—.

---

## Compatibilidad con servidores locales

Auth0 no permite `file://` como origin. Para desarrollo local:

```bash
# Python (simple)
python3 -m http.server 5500

# Node.js (si está disponible)
npx serve .

# VS Code: extensión "Live Server"
```

Asegurarse de que `http://localhost:5500` esté en **Allowed Web Origins** y **Allowed Callback URLs** en el dashboard de Auth0.

---

## Extensión del módulo

El módulo está diseñado para copiarse tal cual en cualquier proyecto.
Para integrarlo en proyectos con build tools (Vite, Webpack, etc.):

1. Instalar el paquete: `npm install @auth0/auth0-spa-js`
2. Importar en `auth.js`: `import { createAuth0Client } from '@auth0/auth0-spa-js';`
3. Reemplazar `auth0.createAuth0Client(...)` por `createAuth0Client(...)`
4. Eliminar el `<script>` del CDN en los HTML

La API pública (`Auth.init`, `Auth.login`, etc.) permanece idéntica.

---

## Checklist de integración

- [ ] Application creada en Auth0 (tipo: Single Page Application)
- [ ] `domain` y `clientId` copiados en `auth.config.js`
- [ ] `redirectUri` registrada en Allowed Callback URLs
- [ ] `logoutUri` registrada en Allowed Logout URLs
- [ ] Origin del proyecto en Allowed Web Origins
- [ ] Refresh Token Rotation activado (si `useRefreshTokens: true`)
- [ ] Proyecto servido desde HTTP (no `file://`)

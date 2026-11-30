(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // node_modules/gotrue-js/lib/index.js
  var HTTPError = class extends Error {
    constructor(response) {
      super(response.statusText);
      this.name = "HTTPError";
      this.status = response.status;
    }
  };
  var TextHTTPError = class extends HTTPError {
    constructor(response, data) {
      super(response);
      this.name = "TextHTTPError";
      this.data = data;
    }
  };
  var JSONHTTPError = class extends HTTPError {
    constructor(response, json) {
      super(response);
      this.name = "JSONHTTPError";
      this.json = json;
    }
  };
  var API = class _API {
    constructor(apiURL, options) {
      this.apiURL = apiURL || "";
      this._sameOrigin = /^\/(?!\/)/.test(this.apiURL);
      this.defaultHeaders = options?.defaultHeaders || {};
    }
    headers(headers = {}) {
      return {
        ...this.defaultHeaders,
        "Content-Type": "application/json",
        ...headers
      };
    }
    static async parseJsonResponse(response) {
      const json = await response.json();
      if (!response.ok) {
        throw new JSONHTTPError(response, json);
      }
      return json;
    }
    async request(path, options = {}) {
      const headers = this.headers(options.headers || {});
      if (!options.body) {
        delete headers["Content-Type"];
      }
      const fetchOptions = {
        ...options,
        headers
      };
      if (this._sameOrigin) {
        fetchOptions.credentials = options.credentials || "same-origin";
      }
      const response = await fetch(this.apiURL + path, fetchOptions);
      const contentType = response.headers.get("Content-Type");
      if (contentType?.includes("json")) {
        return _API.parseJsonResponse(response);
      }
      const data = await response.text();
      if (!response.ok) {
        throw new TextHTTPError(response, data);
      }
      return data;
    }
  };
  var Admin = class {
    constructor(user) {
      this.user = user;
    }
    listUsers(aud) {
      return this.user._request("/admin/users", {
        method: "GET",
        audience: aud
      });
    }
    getUser(user) {
      return this.user._request(`/admin/users/${user.id}`);
    }
    updateUser(user, attributes = {}) {
      return this.user._request(`/admin/users/${user.id}`, {
        method: "PUT",
        body: JSON.stringify(attributes)
      });
    }
    createUser(email2, password2, attributes = {}) {
      attributes.email = email2;
      attributes.password = password2;
      return this.user._request("/admin/users", {
        method: "POST",
        body: JSON.stringify(attributes)
      });
    }
    deleteUser(user) {
      return this.user._request(`/admin/users/${user.id}`, {
        method: "DELETE"
      });
    }
  };
  var ExpiryMargin = 60 * 1e3;
  var storageKey = "gotrue.user";
  var refreshPromises = {};
  var currentUser = null;
  var forbiddenUpdateAttributes = { api: 1, token: 1, audience: 1, url: 1 };
  var forbiddenSaveAttributes = { api: 1 };
  var isBrowser = () => typeof window !== "undefined";
  var storageListenerActive = false;
  function ensureStorageListener() {
    if (!storageListenerActive && isBrowser()) {
      storageListenerActive = true;
      window.addEventListener("storage", (event) => {
        if (event.key === storageKey) {
          currentUser = null;
        }
      });
    }
  }
  var User = class _User {
    constructor(api, tokenResponse, audience) {
      this.token = null;
      this.api = api;
      this.url = api.apiURL;
      this.audience = audience;
      this._processTokenResponse(tokenResponse);
      currentUser = this;
      ensureStorageListener();
    }
    static removeSavedSession() {
      isBrowser() && localStorage.removeItem(storageKey);
    }
    static recoverSession(apiInstance) {
      ensureStorageListener();
      if (currentUser) {
        return currentUser;
      }
      const json = isBrowser() && localStorage.getItem(storageKey);
      if (json) {
        try {
          const data = JSON.parse(json);
          const { url, token, audience } = data;
          if (!url || !token) {
            return null;
          }
          const api = apiInstance || new API(url, {});
          return new _User(api, token, audience)._saveUserData(data, true);
        } catch (error) {
          console.error(new Error(`Gotrue-js: Error recovering session: ${error}`));
          return null;
        }
      }
      return null;
    }
    get admin() {
      return new Admin(this);
    }
    async update(attributes) {
      const response = await this._request("/user", {
        method: "PUT",
        body: JSON.stringify(attributes)
      });
      return this._saveUserData(response)._refreshSavedSession();
    }
    jwt(forceRefresh) {
      const token = this.tokenDetails();
      if (token === null || token === void 0) {
        return Promise.reject(new Error(`Gotrue-js: failed getting jwt access token`));
      }
      const { expires_at, refresh_token, access_token } = token;
      if (forceRefresh || expires_at - ExpiryMargin < Date.now()) {
        return this._refreshToken(refresh_token);
      }
      return Promise.resolve(access_token);
    }
    logout() {
      return this._request("/logout", { method: "POST" }).then(this.clearSession.bind(this)).catch(this.clearSession.bind(this));
    }
    _refreshToken(refresh_token) {
      const existingPromise = refreshPromises[refresh_token];
      if (existingPromise) {
        return existingPromise;
      }
      const refreshRequest = this.api.request("/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=refresh_token&refresh_token=${refresh_token}`
      });
      const timeoutPromise = new Promise((_resolve, reject) => {
        setTimeout(() => reject(new Error("Token refresh timeout")), 3e4);
      });
      const promise = Promise.race([refreshRequest, timeoutPromise]).then((response) => {
        delete refreshPromises[refresh_token];
        this._processTokenResponse(response);
        this._refreshSavedSession();
        if (!this.token) {
          throw new Error("Gotrue-js: Token not set after refresh");
        }
        return this.token.access_token;
      }).catch((error) => {
        delete refreshPromises[refresh_token];
        this.clearSession();
        throw error;
      });
      refreshPromises[refresh_token] = promise;
      return promise;
    }
    async _request(path, options = {}) {
      options.headers = options.headers || {};
      const aud = options.audience || this.audience;
      if (aud) {
        options.headers["X-JWT-AUD"] = aud;
      }
      try {
        const token = await this.jwt();
        return await this.api.request(path, {
          headers: Object.assign(options.headers, {
            Authorization: `Bearer ${token}`
          }),
          ...options
        });
      } catch (error) {
        if (error instanceof JSONHTTPError && error.json) {
          if (error.json.msg) {
            error.message = error.json.msg;
          } else if (error.json.error) {
            error.message = `${error.json.error}: ${error.json.error_description}`;
          }
        }
        throw error;
      }
    }
    async getUserData() {
      const response = await this._request("/user");
      return this._saveUserData(response)._refreshSavedSession();
    }
    _saveUserData(attributes, fromStorage) {
      for (const key in attributes) {
        if (key in _User.prototype || key in forbiddenUpdateAttributes) {
          continue;
        }
        this[key] = attributes[key];
      }
      if (fromStorage) {
        this._fromStorage = true;
      }
      return this;
    }
    _processTokenResponse(tokenResponse) {
      this.token = tokenResponse;
      try {
        const claims = JSON.parse(urlBase64Decode(tokenResponse.access_token.split(".")[1]));
        this.token.expires_at = claims.exp * 1e3;
      } catch (error) {
        console.error(new Error(`Gotrue-js: Failed to parse tokenResponse claims: ${error}`));
      }
    }
    _refreshSavedSession() {
      if (isBrowser() && localStorage.getItem(storageKey)) {
        this._saveSession();
      }
      return this;
    }
    get _details() {
      const userCopy = {};
      for (const key in this) {
        if (key in _User.prototype || key in forbiddenSaveAttributes) {
          continue;
        }
        userCopy[key] = this[key];
      }
      return userCopy;
    }
    _saveSession() {
      isBrowser() && localStorage.setItem(storageKey, JSON.stringify(this._details));
      return this;
    }
    tokenDetails() {
      return this.token;
    }
    clearSession() {
      _User.removeSavedSession();
      this.token = null;
      currentUser = null;
    }
  };
  function base64Decode(base64) {
    if (typeof atob === "function") {
      return atob(base64);
    }
    return Buffer.from(base64, "base64").toString("binary");
  }
  function urlBase64Decode(str) {
    let output = str.replace(/-/g, "+").replace(/_/g, "/");
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += "==";
        break;
      case 3:
        output += "=";
        break;
      default:
        throw new Error("Illegal base64url string!");
    }
    const binaryString = base64Decode(output);
    try {
      const bytes = Uint8Array.from(binaryString, (char) => char.codePointAt(0) ?? 0);
      return new TextDecoder().decode(bytes);
    } catch {
      return binaryString;
    }
  }
  var HTTPRegexp = /^http:\/\//;
  var defaultApiURL = `/.netlify/identity`;
  var GoTrue = class {
    constructor({
      APIUrl = defaultApiURL,
      audience = "",
      setCookie = false,
      clientName = "gotrue-js"
    } = {}) {
      if (HTTPRegexp.test(APIUrl)) {
        console.warn(
          "Warning:\n\nDO NOT USE HTTP IN PRODUCTION FOR GOTRUE EVER!\nGoTrue REQUIRES HTTPS to work securely."
        );
      }
      if (audience) {
        this.audience = audience;
      }
      this.setCookie = setCookie;
      this.api = new API(APIUrl, { defaultHeaders: { "X-Nf-Client": clientName } });
    }
    async _request(path, options = {}) {
      options.headers = options.headers || {};
      const aud = options.audience || this.audience;
      if (aud) {
        options.headers["X-JWT-AUD"] = aud;
      }
      try {
        return await this.api.request(path, options);
      } catch (error) {
        if (error instanceof JSONHTTPError && error.json) {
          if (error.json.msg) {
            error.message = error.json.msg;
          } else if (error.json.error) {
            error.message = `${error.json.error}: ${error.json.error_description}`;
          }
        }
        throw error;
      }
    }
    settings() {
      return this._request("/settings");
    }
    signup(email2, password2, data) {
      return this._request("/signup", {
        method: "POST",
        body: JSON.stringify({ email: email2, password: password2, data })
      });
    }
    login(email2, password2, remember) {
      this._setRememberHeaders(remember);
      return this._request("/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=password&username=${encodeURIComponent(
          email2
        )}&password=${encodeURIComponent(password2)}`
      }).then((response) => {
        User.removeSavedSession();
        return this.createUser(response, remember);
      });
    }
    loginExternalUrl(provider) {
      return `${this.api.apiURL}/authorize?provider=${provider}`;
    }
    confirm(token, remember) {
      this._setRememberHeaders(remember);
      return this.verify("signup", token, remember);
    }
    requestPasswordRecovery(email2) {
      return this._request("/recover", {
        method: "POST",
        body: JSON.stringify({ email: email2 })
      });
    }
    recover(token, remember) {
      this._setRememberHeaders(remember);
      return this.verify("recovery", token, remember);
    }
    acceptInvite(token, password2, remember) {
      this._setRememberHeaders(remember);
      return this._request("/verify", {
        method: "POST",
        body: JSON.stringify({ token, password: password2, type: "signup" })
      }).then((response) => this.createUser(response, remember));
    }
    acceptInviteExternalUrl(provider, token) {
      return `${this.api.apiURL}/authorize?provider=${provider}&invite_token=${token}`;
    }
    createUser(tokenResponse, remember = false) {
      this._setRememberHeaders(remember);
      const user = new User(this.api, tokenResponse, this.audience || "");
      return user.getUserData().then((userData) => {
        if (remember) {
          userData._saveSession();
        }
        return userData;
      });
    }
    currentUser() {
      const user = User.recoverSession(this.api);
      user && this._setRememberHeaders(user._fromStorage);
      return user;
    }
    async validateCurrentSession() {
      const user = this.currentUser();
      if (!user) {
        return null;
      }
      try {
        return await user.getUserData();
      } catch {
        user.clearSession();
        return null;
      }
    }
    verify(type, token, remember) {
      this._setRememberHeaders(remember);
      return this._request("/verify", {
        method: "POST",
        body: JSON.stringify({ token, type })
      }).then((response) => this.createUser(response, remember));
    }
    _setRememberHeaders(remember) {
      if (this.setCookie) {
        this.api.defaultHeaders = this.api.defaultHeaders || {};
        this.api.defaultHeaders["X-Use-Cookie"] = remember ? "1" : "session";
      }
    }
  };
  if (typeof window !== "undefined") {
    window.GoTrue = GoTrue;
  }

  // node_modules/@netlify/identity/dist/main.js
  var __require2 = /* @__PURE__ */ ((x) => typeof __require !== "undefined" ? __require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof __require !== "undefined" ? __require : a)[b]
  }) : x)(function(x) {
    if (typeof __require !== "undefined") return __require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var AUTH_PROVIDERS = ["google", "github", "gitlab", "bitbucket", "facebook", "email"];
  var AuthError = class _AuthError extends Error {
    constructor(message2, status2, options) {
      super(message2);
      this.name = "AuthError";
      this.status = status2;
      if (options && "cause" in options) {
        this.cause = options.cause;
      }
    }
    static from(error) {
      if (error instanceof _AuthError) return error;
      const message2 = error instanceof Error ? error.message : String(error);
      return new _AuthError(message2, void 0, { cause: error });
    }
  };
  var MissingIdentityError = class extends Error {
    constructor(message2 = "Netlify Identity is not available.") {
      super(message2);
      this.name = "MissingIdentityError";
    }
  };
  var IDENTITY_PATH = "/.netlify/identity";
  var goTrueClient = null;
  var cachedApiUrl;
  var warnedMissingUrl = false;
  var isBrowser2 = () => typeof window !== "undefined" && typeof window.location !== "undefined";
  var discoverApiUrl = () => {
    if (cachedApiUrl !== void 0) return cachedApiUrl;
    if (isBrowser2()) {
      cachedApiUrl = `${window.location.origin}${IDENTITY_PATH}`;
    } else {
      const identityContext = getIdentityContext();
      if (identityContext?.url) {
        cachedApiUrl = identityContext.url;
      } else if (globalThis.Netlify?.context?.url) {
        cachedApiUrl = new URL(IDENTITY_PATH, globalThis.Netlify.context.url).href;
      } else if (typeof process !== "undefined" && process.env?.URL) {
        cachedApiUrl = new URL(IDENTITY_PATH, process.env.URL).href;
      }
    }
    return cachedApiUrl ?? null;
  };
  var getGoTrueClient = () => {
    if (goTrueClient) return goTrueClient;
    const apiUrl = discoverApiUrl();
    if (!apiUrl) {
      if (!warnedMissingUrl) {
        console.warn(
          "@netlify/identity: Could not determine the Identity endpoint URL. Make sure your site has Netlify Identity enabled, or run your app with `netlify dev`."
        );
        warnedMissingUrl = true;
      }
      return null;
    }
    goTrueClient = new GoTrue({ APIUrl: apiUrl, setCookie: false });
    return goTrueClient;
  };
  var getClient = () => {
    const client = getGoTrueClient();
    if (!client) throw new MissingIdentityError();
    return client;
  };
  var getIdentityContext = () => {
    const identityContext = globalThis.netlifyIdentityContext;
    if (identityContext?.url) {
      return {
        url: identityContext.url,
        token: identityContext.token
      };
    }
    if (globalThis.Netlify?.context?.url) {
      return { url: new URL(IDENTITY_PATH, globalThis.Netlify.context.url).href };
    }
    const siteUrl = typeof process !== "undefined" ? process.env?.URL : void 0;
    if (siteUrl) {
      return { url: new URL(IDENTITY_PATH, siteUrl).href };
    }
    return null;
  };
  var NF_JWT_COOKIE = "nf_jwt";
  var NF_REFRESH_COOKIE = "nf_refresh";
  var getCookie = (name) => {
    if (typeof document === "undefined") return null;
    const match = new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`).exec(document.cookie);
    if (!match) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  };
  var setAuthCookies = (cookies, accessToken, refreshToken) => {
    cookies.set({
      name: NF_JWT_COOKIE,
      value: accessToken,
      httpOnly: false,
      secure: true,
      path: "/",
      sameSite: "Lax"
    });
    if (refreshToken) {
      cookies.set({
        name: NF_REFRESH_COOKIE,
        value: refreshToken,
        httpOnly: false,
        secure: true,
        path: "/",
        sameSite: "Lax"
      });
    }
  };
  var deleteAuthCookies = (cookies) => {
    cookies.delete(NF_JWT_COOKIE);
    cookies.delete(NF_REFRESH_COOKIE);
  };
  var setBrowserAuthCookies = (accessToken, refreshToken) => {
    if (typeof document === "undefined") return;
    document.cookie = `${NF_JWT_COOKIE}=${encodeURIComponent(accessToken)}; path=/; secure; samesite=lax`;
    if (refreshToken) {
      document.cookie = `${NF_REFRESH_COOKIE}=${encodeURIComponent(refreshToken)}; path=/; secure; samesite=lax`;
    }
  };
  var deleteBrowserAuthCookies = () => {
    if (typeof document === "undefined") return;
    document.cookie = `${NF_JWT_COOKIE}=; path=/; secure; samesite=lax; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    document.cookie = `${NF_REFRESH_COOKIE}=; path=/; secure; samesite=lax; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  };
  var getServerCookie = (name) => {
    const cookies = globalThis.Netlify?.context?.cookies;
    if (!cookies || typeof cookies.get !== "function") return null;
    return cookies.get(name) ?? null;
  };
  var nextHeadersFn;
  var triggerNextjsDynamic = () => {
    if (nextHeadersFn === null) return;
    if (nextHeadersFn === void 0) {
      try {
        if (typeof __require2 === "undefined") {
          nextHeadersFn = null;
          return;
        }
        const mod = __require2("next/headers");
        nextHeadersFn = mod.headers;
      } catch {
        nextHeadersFn = null;
        return;
      }
    }
    const fn = nextHeadersFn;
    if (!fn) return;
    try {
      fn();
    } catch (e) {
      if (e instanceof Error && ("digest" in e || /bail\s*out.*prerende/i.test(e.message))) {
        throw e;
      }
    }
  };
  var DEFAULT_TIMEOUT_MS = 5e3;
  var fetchWithTimeout = async (url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        const pathname = new URL(url).pathname;
        throw new AuthError(`Identity request to ${pathname} timed out after ${String(timeoutMs)}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
  var AUTH_EVENTS = {
    LOGIN: "login",
    LOGOUT: "logout",
    TOKEN_REFRESH: "token_refresh",
    USER_UPDATED: "user_updated",
    RECOVERY: "recovery"
  };
  var listeners = /* @__PURE__ */ new Set();
  var emitAuthEvent = (event, user) => {
    for (const listener of listeners) {
      try {
        listener(event, user);
      } catch {
      }
    }
  };
  var REFRESH_MARGIN_S = 60;
  var refreshTimer = null;
  var startTokenRefresh = () => {
    if (!isBrowser2()) return;
    stopTokenRefresh();
    const client = getGoTrueClient();
    const user = client?.currentUser();
    if (!user) return;
    const token = user.tokenDetails();
    if (!token?.expires_at) return;
    const nowS = Math.floor(Date.now() / 1e3);
    const expiresAtS = typeof token.expires_at === "number" && token.expires_at > 1e12 ? Math.floor(token.expires_at / 1e3) : token.expires_at;
    const delayMs = Math.max(0, expiresAtS - nowS - REFRESH_MARGIN_S) * 1e3;
    refreshTimer = setTimeout(() => {
      void (async () => {
        try {
          const freshJwt = await user.jwt(true);
          const freshDetails = user.tokenDetails();
          setBrowserAuthCookies(freshJwt, freshDetails?.refresh_token);
          emitAuthEvent(AUTH_EVENTS.TOKEN_REFRESH, toUser(user));
          startTokenRefresh();
        } catch {
          stopTokenRefresh();
        }
      })();
    }, delayMs);
  };
  var stopTokenRefresh = () => {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  };
  var getCookies = () => {
    const cookies = globalThis.Netlify?.context?.cookies;
    if (!cookies) {
      throw new AuthError("Server-side auth requires Netlify Functions runtime");
    }
    return cookies;
  };
  var getServerIdentityUrl = () => {
    const ctx = getIdentityContext();
    if (!ctx?.url) {
      throw new AuthError("Could not determine the Identity endpoint URL on the server");
    }
    return ctx.url;
  };
  var persistSession = true;
  var login = async (email2, password2) => {
    if (!isBrowser2()) {
      const identityUrl = getServerIdentityUrl();
      const cookies = getCookies();
      const body = new URLSearchParams({
        grant_type: "password",
        username: email2,
        password: password2
      });
      let res;
      try {
        res = await fetchWithTimeout(`${identityUrl}/token`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        });
      } catch (error) {
        throw AuthError.from(error);
      }
      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new AuthError(
          errorBody.msg ?? errorBody.error_description ?? `Login failed (${String(res.status)})`,
          res.status
        );
      }
      const data = await res.json();
      const accessToken = data.access_token;
      let userRes;
      try {
        userRes = await fetchWithTimeout(`${identityUrl}/user`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
      } catch (error) {
        throw AuthError.from(error);
      }
      if (!userRes.ok) {
        const errorBody = await userRes.json().catch(() => ({}));
        throw new AuthError(errorBody.msg ?? `Failed to fetch user data (${String(userRes.status)})`, userRes.status);
      }
      const userData = await userRes.json();
      const user = toUser(userData);
      setAuthCookies(cookies, accessToken, data.refresh_token);
      return user;
    }
    const client = getClient();
    try {
      const gotrueUser = await client.login(email2, password2, persistSession);
      const jwt = await gotrueUser.jwt();
      setBrowserAuthCookies(jwt, gotrueUser.tokenDetails()?.refresh_token);
      const user = toUser(gotrueUser);
      startTokenRefresh();
      emitAuthEvent(AUTH_EVENTS.LOGIN, user);
      return user;
    } catch (error) {
      throw AuthError.from(error);
    }
  };
  var signup = async (email2, password2, data) => {
    if (!isBrowser2()) {
      const identityUrl = getServerIdentityUrl();
      const cookies = getCookies();
      let res;
      try {
        res = await fetchWithTimeout(`${identityUrl}/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email2, password: password2, data })
        });
      } catch (error) {
        throw AuthError.from(error);
      }
      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new AuthError(errorBody.msg ?? `Signup failed (${String(res.status)})`, res.status);
      }
      const responseData = await res.json();
      const user = toUser(responseData);
      if (responseData.confirmed_at) {
        const accessToken = responseData.access_token;
        if (accessToken) {
          setAuthCookies(cookies, accessToken, responseData.refresh_token);
        }
      }
      return user;
    }
    const client = getClient();
    try {
      const response = await client.signup(email2, password2, data);
      const user = toUser(response);
      if (response.confirmed_at) {
        const jwt = await response.jwt?.();
        if (jwt) {
          const refreshToken = response.tokenDetails?.()?.refresh_token;
          setBrowserAuthCookies(jwt, refreshToken);
        }
        startTokenRefresh();
        emitAuthEvent(AUTH_EVENTS.LOGIN, user);
      }
      return user;
    } catch (error) {
      throw AuthError.from(error);
    }
  };
  var logout = async () => {
    if (!isBrowser2()) {
      const identityUrl = getServerIdentityUrl();
      const cookies = getCookies();
      const jwt = cookies.get(NF_JWT_COOKIE);
      if (jwt) {
        try {
          await fetchWithTimeout(`${identityUrl}/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${jwt}` }
          });
        } catch {
        }
      }
      deleteAuthCookies(cookies);
      return;
    }
    const client = getClient();
    try {
      const currentUser2 = client.currentUser();
      if (currentUser2) {
        await currentUser2.logout();
      }
      deleteBrowserAuthCookies();
      stopTokenRefresh();
      emitAuthEvent(AUTH_EVENTS.LOGOUT, null);
    } catch (error) {
      throw AuthError.from(error);
    }
  };
  var handleAuthCallback = async () => {
    if (!isBrowser2()) return null;
    const hash = window.location.hash.substring(1);
    if (!hash) return null;
    const client = getClient();
    const params = new URLSearchParams(hash);
    try {
      const accessToken = params.get("access_token");
      if (accessToken) return await handleOAuthCallback(client, params, accessToken);
      const confirmationToken = params.get("confirmation_token");
      if (confirmationToken) return await handleConfirmationCallback(client, confirmationToken);
      const recoveryToken = params.get("recovery_token");
      if (recoveryToken) return await handleRecoveryCallback(client, recoveryToken);
      const inviteToken = params.get("invite_token");
      if (inviteToken) return handleInviteCallback(inviteToken);
      const emailChangeToken = params.get("email_change_token");
      if (emailChangeToken) return await handleEmailChangeCallback(client, emailChangeToken);
      return null;
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw AuthError.from(error);
    }
  };
  var handleOAuthCallback = async (client, params, accessToken) => {
    const refreshToken = params.get("refresh_token") ?? "";
    const expiresIn = parseInt(params.get("expires_in") ?? "", 10);
    const expiresAt = parseInt(params.get("expires_at") ?? "", 10);
    const gotrueUser = await client.createUser(
      {
        access_token: accessToken,
        token_type: params.get("token_type") ?? "bearer",
        expires_in: isFinite(expiresIn) ? expiresIn : 3600,
        expires_at: isFinite(expiresAt) ? expiresAt : Math.floor(Date.now() / 1e3) + 3600,
        refresh_token: refreshToken
      },
      persistSession
    );
    setBrowserAuthCookies(accessToken, refreshToken || void 0);
    const user = toUser(gotrueUser);
    startTokenRefresh();
    clearHash();
    emitAuthEvent(AUTH_EVENTS.LOGIN, user);
    return { type: "oauth", user };
  };
  var handleConfirmationCallback = async (client, token) => {
    const gotrueUser = await client.confirm(token, persistSession);
    const jwt = await gotrueUser.jwt();
    setBrowserAuthCookies(jwt, gotrueUser.tokenDetails()?.refresh_token);
    const user = toUser(gotrueUser);
    startTokenRefresh();
    clearHash();
    emitAuthEvent(AUTH_EVENTS.LOGIN, user);
    return { type: "confirmation", user };
  };
  var handleRecoveryCallback = async (client, token) => {
    const gotrueUser = await client.recover(token, persistSession);
    const jwt = await gotrueUser.jwt();
    setBrowserAuthCookies(jwt, gotrueUser.tokenDetails()?.refresh_token);
    const user = toUser(gotrueUser);
    startTokenRefresh();
    clearHash();
    emitAuthEvent(AUTH_EVENTS.RECOVERY, user);
    return { type: "recovery", user };
  };
  var handleInviteCallback = (token) => {
    clearHash();
    return { type: "invite", user: null, token };
  };
  var handleEmailChangeCallback = async (client, emailChangeToken) => {
    const currentUser2 = client.currentUser();
    if (!currentUser2) {
      throw new AuthError("Email change verification requires an active browser session");
    }
    const jwt = await currentUser2.jwt();
    const identityUrl = `${window.location.origin}${IDENTITY_PATH}`;
    const emailChangeRes = await fetch(`${identityUrl}/user`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwt}`
      },
      body: JSON.stringify({ email_change_token: emailChangeToken })
    });
    if (!emailChangeRes.ok) {
      const errorBody = await emailChangeRes.json().catch(() => ({}));
      throw new AuthError(
        errorBody.msg ?? `Email change verification failed (${String(emailChangeRes.status)})`,
        emailChangeRes.status
      );
    }
    const emailChangeData = await emailChangeRes.json();
    const user = toUser(emailChangeData);
    clearHash();
    emitAuthEvent(AUTH_EVENTS.USER_UPDATED, user);
    return { type: "email_change", user };
  };
  var clearHash = () => {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  };
  var hydrateSession = async () => {
    if (!isBrowser2()) return null;
    const client = getClient();
    const currentUser2 = client.currentUser();
    if (currentUser2) {
      startTokenRefresh();
      return toUser(currentUser2);
    }
    const accessToken = getCookie(NF_JWT_COOKIE);
    if (!accessToken) return null;
    const refreshToken = getCookie(NF_REFRESH_COOKIE) ?? "";
    const decoded = decodeJwtPayload(accessToken);
    const expiresAt = decoded?.exp ?? Math.floor(Date.now() / 1e3) + 3600;
    const expiresIn = Math.max(0, expiresAt - Math.floor(Date.now() / 1e3));
    let gotrueUser;
    try {
      gotrueUser = await client.createUser(
        {
          access_token: accessToken,
          token_type: "bearer",
          expires_in: expiresIn,
          expires_at: expiresAt,
          refresh_token: refreshToken
        },
        persistSession
      );
    } catch {
      deleteBrowserAuthCookies();
      return null;
    }
    const user = toUser(gotrueUser);
    startTokenRefresh();
    emitAuthEvent(AUTH_EVENTS.LOGIN, user);
    return user;
  };
  var toAuthProvider = (value) => typeof value === "string" && AUTH_PROVIDERS.includes(value) ? value : void 0;
  var toOptionalString = (value) => typeof value === "string" && value !== "" ? value : void 0;
  var toRoles = (appMeta) => {
    const roles = appMeta.roles;
    if (Array.isArray(roles) && roles.every((r) => typeof r === "string")) {
      return roles;
    }
    return void 0;
  };
  var toUser = (userData) => {
    const userMeta = userData.user_metadata ?? {};
    const appMeta = userData.app_metadata ?? {};
    const name = userMeta.full_name ?? userMeta.name;
    const pictureUrl = userMeta.avatar_url;
    return {
      id: userData.id,
      email: userData.email,
      confirmedAt: toOptionalString(userData.confirmed_at),
      createdAt: userData.created_at,
      updatedAt: userData.updated_at,
      role: toOptionalString(userData.role),
      provider: toAuthProvider(appMeta.provider),
      name: typeof name === "string" ? name : void 0,
      pictureUrl: typeof pictureUrl === "string" ? pictureUrl : void 0,
      roles: toRoles(appMeta),
      invitedAt: toOptionalString(userData.invited_at),
      confirmationSentAt: toOptionalString(userData.confirmation_sent_at),
      recoverySentAt: toOptionalString(userData.recovery_sent_at),
      pendingEmail: toOptionalString(userData.new_email),
      emailChangeSentAt: toOptionalString(userData.email_change_sent_at),
      lastSignInAt: toOptionalString(userData.last_sign_in_at),
      userMetadata: userMeta,
      appMetadata: appMeta
    };
  };
  var claimsToUser = (claims) => {
    const appMeta = claims.app_metadata ?? {};
    const userMeta = claims.user_metadata ?? {};
    const name = userMeta.full_name ?? userMeta.name;
    const pictureUrl = userMeta.avatar_url;
    return {
      id: claims.sub ?? "",
      email: claims.email,
      provider: toAuthProvider(appMeta.provider),
      name: typeof name === "string" ? name : void 0,
      pictureUrl: typeof pictureUrl === "string" ? pictureUrl : void 0,
      roles: toRoles(appMeta),
      userMetadata: userMeta,
      appMetadata: appMeta
    };
  };
  var decodeJwtPayload = (token) => {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const payload = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(payload);
    } catch {
      return null;
    }
  };
  var fetchFullUser = async (identityUrl, jwt) => {
    try {
      const res = await fetchWithTimeout(`${identityUrl}/user`, {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      if (!res.ok) return null;
      const userData = await res.json();
      return toUser(userData);
    } catch {
      return null;
    }
  };
  var resolveIdentityUrl = () => {
    const identityContext = getIdentityContext();
    if (identityContext?.url) return identityContext.url;
    if (globalThis.Netlify?.context?.url) {
      return new URL(IDENTITY_PATH, globalThis.Netlify.context.url).href;
    }
    const siteUrl = typeof process !== "undefined" ? process.env?.URL : void 0;
    if (siteUrl) {
      return new URL(IDENTITY_PATH, siteUrl).href;
    }
    return null;
  };
  var getUser = async () => {
    if (isBrowser2()) {
      const client = getGoTrueClient();
      const currentUser2 = client?.currentUser() ?? null;
      if (currentUser2) {
        const jwt2 = getCookie(NF_JWT_COOKIE);
        if (!jwt2) {
          try {
            currentUser2.clearSession();
          } catch {
          }
          return null;
        }
        startTokenRefresh();
        return toUser(currentUser2);
      }
      const jwt = getCookie(NF_JWT_COOKIE);
      if (!jwt) return null;
      const claims2 = decodeJwtPayload(jwt);
      if (!claims2) return null;
      const hydrated = await hydrateSession();
      return hydrated ?? null;
    }
    triggerNextjsDynamic();
    const identityContext = globalThis.netlifyIdentityContext;
    const serverJwt = identityContext?.token ?? getServerCookie(NF_JWT_COOKIE);
    if (serverJwt) {
      const identityUrl = resolveIdentityUrl();
      if (identityUrl) {
        const fullUser = await fetchFullUser(identityUrl, serverJwt);
        if (fullUser) return fullUser;
      }
    }
    const claims = identityContext?.user ?? null;
    return claims ? claimsToUser(claims) : null;
  };
  var resolveCurrentUser = async () => {
    const client = getClient();
    let currentUser2 = client.currentUser();
    if (!currentUser2 && isBrowser2()) {
      try {
        await hydrateSession();
      } catch {
      }
      currentUser2 = client.currentUser();
    }
    if (!currentUser2) throw new AuthError("No user is currently logged in");
    return currentUser2;
  };
  var requestPasswordRecovery = async (email2) => {
    const client = getClient();
    try {
      await client.requestPasswordRecovery(email2);
    } catch (error) {
      throw AuthError.from(error);
    }
  };
  var acceptInvite = async (token, password2) => {
    const client = getClient();
    try {
      const gotrueUser = await client.acceptInvite(token, password2, persistSession);
      const user = toUser(gotrueUser);
      startTokenRefresh();
      emitAuthEvent(AUTH_EVENTS.LOGIN, user);
      return user;
    } catch (error) {
      throw AuthError.from(error);
    }
  };
  var updateUser = async (updates) => {
    const currentUser2 = await resolveCurrentUser();
    try {
      const updatedUser = await currentUser2.update(updates);
      const user = toUser(updatedUser);
      emitAuthEvent(AUTH_EVENTS.USER_UPDATED, user);
      return user;
    } catch (error) {
      throw AuthError.from(error);
    }
  };

  // identity-client.js
  var status = document.getElementById("onlineAuthStatus");
  var email = document.getElementById("onlineEmail");
  var password = document.getElementById("onlinePassword");
  var resetSection = document.getElementById("onlineSetPassword");
  var newPassword = document.getElementById("onlineNewPassword");
  var buttons = document.querySelectorAll("[data-online-auth]");
  var invitationToken = null;
  var passwordRecovery = false;
  var secureOrigin = location.protocol === "https:";
  var ownerButton = document.getElementById("ownerOnlineUsers");
  ownerButton.addEventListener("click", async () => {
    const ownerStatus = document.getElementById("ownerOnlineStatus");
    const list = document.getElementById("ownerOnlineList");
    ownerButton.disabled = true;
    list.replaceChildren();
    try {
      const response = await fetch("/.netlify/functions/owner-users", {
        credentials: "same-origin",
        cache: "no-store"
      });
      if (!response.ok) throw new Error(await response.text() || "Unable to load online users.");
      const data = await response.json();
      for (const user of data.users) {
        const item = document.createElement("li");
        item.textContent = (user.email || "Email unavailable") + " \u2014 " + (user.roles.join(", ") || "No role");
        list.appendChild(item);
      }
      ownerStatus.textContent = data.users.length ? "Showing up to the first " + data.limit + " online accounts." : "No online accounts found.";
    } catch (error) {
      console.error("Online owner tools failed:", error);
      ownerStatus.textContent = error instanceof Error ? error.message : "Unable to load online users.";
    } finally {
      ownerButton.disabled = false;
    }
  });
  function showUser(user) {
    document.getElementById("onlineAuthUser").textContent = user ? "Online account: " + (user.email || "signed in") : "No online account signed in.";
    const roles = (user?.roles || []).map((role2) => String(role2).toLowerCase());
    const priority = ["owner", "admin", "moderator", "helper", "judge"];
    const role = priority.find((value) => roles.includes(value));
    document.getElementById("onlineRole").textContent = user ? { owner: "Owner", admin: "Admin", moderator: "Moderator", helper: "Helper", judge: "Judge" }[role] || "Player" : "Signed out";
    document.getElementById("onlineRole").dataset.role = role || "player";
    document.getElementById("profileOnlineRole").textContent = document.getElementById("onlineRole").textContent;
    document.getElementById("profileOnlineRole").dataset.role = role || "player";
    const avatar = document.getElementById("profileHeroAvatar");
    const onlineOwner = roles.includes("owner");
    avatar.dataset.onlineOwner = String(onlineOwner);
    avatar.textContent = onlineOwner ? "\u{1F451}" : avatar.dataset.localAvatar || "\u{1F642}";
    avatar.setAttribute("aria-label", onlineOwner ? "Online Owner crown avatar" : "Local game profile avatar");
    document.getElementById("profileAvatarSource").textContent = onlineOwner ? "Avatar: online Owner crown (your local game profile is separate)" : "Avatar: local game profile";
    document.getElementById("onlineStaffTitle").textContent = role ? document.getElementById("onlineRole").textContent + " online staff panel" : "Online staff panel";
    document.getElementById("onlineStaffAccess").textContent = role ? "Signed in with the " + document.getElementById("onlineRole").textContent + " online role." : user ? "This online account has no staff role. Roles are assigned in Netlify Identity." : secureOrigin ? "Sign in to your online staff account above to open your panel." : "Online staff panels require the HTTPS Netlify site; they are not available on a local or LAN page.";
    document.getElementById("onlineStaffControls").hidden = !role;
    document.getElementById("onlineOwnerTools").hidden = !roles.includes("owner");
    document.getElementById("staffUsersPanel").hidden = !roles.some((value) => ["owner", "admin", "moderator"].includes(value));
    document.getElementById("staffLoadRequests").hidden = !roles.some((value) => ["owner", "admin", "moderator"].includes(value));
    document.getElementById("staffUsersList").replaceChildren();
    document.getElementById("staffRequestList").replaceChildren();
    document.getElementById("staffUsersStatus").textContent = "";
    document.getElementById("staffRequestStatus").textContent = "";
    document.getElementById("ownerOnlineList").replaceChildren();
    document.getElementById("ownerOnlineStatus").textContent = "";
  }
  async function staffAction(button, statusId, action) {
    const result = document.getElementById(statusId);
    button.disabled = true;
    try {
      await action(result);
    } catch (error) {
      console.error("Staff action failed:", error);
      result.textContent = error instanceof Error ? error.message : "Staff action failed.";
    } finally {
      button.disabled = false;
    }
  }
  async function staffFetch(path, options) {
    const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...options });
    if (!response.ok) throw new Error(await response.text() || "Staff request failed.");
    return response.json();
  }
  document.getElementById("staffLoadUsers").addEventListener("click", (event) => staffAction(event.currentTarget, "staffUsersStatus", async (status2) => {
    const data = await staffFetch("/.netlify/functions/staff-users");
    const list = document.getElementById("staffUsersList");
    list.replaceChildren();
    data.users.forEach((user) => {
      const item = document.createElement("li");
      item.textContent = user.name + (user.email ? " (" + user.email + ")" : "") + " \u2014 " + (user.roles.join(", ") || "Player");
      list.appendChild(item);
    });
    status2.textContent = "Showing up to the first " + data.limit + " registered accounts; presence is not tracked.";
  }));
  document.getElementById("staffSubmitRequest").addEventListener("click", (event) => staffAction(event.currentTarget, "staffRequestStatus", async (status2) => {
    const field = document.getElementById("staffRequestMessage");
    await staffFetch("/.netlify/functions/staff-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: field.value })
    });
    field.value = "";
    status2.textContent = "Request saved for staff review.";
  }));
  document.getElementById("staffLoadRequests").addEventListener("click", (event) => staffAction(event.currentTarget, "staffRequestStatus", async (status2) => {
    const data = await staffFetch("/.netlify/functions/staff-requests");
    const list = document.getElementById("staffRequestList");
    list.replaceChildren();
    data.requests.forEach((request) => {
      const item = document.createElement("li");
      item.textContent = request.createdAt + " \u2014 " + request.authorName + ": " + request.message;
      list.appendChild(item);
    });
    status2.textContent = data.requests.length ? "Showing up to " + data.limit + " requests." : "No requests found.";
  }));
  function message(text) {
    status.textContent = text;
  }
  async function perform(action, onError) {
    buttons.forEach((button) => {
      button.disabled = true;
    });
    try {
      await action();
    } catch (error) {
      console.error("Online account operation failed:", error);
      if (onError) onError();
      message(error instanceof Error ? error.message : "Online account operation failed. Please try again.");
    } finally {
      buttons.forEach((button) => {
        button.disabled = !secureOrigin;
      });
      password.value = "";
      newPassword.value = "";
    }
  }
  document.getElementById("onlineSignIn").addEventListener("click", () => perform(async () => {
    const user = await login(email.value.trim(), password.value);
    showUser(user);
    message("Signed in to your online account. Your local game profile is separate.");
  }));
  document.getElementById("onlineSignUp").addEventListener("click", () => perform(async () => {
    await signup(email.value.trim(), password.value);
    message("If registration is available, check your email for a confirmation link.");
  }));
  document.getElementById("onlineRecover").addEventListener("click", () => perform(async () => {
    await requestPasswordRecovery(email.value.trim());
    message("If the address is registered, check your email for a recovery link.");
  }));
  document.getElementById("onlineSignOut").addEventListener("click", () => perform(async () => {
    await logout();
    showUser(null);
    message("Signed out of your online account.");
  }));
  document.getElementById("onlineSavePassword").addEventListener("click", () => perform(async () => {
    if (newPassword.value.length < 8) {
      message("Choose a password with at least 8 characters.");
      return;
    }
    if (!invitationToken && !passwordRecovery) {
      message("Open a valid invitation or password recovery link first.");
      return;
    }
    const user = invitationToken ? await acceptInvite(invitationToken, newPassword.value) : await updateUser({ password: newPassword.value });
    invitationToken = null;
    passwordRecovery = false;
    resetSection.hidden = true;
    showUser(user);
    message("Password saved. You are signed in to your online account.");
  }));
  if (!secureOrigin) {
    buttons.forEach((button) => {
      button.disabled = true;
    });
    showUser(null);
    message("Online sign-in requires the HTTPS Netlify site.");
  } else perform(async () => {
    const result = await handleAuthCallback();
    if (result && result.type === "invite" && result.token) {
      invitationToken = result.token;
      resetSection.hidden = false;
      message("Choose a password to accept your invitation.");
    } else if (result && result.type === "recovery") {
      passwordRecovery = true;
      resetSection.hidden = false;
      showUser(result.user);
      message("Choose a new password to complete recovery.");
    } else if (result) {
      showUser(result.user);
      message("Your online account link was processed.");
    } else {
      showUser(await getUser());
    }
  }, () => {
    showUser(null);
    document.getElementById("onlineAuthUser").textContent = "Online account could not be checked.";
    document.getElementById("onlineRole").textContent = "Unavailable";
    document.getElementById("profileOnlineRole").textContent = "Unavailable";
    document.getElementById("onlineStaffAccess").textContent = "Online staff access could not be checked. See the online account message above.";
  });
})();

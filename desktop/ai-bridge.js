// Draft Desk desktop app: the AI connections that need the main process.
//
// - "dd-ai:fetch": calls an AI provider for the page. Only the hosts listed in ai.js
//   (ALLOWED_HOSTS) are allowed, so the page cannot use this as a general proxy. Calls from
//   here carry no browser Origin, so CORS and Ollama's OLLAMA_ORIGINS do not apply.
// - Secrets (API keys, the OpenRouter sign-in key, ChatGPT tokens) are kept in a file in the
//   app's own folder, encrypted with the system keychain (Electron safeStorage) where the
//   system offers it. They are never in the page's storage or in backups.
// - Sign-in: OpenRouter (OAuth PKCE, loopback callback) and Sign in with ChatGPT (OpenAI's
//   open-source and locally hosted route: dynamic client registration, PKCE, loopback
//   callback on 127.0.0.1). Both open the student's own browser to sign in.
"use strict";

const { app, ipcMain, safeStorage, shell } = require("electron");
const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

let AI = null; // docs/draft-desk/js/ai.js, copied into web/ at build time
const SIGN_IN_TIMEOUT_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 5 * 60 * 1000;

// ChatGPT sign-in (https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
const OPENAI_AUTHORIZE = "https://auth.openai.com/api/accounts/authorize";
const OPENAI_TOKEN = "https://auth.openai.com/api/accounts/oauth/token";
const OPENAI_OIDC = "https://auth.openai.com/.well-known/openid-configuration";
const OPENAI_RESOURCE = "https://api.openai.com/v1";
const CHATGPT_SCOPES = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
const CHATGPT_PLAN_SCOPE = "chatgpt.tokens.use.direct";
const CHATGPT_PORT = 1455;
const CHATGPT_PATH = "/auth/callback";

// ------------------------------------------------------------------ secrets
function secretsFile() {
  return path.join(app.getPath("userData"), "ai-secrets.json");
}

function readSecrets() {
  try {
    const raw = JSON.parse(fs.readFileSync(secretsFile(), "utf8"));
    const out = {};
    for (const [name, v] of Object.entries(raw || {})) {
      try {
        if (v && v.enc && safeStorage.isEncryptionAvailable()) out[name] = JSON.parse(safeStorage.decryptString(Buffer.from(v.enc, "base64")));
        else if (v && "plain" in v) out[name] = v.plain;
      } catch (e) {
        /* an entry that cannot be read is dropped */
      }
    }
    return out;
  } catch (e) {
    return {};
  }
}

function writeSecrets(all) {
  const enc = safeStorage.isEncryptionAvailable();
  const raw = {};
  for (const [name, value] of Object.entries(all)) {
    if (value === undefined || value === null || value === "") continue;
    raw[name] = enc ? { enc: safeStorage.encryptString(JSON.stringify(value)).toString("base64") } : { plain: value };
  }
  fs.mkdirSync(path.dirname(secretsFile()), { recursive: true });
  const tmp = secretsFile() + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(raw), { mode: 0o600 });
  fs.renameSync(tmp, secretsFile());
}

function getSecret(name) {
  return readSecrets()[name];
}

function setSecret(name, value) {
  const all = readSecrets();
  if (value === undefined || value === null || value === "") delete all[name];
  else all[name] = value;
  writeSecrets(all);
}

const SECRET_NAMES = /^(key:(openai|anthropic|google|openrouter)|signin:openrouter)$/;

// ------------------------------------------------------------------ fetch
async function doFetch(req, ctrl = new AbortController(), notify) {
  const timer = notify ? null : setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(req.url, { method: req.method || "GET", headers: req.headers || {}, body: req.body, signal: ctrl.signal });
    if (notify) notify({headers:true,status:res.status});
    if (req.stream === "openai-sse" && res.ok) {
      const data=await AI.streamResponse(res.body,notify || (()=>{}));
      return {ok:true,status:res.status,data};
    }
    const text = await res.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch (e) {
      /* keep text */
    }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    const local = /localhost|127\.0\.0\.1/.test(req.url);
    return {
      ok: false,
      status: 0,
      data: { error: { message: e.name === "AbortError" ? "No answer after 5 minutes." : local ? "Could not reach Ollama on this computer. Is it running?" : "Could not connect. Check your internet connection." } },
    };
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ loopback sign-in
/* Start a one-off HTTP listener, open the sign-in page in the student's browser, and wait
   for the redirect. Resolves with the callback's query parameters. */
function loopbackSignIn({ port, pathName, redirectHost, buildUrl, expectState }) {
  return new Promise((resolve, reject) => {
    let done = false;
    const servers = [];
    const handler = (req, res) => {
      const url = new URL(req.url, "http://127.0.0.1");
      if (url.pathname !== pathName) {
        res.writeHead(404).end();
        return;
      }
      const q = Object.fromEntries(url.searchParams.entries());
      const good = !q.error && q.code && (!expectState || q.state === expectState);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        `<!DOCTYPE html><meta charset="utf-8"><title>Draft Desk</title><body style="font:16px system-ui;margin:3rem">` +
          (good ? "<h1>Signed in</h1><p>You can close this tab and go back to Draft Desk.</p>" : "<h1>Sign-in did not finish</h1><p>Go back to Draft Desk and try again.</p>") +
          "</body>"
      );
      finish(good ? null : new Error(q.error === "access_denied" ? "Sign-in was cancelled." : q.error ? "Sign-in failed: " + q.error : "Sign-in failed."), q);
    };
    const timer = setTimeout(() => finish(new Error("Sign-in timed out. Try again.")), SIGN_IN_TIMEOUT_MS);
    function finish(err, q) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      for (const s of servers) s.close();
      if (err) reject(err);
      else resolve(q);
    }
    // Listen on 127.0.0.1 (and on ::1 at the same port where it is free, because a browser
    // may send "localhost" to either). Nothing listens on the network.
    const listen = (p) => {
      const server = http.createServer(handler);
      server.once("error", (e) => {
        if (p !== 0 && e.code === "EADDRINUSE") listen(0);
        else finish(new Error("Could not start the sign-in listener: " + e.message));
      });
      server.listen(p, "127.0.0.1", async () => {
        servers.push(server);
        const actual = server.address().port;
        if (redirectHost === "localhost") {
          const v6 = http.createServer(handler);
          v6.once("error", () => {});
          v6.listen(actual, "::1", () => servers.push(v6));
        }
        try {
          const url = await buildUrl(`http://${redirectHost}:${actual}${pathName}`);
          await shell.openExternal(url);
        } catch (e) {
          finish(e);
        }
      });
    };
    listen(port);
  });
}

// ------------------------------------------------------------------ OpenRouter
async function openRouterSignIn() {
  const verifier = AI.randomString(48);
  const challenge = await AI.pkceChallenge(verifier);
  const state = AI.randomString(16);
  // OpenRouter accepts localhost callbacks on any port.
  const q = await loopbackSignIn({
    port: 0,
    pathName: "/callback",
    redirectHost: "localhost",
    expectState: state,
    buildUrl: (redirect) => AI.openRouterAuthUrl(redirect, challenge, state),
  });
  const res = await doFetch(AI.openRouterKeyExchange(q.code, verifier));
  if (!res.ok || !res.data || !res.data.key) throw new Error(AI.errorText("openrouter", res.status, res.data));
  setSecret("signin:openrouter", res.data.key);
  return { ok: true };
}

// ------------------------------------------------------------------ ChatGPT
function chatgptCreds() {
  return getSecret("signin:chatgpt") || null;
}

function hostId() {
  let id = getSecret("chatgpt:host");
  if (!id) {
    id = "urn:uuid:" + crypto.randomUUID();
    setSecret("chatgpt:host", id);
  }
  return id;
}

function saveTokens(prev, tok) {
  const creds = Object.assign({}, prev, {
    access_token: tok.access_token,
    refresh_token: tok.refresh_token || prev.refresh_token,
    expires_at: Date.now() + (Number(tok.expires_in) || 3600) * 1000,
    scopes: tok.scope ? String(tok.scope).split(/\s+/) : prev.scopes || [],
    saved_at: new Date().toISOString(),
  });
  setSecret("signin:chatgpt", creds);
  return creds;
}

async function postForm(url, fields) {
  return doFetch({ url, method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(fields).toString() });
}

async function chatgptSignIn() {
  const prev = chatgptCreds() || {};
  const ext = hostId();
  const verifier = AI.randomString(48);
  const challenge = await AI.pkceChallenge(verifier);
  const state = AI.randomString(16);
  const nonce = AI.randomString(16);
  let redirectUri = "";
  // OpenAI asks for 127.0.0.1 (not localhost); the port may change between sign-ins.
  const q = await loopbackSignIn({
    redirectHost: "127.0.0.1",
    port: CHATGPT_PORT,
    pathName: CHATGPT_PATH,
    expectState: state,
    buildUrl: (redirect) => {
      redirectUri = redirect;
      const p = new URLSearchParams({
        response_type: "code",
        client_id: prev.client_id || "dynamic_agent_client",
        redirect_uri: redirect,
        scope: CHATGPT_SCOPES,
        resource: OPENAI_RESOURCE,
        state,
        nonce,
        code_challenge: challenge,
        code_challenge_method: "S256",
        ext_agent_host_id: ext,
        agent_name_hint: "Draft Desk",
      });
      return OPENAI_AUTHORIZE + "?" + p.toString();
    },
  });
  const clientId = q.client_id || prev.client_id;
  if (!clientId || clientId === "dynamic_agent_client") throw new Error("OpenAI did not return a client id for Draft Desk.");
  const res = await postForm(OPENAI_TOKEN, {
    grant_type: "authorization_code",
    client_id: clientId,
    code: q.code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
    resource: OPENAI_RESOURCE,
  });
  if (!res.ok || !res.data || !res.data.access_token) throw new Error(AI.errorText("chatgpt", res.status, res.data));
  saveTokens({ client_id: clientId, ext_agent_host_id: ext, scopes: q.scope ? String(q.scope).split(/\s+/) : [] }, res.data);
  return chatgptStatus();
}

let refreshing = null;
async function chatgptAccessToken() {
  const creds = chatgptCreds();
  if (!creds || !creds.access_token) throw new Error("Sign in with ChatGPT first (Settings, How you use AI).");
  if (creds.expires_at && creds.expires_at - Date.now() > 120000) return creds.access_token;
  if (!creds.refresh_token) throw new Error("Your ChatGPT sign-in has expired. Sign in again in Settings.");
  // One refresh at a time: the refresh token rotates.
  if (!refreshing) {
    refreshing = (async () => {
      const res = await postForm(OPENAI_TOKEN, { grant_type: "refresh_token", client_id: creds.client_id, refresh_token: creds.refresh_token, resource: OPENAI_RESOURCE });
      if (!res.ok || !res.data || !res.data.access_token) {
        const e = res.data && res.data.error;
        const code = e && typeof e === "object" ? e.code || e.type : e;
        if (/invalid_grant|invalid_refresh_token|token_expired/.test(String(code))) {
          setSecret("signin:chatgpt", Object.assign({}, creds, { access_token: "", refresh_token: "" }));
          throw new Error("Your ChatGPT sign-in has ended. Sign in again in Settings.");
        }
        throw new Error(AI.errorText("chatgpt", res.status, res.data));
      }
      return saveTokens(creds, res.data).access_token;
    })().finally(() => (refreshing = null));
  }
  return refreshing;
}

function chatgptStatus() {
  const c = chatgptCreds();
  const signedIn = !!(c && c.access_token);
  const plan = signedIn && (c.scopes || []).includes(CHATGPT_PLAN_SCOPE);
  return { signedIn, plan, savedAt: c ? c.saved_at : "" };
}

async function chatgptSignOut() {
  const c = chatgptCreds();
  if (c && c.refresh_token) {
    try {
      const cfg = await doFetch({ url: OPENAI_OIDC, method: "GET" });
      const endpoint = cfg.ok && cfg.data && cfg.data.revocation_endpoint;
      if (endpoint) await postForm(endpoint, { token: c.refresh_token, token_type_hint: "refresh_token", client_id: c.client_id });
    } catch (e) {
      /* signing out locally still works */
    }
  }
  // Keep the issued client id, so the next sign-in reuses the registration.
  setSecret("signin:chatgpt", c && c.client_id ? { client_id: c.client_id, ext_agent_host_id: c.ext_agent_host_id } : null);
  return chatgptStatus();
}

// ------------------------------------------------------------------ wiring
function register(webRoot) {
  AI = require(path.join(webRoot, "draft-desk", "js", "ai.js"));

  const active=new Map();
  ipcMain.on("dd-ai:cancel",(e,id)=>active.get(e.sender.id+":"+id)?.abort());
  ipcMain.handle("dd-ai:logs",(_e,action,entry)=>{
    const dir=path.join(app.getPath("userData"),"logs");
    fs.mkdirSync(dir,{recursive:true});
    const file=path.join(dir,"draft-desk.log"), old=file+".1";
    if(action==="open") return shell.openPath(dir);
    if(action==="clear") for(const f of [file,old]) fs.rmSync(f,{force:true});
    if(action==="append") {
      if(fs.existsSync(file)&&fs.statSync(file).size>=256*1024) fs.renameSync(file,old);
      const row={at:new Date().toISOString(),version:app.getVersion()};
      for(const key of ["provider","tool","outcome","model","reason"]) {
        if(typeof entry[key]==="string" && /^[a-z0-9_.-]{1,40}$/i.test(entry[key])) row[key]=entry[key];
      }
      for(const key of ["http","section","total","words","elapsedMs","firstMs","lastMs","characters","checked"]) {
        if(Number.isSafeInteger(entry[key])) row[key]=entry[key];
      }
      fs.appendFileSync(file,JSON.stringify(row)+"\n","utf8");
      return;
    }
    return [old,file].map(f=>fs.existsSync(f)?fs.readFileSync(f,"utf8"):"").join("");
  });
  ipcMain.handle("dd-ai:fetch", async (_e, req, auth, id) => {
    if (!req || !AI.hostAllowed(req.url)) return { ok: false, status: 0, data: { error: { message: "Draft Desk only talks to the AI services it lists." } } };
    const r = Object.assign({}, req, { headers: Object.assign({}, req.headers) });
    const sender=_e.sender,key=sender.id+":"+id, ctrl=new AbortController();
    const abort=()=>ctrl.abort();
    const notify=id ? data=>{if(!sender.isDestroyed()) sender.send("dd-ai:progress",id,data);} : null;
    if(id) {
      active.set(key,ctrl);
      sender.once("destroyed",abort);
      sender.once("did-start-navigation",abort);
    }
    try {
      if (auth === "chatgpt") {
        if(new URL(req.url).origin!=="https://api.openai.com") throw Error("Invalid sign-in destination.");
        try {
          r.headers.Authorization = "Bearer " + (await chatgptAccessToken());
        } catch (e) {
          return { ok: false, status: 401, data: { error: { message: e.message } } };
        }
      }
      return await doFetch(r,ctrl,notify);
    } finally {
      if(id) {
        active.delete(key);
        sender.removeListener("destroyed",abort);
        sender.removeListener("did-start-navigation",abort);
      }
    }
  });

  ipcMain.handle("dd-secret:get", (_e, name) => (SECRET_NAMES.test(name) ? getSecret(name) || "" : ""));
  ipcMain.handle("dd-secret:set", (_e, name, value) => {
    if (!SECRET_NAMES.test(name)) return false;
    setSecret(name, typeof value === "string" ? value.trim() : "");
    return true;
  });
  ipcMain.handle("dd-secret:encrypted", () => safeStorage.isEncryptionAvailable());

  ipcMain.handle("dd-openrouter:signin", async () => {
    try {
      return await openRouterSignIn();
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle("dd-chatgpt:status", () => chatgptStatus());
  ipcMain.handle("dd-chatgpt:signin", async () => {
    try {
      return Object.assign({ ok: true }, await chatgptSignIn());
    } catch (e) {
      return Object.assign({ ok: false, error: e.message }, chatgptStatus());
    }
  });
  ipcMain.handle("dd-chatgpt:signout", () => chatgptSignOut());
}

module.exports = { register };

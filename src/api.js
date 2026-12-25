// GAS API 共通ヘルパー（App.js / TabletView.js / AuthGate.js 共有）
export const GAS_URL = "https://script.google.com/macros/s/AKfycbzpCyqWlsaU_2LaO6DckKYoLq4WolHUHvxsCmzW3uHvyzpU2wF6pRae65WihjNEuOcI/exec";

// 合言葉の保存場所。「記憶する」なら localStorage、しないなら sessionStorage（ブラウザを閉じると消える）
const STORE_KEY = "coneCoverAuth";
export const AUTH_EVENT = "cone-cover-auth-needed";

let saved = null;     // { key, role }
let loadedOnce = false; // この画面で一度でもデータを読めたか

function readStore(storage) {
  try { return JSON.parse(storage.getItem(STORE_KEY)); } catch (e) { return null; }
}
export function getAuth() {
  if (!saved) saved = readStore(window.sessionStorage) || readStore(window.localStorage);
  return saved;
}
export function setAuth(auth, remember) {
  clearAuth();
  saved = auth;
  try { (remember ? window.localStorage : window.sessionStorage).setItem(STORE_KEY, JSON.stringify(auth)); } catch (e) { /* 保存できなくても、この画面では使える */ }
}
export function clearAuth() {
  saved = null;
  try { window.localStorage.removeItem(STORE_KEY); window.sessionStorage.removeItem(STORE_KEY); } catch (e) { /* 何もしない */ }
}
export function hasLoaded() { return loadedOnce; }

// 合言葉はURLに残らないよう、読み込みもPOSTの本文で送る
async function call(action, payload, key) {
  const res = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action, payload, key }) });
  const json = await res.json();
  if (json.status !== "ok") {
    const err = new Error(json.message);
    err.code = json.code;
    throw err;
  }
  return json;
}

async function callWithAuth(action, payload) {
  const auth = getAuth();
  try {
    return await call(action, payload, auth ? auth.key : "");
  } catch (e) {
    if (e.code === "auth") window.dispatchEvent(new Event(AUTH_EVENT));
    throw e;
  }
}

// 合言葉を確認する。戻り値: { required, role }
export async function checkKey(key) {
  return (await call("auth", null, key)).data;
}

export async function gasGet(type) {
  const json = await callWithAuth("read", { type });
  loadedOnce = true;
  return json.data;
}

export async function gasPost(action, payload) {
  return callWithAuth(action, payload);
}

import { useState, useEffect, useCallback } from "react";
import { AUTH_EVENT, checkKey, clearAuth, getAuth, hasLoaded, setAuth } from "./api";

const NAVY = "#1a237e";

// 合言葉が確認できるまで中の画面を出さない。
// screen: "admin"=管理画面 / "worker"=タブレット（管理者用の合言葉でも入れる）
export default function AuthGate({ screen, title, children }) {
  const isAdmin = screen === "admin";
  const canEnter = useCallback(role => role === "admin" || (!isAdmin && role === "worker"), [isAdmin]);

  // state: "checking"=確認中 / "offline"=通信失敗 / "login"=入力待ち / "ok"=表示
  const [state, setState] = useState(() => {
    const auth = getAuth();
    if (!auth) return "checking";
    return canEnter(auth.role) ? "ok" : "login";
  });
  const [opened, setOpened] = useState(state === "ok"); // 中の画面を一度でも出したか
  const [round, setRound] = useState(0);
  const [pass, setPass] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 端末に合言葉がないとき：GAS側で合言葉が未設定なら、そのまま表示する
  const checkRequired = useCallback(async () => {
    setState("checking");
    try {
      const r = await checkKey("");
      if (r.required) setState("login");
      else { setOpened(true); setState("ok"); }
    } catch (e) {
      setState(e.code === "auth" ? "login" : "offline");
    }
  }, []);

  useEffect(() => { if (!getAuth()) checkRequired(); }, [checkRequired]);

  // 使用中に合言葉が通らなくなったとき（変更されたときなど）
  useEffect(() => {
    const onNeeded = () => {
      // 同時に複数の通信が断られても、最初の1回で出した案内を消さない
      if (getAuth()) setError("合言葉が変更されています。新しい合言葉を入力してください。");
      clearAuth();
      setState("login");
    };
    window.addEventListener(AUTH_EVENT, onNeeded);
    return () => window.removeEventListener(AUTH_EVENT, onNeeded);
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!pass.trim()) { setError("合言葉を入力してください。"); return; }
    setBusy(true); setError("");
    try {
      const r = await checkKey(pass);
      if (!canEnter(r.role)) {
        setError("これは作業者用の合言葉です。管理者用を入力してください。");
        return;
      }
      setAuth({ key: pass, role: r.role }, isAdmin ? remember : true);
      setPass("");
      // まだ何も読み込めていなければ、中の画面を読み込みからやり直す。読めていれば入力途中の内容を残す
      if (!hasLoaded()) setRound(n => n + 1);
      setOpened(true); setState("ok");
    } catch (err) {
      setError(err.code === "auth" ? "合言葉が違います。もう一度入力してください。" : "通信できませんでした。電波を確認して、もう一度押してください。");
    } finally {
      setBusy(false);
    }
  }

  const button = { width: "100%", minHeight: 50, marginTop: 14, border: "none", borderRadius: 8, background: NAVY, color: "#fff", fontSize: 16, fontWeight: 700, cursor: "pointer" };
  const note = { fontSize: 12, color: "#6b7280", lineHeight: 1.7, marginTop: 14 };

  return (
    <>
      {opened && <div key={round} style={{ display: state === "ok" ? "block" : "none" }}>{children}</div>}
      {state !== "ok" && (
        <div style={{ minHeight: "100vh", background: "#f5f6fa", fontFamily: "'Hiragino Sans','Yu Gothic UI','Meiryo',sans-serif", padding: "10vh 16px 40px", boxSizing: "border-box" }}>
          <div style={{ maxWidth: 380, margin: "0 auto", background: "#fff", border: "1px solid #e3e6f2", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ background: NAVY, color: "#fff", padding: "14px 18px", fontWeight: 700, fontSize: 16 }}>{title}</div>
            <div style={{ padding: 20 }}>
              {state === "checking" && <div style={{ fontSize: 14, color: "#3b4256" }}>確認中...</div>}
              {state === "offline" && (<>
                <div role="alert" style={{ fontSize: 14, color: "#c62828", fontWeight: 700 }}>通信できませんでした。</div>
                <button type="button" onClick={checkRequired} style={button}>もう一度つなぐ</button>
              </>)}
              {state === "login" && (
                <form onSubmit={submit}>
                  <label htmlFor="cc-pass" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#3b4256", marginBottom: 6 }}>
                    {isAdmin ? "管理者用の合言葉" : "作業者用の合言葉"}
                  </label>
                  <input id="cc-pass" type="password" value={pass} onChange={e => setPass(e.target.value)}
                    autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    style={{ width: "100%", minHeight: 48, padding: "8px 12px", fontSize: 16, border: "1px solid " + (error ? "#c62828" : "#c5cae9"), borderRadius: 8, boxSizing: "border-box" }} />
                  {error && <div role="alert" style={{ color: "#c62828", fontSize: 13, fontWeight: 700, marginTop: 8 }}>{error}</div>}
                  <button type="submit" disabled={busy} style={{ ...button, opacity: busy ? 0.6 : 1 }}>
                    {busy ? "確認中..." : isAdmin ? "ログイン" : "はじめる"}
                  </button>
                  {isAdmin ? (
                    <div style={note}>
                      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#3b4256", minHeight: 32 }}>
                        <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} style={{ width: 18, height: 18 }} />この端末で記憶する
                      </label>
                      共用のPCではチェックを外してください。
                    </div>
                  ) : (
                    <div style={note}>この端末では次回から入力不要です。<br />わからないときは管理者に聞いてください。</div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

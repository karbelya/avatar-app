import { useState } from "react";
import { supabase } from "./supabase";
import { C, font, input, primary, chip } from "./theme";

const tr = (m) => {
  const s = (m || "").toLowerCase();
  if (s.includes("invalid login")) return "E-posta ya da şifre hatalı.";
  if (s.includes("already registered")) return "Bu e-posta zaten kayıtlı. Giriş yapmayı dene.";
  if (s.includes("at least 6")) return "Şifre en az 6 karakter olmalı.";
  if (s.includes("valid email") || s.includes("invalid email")) return "Geçerli bir e-posta yaz.";
  if (s.includes("not confirmed")) return "E-posta henüz onaylanmamış.";
  if (s.includes("rate limit")) return "Çok fazla deneme. Biraz bekleyip tekrar dene.";
  return m;
};

export default function Login() {
  const [mode, setMode] = useState("giris");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) { setMsg("E-posta ve şifre yaz."); return; }
    setBusy(true); setMsg("");
    const fn = mode === "giris"
      ? supabase.auth.signInWithPassword({ email: email.trim(), password })
      : supabase.auth.signUp({ email: email.trim(), password });
    const { error } = await fn;
    setBusy(false);
    if (error) setMsg(tr(error.message));
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: C.paper, display: "flex",
      alignItems: "center", justifyContent: "center", fontFamily: font, overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 360, padding: 24, display: "grid", gap: 14 }}>
        <div>
          <div style={{ fontSize: 28, fontWeight: 700, color: C.ink, letterSpacing: -0.5 }}>Digital Wardrobe</div>
          <div style={{ color: C.taupe, marginTop: 4 }}>
            {mode === "giris" ? "Tekrar hoş geldin." : "Kendi stil dünyanı kur."}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button style={chip(mode === "giris")} onClick={() => { setMode("giris"); setMsg(""); }}>Giriş yap</button>
          <button style={chip(mode === "kayit")} onClick={() => { setMode("kayit"); setMsg(""); }}>Hesap oluştur</button>
        </div>

        <input style={input} type="email" placeholder="E-posta" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />

        <div style={{ position: "relative" }}>
          <input style={{ ...input, paddingRight: 64 }} type={show ? "text" : "password"}
            placeholder="Şifre (en az 6 karakter)" autoComplete={mode === "giris" ? "current-password" : "new-password"}
            value={password} onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
          <button onClick={() => setShow(!show)}
            style={{ position: "absolute", right: 8, top: 8, border: "none", background: "none",
              color: C.taupe, fontSize: 13, padding: 6, fontFamily: font }}>
            {show ? "Gizle" : "Göster"}
          </button>
        </div>

        {msg && <div style={{ fontSize: 13, color: "#b4572b" }}>{msg}</div>}

        <button style={{ ...primary, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
          {busy ? "Bekle..." : mode === "giris" ? "Giriş yap" : "Hesap oluştur"}
        </button>

        <div style={{ fontSize: 11, color: C.taupe, textAlign: "center" }}>
          Fotoğrafların yalnızca sana aittir.
        </div>
      </div>
    </div>
  );
}

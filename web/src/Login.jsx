import { useState } from "react";
import { supabase } from "./supabase";

const box = {
  width: "100vw", height: "100vh", background: "#1a1a1a", color: "#fff",
  display: "flex", alignItems: "center", justifyContent: "center",
  fontFamily: "sans-serif",
};
const input = {
  padding: 12, borderRadius: 10, border: "none", fontSize: 16, width: "100%",
  boxSizing: "border-box",
};
const btn = {
  padding: 12, borderRadius: 10, border: "none", fontSize: 16,
  background: "#4da3ff", color: "#fff",
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMsg(error ? error.message : "");
  };
  const signUp = async () => {
    const { error } = await supabase.auth.signUp({ email, password });
    setMsg(error ? error.message : "Kayıt oldu, giriş yapılıyor...");
  };

  return (
    <div style={box}>
      <div style={{ width: 300, display: "grid", gap: 10 }}>
        <h2 style={{ margin: 0 }}>Giriş</h2>
        <input style={input} type="email" placeholder="E-posta" value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <input style={input} type="password" placeholder="Şifre (en az 6 karakter)" value={password}
          onChange={(e) => setPassword(e.target.value)} />
        <button style={btn} onClick={signIn}>Giriş yap</button>
        <button style={{ ...btn, background: "#444" }} onClick={signUp}>Kayıt ol</button>
        {msg && <div style={{ color: "#ffb4b4" }}>{msg}</div>}
      </div>
    </div>
  );
}

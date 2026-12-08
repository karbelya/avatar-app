import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Login from "./Login";
import Studio from "./Studio";
import Wardrobe from "./Wardrobe";
import { C, font, primary } from "./theme";

const TABS = [
  { id: "akis", label: "Akış" },
  { id: "gardirop", label: "Gardırop" },
  { id: "avatar", label: "Avatar" },
  { id: "profil", label: "Profil" },
];

export default function App() {
  const [session, setSession] = useState(undefined);
  const [tab, setTab] = useState("gardirop");
  const [apply, setApply] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === undefined) return null;
  if (!session) return <Login />;
  const user = session.user;

  const tryOutfit = (o) => { setApply({ ...o }); setTab("avatar"); };

  return (
    <div style={{ position: "fixed", inset: 0, background: C.paper, display: "flex", flexDirection: "column", fontFamily: font }}>
      <div style={{ flex: 1, minHeight: 0, position: "relative", overflowY: tab === "avatar" ? "hidden" : "auto" }}>
        {tab === "avatar" && <Studio user={user} apply={apply} />}
        {tab === "gardirop" && <div style={{ padding: 16 }}><Wardrobe user={user} onTry={tryOutfit} /></div>}
        {tab === "akis" && (
          <div style={{ padding: 16, color: C.ink }}>
            <h2 style={{ margin: 0, fontWeight: 600 }}>Akış</h2>
            <p style={{ color: C.taupe }}>Bu ekran sırada.</p>
          </div>
        )}
        {tab === "profil" && (
          <div style={{ padding: 16, color: C.ink, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontWeight: 600 }}>Profil</h2>
            <div style={{ color: C.taupe }}>{user.email}</div>
            <button style={primary} onClick={() => supabase.auth.signOut()}>Çıkış yap</button>
          </div>
        )}
      </div>
      <div style={{ display: "flex", borderTop: `1px solid ${C.line}`, background: C.paper, paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex: 1, padding: "14px 0", border: "none", background: "none", fontFamily: font, fontSize: 12,
              color: tab === t.id ? C.ink : C.taupe, fontWeight: tab === t.id ? 700 : 400,
              borderTop: tab === t.id ? `2px solid ${C.ink}` : "2px solid transparent" }}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

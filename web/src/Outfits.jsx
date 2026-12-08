import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { C, font, CATS, SLOT_Y, chip, input, primary, ghost } from "./theme";
import { signedMap } from "./signed";

export default function Outfits({ user, onTry }) {
  const [list, setList] = useState([]);
  const [urls, setUrls] = useState({});
  const [building, setBuilding] = useState(false);
  const [pieces, setPieces] = useState([]);
  const [sel, setSel] = useState({});
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  const pathsOf = (o) => Object.values((o.data && o.data.items) || {}).map((v) => v.path);

  const load = async () => {
    const { data } = await supabase.from("outfits").select("id,name,data").order("created_at", { ascending: false });
    setList(data || []);
    setUrls((u) => u);
    const m = await signedMap(supabase, (data || []).flatMap(pathsOf));
    setUrls((u) => ({ ...u, ...m }));
  };
  useEffect(() => { load(); }, []);

  const startBuild = async () => {
    setBuilding(true); setSel({}); setName(""); setMsg("");
    const { data } = await supabase.from("wardrobe_items").select("*").order("created_at", { ascending: false });
    setPieces(data || []);
    const m = await signedMap(supabase, (data || []).map((d) => d.image_path));
    setUrls((u) => ({ ...u, ...m }));
  };

  const toggle = (cat, it) => setSel((p) => {
    const n = { ...p };
    if (n[cat] && n[cat].id === it.id) { delete n[cat]; return n; }
    n[cat] = it;
    if (cat === "elbise") { delete n.ust; delete n.alt; }
    if (cat === "ust" || cat === "alt") delete n.elbise;
    return n;
  });

  const save = async () => {
    const keys = Object.keys(sel);
    if (!keys.length) { setMsg("Önce parça seç."); return; }
    const items = {};
    keys.forEach((k) => { items[k] = { path: sel[k].image_path, y: SLOT_Y[k], scale: 1 }; });
    const { error } = await supabase.from("outfits").insert({
      user_id: user.id, name: name.trim() || "Kombin", data: { items },
    });
    if (error) { setMsg("Hata: " + error.message); return; }
    setBuilding(false); load();
  };

  const del = async (o) => {
    if (!window.confirm((o.name || "Kombin") + " silinsin mi?")) return;
    await supabase.from("outfits").delete().eq("id", o.id);
    load();
  };

  if (building) {
    return (
      <div style={{ fontFamily: font, display: "grid", gap: 14 }}>
        <input style={input} placeholder="Kombin adı (ör. Şehirde bir gün)" value={name} onChange={(e) => setName(e.target.value)} />
        {pieces.length === 0 && <div style={{ color: C.taupe }}>Önce Parçalar bölümüne kıyafet ekle.</div>}
        {CATS.map((c) => {
          const opts = pieces.filter((p) => p.category === c.id);
          if (!opts.length) return null;
          return (
            <div key={c.id}>
              <div style={{ fontSize: 13, color: C.taupe, marginBottom: 6 }}>{c.label}</div>
              <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
                {opts.map((it) => {
                  const on = sel[c.id] && sel[c.id].id === it.id;
                  return (
                    <div key={it.id} onClick={() => toggle(c.id, it)}
                      style={{ flex: "0 0 84px", height: 108, borderRadius: 12, overflow: "hidden", background: C.cream,
                        outline: on ? `3px solid ${C.ink}` : "3px solid transparent" }}>
                      {urls[it.image_path] && <img src={urls[it.image_path]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        {msg && <div style={{ fontSize: 13, color: "#b4572b" }}>{msg}</div>}
        <button style={primary} onClick={save}>Kombini kaydet</button>
        <button style={ghost} onClick={() => setBuilding(false)}>Vazgeç</button>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: font }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ color: C.taupe, fontSize: 13 }}>{list.length} kombin</span>
        <button style={{ ...chip(true), padding: "10px 16px" }} onClick={startBuild}>+ Yeni kombin</button>
      </div>
      {list.length === 0 && (
        <div style={{ background: C.cream, borderRadius: 16, padding: 24, textAlign: "center", color: C.ink }}>
          <b>Henüz kombin yok.</b>
          <div style={{ fontSize: 13, color: C.taupe, marginTop: 6 }}>Gardırobundan parçaları bir araya getir.</div>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
        {list.map((o) => {
          const ps = pathsOf(o).slice(0, 4);
          return (
            <div key={o.id}>
              <div style={{ background: C.cream, borderRadius: 16, aspectRatio: "3 / 4", overflow: "hidden",
                display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
                {ps.map((p) => (
                  <div key={p} style={{ overflow: "hidden" }}>
                    {urls[p] && <img src={urls[p]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 14, margin: "6px 0", color: C.ink }}>{o.name}</div>
              <div style={{ display: "flex", gap: 6 }}>
                <button style={{ ...chip(true), flex: 1 }} onClick={() => onTry(o)}>Avatarda dene</button>
                <button style={{ ...chip(false), padding: "8px 12px" }} onClick={() => del(o)}>✕</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

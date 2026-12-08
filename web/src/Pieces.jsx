import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { C, font, CATS, chip, input, primary, ghost } from "./theme";
import { signedMap } from "./signed";

export default function Pieces({ user }) {
  const [items, setItems] = useState([]);
  const [urls, setUrls] = useState({});
  const [filter, setFilter] = useState("hepsi");
  const [adding, setAdding] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [name, setName] = useState("");
  const [cat, setCat] = useState("ust");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const { data } = await supabase.from("wardrobe_items").select("*").order("created_at", { ascending: false });
    setItems(data || []);
    setUrls(await signedMap(supabase, (data || []).map((d) => d.image_path)));
  };
  useEffect(() => { load(); }, []);

  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    if (!file) { setMsg("Önce bir fotoğraf seç."); return; }
    setMsg("Kaydediliyor...");
    const path = `${user.id}/${crypto.randomUUID()}`;
    const up = await supabase.storage.from("wardrobe").upload(path, file, { contentType: file.type || "image/jpeg" });
    if (up.error) { setMsg("Hata: " + up.error.message); return; }
    const ins = await supabase.from("wardrobe_items").insert({
      user_id: user.id, category: cat, image_path: path, name: name.trim() || "Parça",
    });
    if (ins.error) { setMsg("Hata: " + ins.error.message); return; }
    setAdding(false); setFile(null); setPreview(""); setName(""); setMsg(""); load();
  };

  const del = async (it) => {
    if (!window.confirm((it.name || "Parça") + " gardırobundan silinsin mi?")) return;
    await supabase.from("wardrobe_items").delete().eq("id", it.id);
    load();
  };

  const shown = items.filter((i) => filter === "hepsi" || i.category === filter);
  const label = (id) => (CATS.find((c) => c.id === id) || {}).label || id;

  return (
    <div style={{ fontFamily: font }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ color: C.taupe, fontSize: 13 }}>{items.length} parça</span>
        <button style={{ ...chip(true), padding: "10px 16px" }} onClick={() => setAdding(!adding)}>
          {adding ? "Vazgeç" : "+ Parça ekle"}
        </button>
      </div>

      {adding && (
        <div style={{ background: "#fff", borderRadius: 16, padding: 14, display: "grid", gap: 10, marginBottom: 14, border: `1px solid ${C.line}` }}>
          <label style={{ background: C.cream, borderRadius: 12, height: 160, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", color: C.taupe }}>
            {preview ? <img src={preview} style={{ height: "100%", objectFit: "contain" }} /> : "Fotoğraf seç"}
            <input type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
          </label>
          <input style={input} placeholder="Parça adı (ör. Yün blazer)" value={name} onChange={(e) => setName(e.target.value)} />
          <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
            {CATS.map((c) => (
              <button key={c.id} style={chip(cat === c.id)} onClick={() => setCat(c.id)}>{c.label}</button>
            ))}
          </div>
          <button style={primary} onClick={save}>Gardırobuma ekle</button>
          {msg && <div style={{ fontSize: 13, color: "#b4572b" }}>{msg}</div>}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 14 }}>
        <button style={chip(filter === "hepsi")} onClick={() => setFilter("hepsi")}>Tümü</button>
        {CATS.map((c) => (
          <button key={c.id} style={chip(filter === c.id)} onClick={() => setFilter(c.id)}>{c.label}</button>
        ))}
      </div>

      {shown.length === 0 && (
        <div style={{ background: C.cream, borderRadius: 16, padding: 24, textAlign: "center", color: C.ink }}>
          <b>Bir parçayla başla.</b>
          <div style={{ fontSize: 13, color: C.taupe, marginTop: 6 }}>Kıyafetinin fotoğrafını ekle, kategorisini seç.</div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
        {shown.map((it) => (
          <div key={it.id}>
            <div style={{ position: "relative", background: C.cream, borderRadius: 16, aspectRatio: "3 / 4", overflow: "hidden" }}>
              {urls[it.image_path] && <img src={urls[it.image_path]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              <button onClick={() => del(it)} style={{ position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: 14, border: "none", background: "rgba(255,255,255,0.9)" }}>✕</button>
            </div>
            <div style={{ fontSize: 14, marginTop: 6, color: C.ink }}>{it.name || "Parça"}</div>
            <div style={{ fontSize: 11, color: C.taupe }}>{label(it.category)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

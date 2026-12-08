import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { Environment, useGLTF, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { supabase } from "./supabase";

const SKINS = ["#ffffff", "#ffe9d6", "#f3c9a5", "#d9a47a", "#a8734f"];

const SLOTS = {
  ust: { label: "Üst", geo: [0.2, 0.19, 0.55], y: 1.25, clears: ["elbise"] },
  alt: { label: "Alt", geo: [0.2, 0.14, 0.8], y: 0.65, clears: ["elbise"] },
  elbise: { label: "Elbise", geo: [0.2, 0.3, 1.1], y: 0.95, clears: ["ust", "alt"] },
  ayakkabi: { label: "Ayakkabı", geo: [0.13, 0.13, 0.15], y: 0.08, clears: [] },
};

const VIEWS = [
  { label: "Ön", angle: 0 },
  { label: "Sağ", angle: 90 },
  { label: "Arka", angle: 180 },
  { label: "Sol", angle: 270 },
];

const DEFAULT_BODY = { boy: 1, genislik: 1 };

const loadTex = (src) =>
  new Promise((res) =>
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      res(t);
    })
  );

function Avatar({ skin }) {
  const { scene } = useGLTF("/models/avatar.glb");
  useEffect(() => {
    const meshes = [];
    scene.traverse((o) => {
      if (o.isMesh && o.material) {
        if (!o.userData.cloned) {
          o.material = o.material.clone();
          o.userData.cloned = true;
        }
        meshes.push(o);
      }
    });
    const skinMeshes = meshes.filter((m) => /body|skin/i.test(m.material.name));
    (skinMeshes.length ? skinMeshes : meshes).forEach((m) => {
      if (m.material.color) m.material.color.set(skin);
    });
  }, [scene, skin]);
  return <primitive object={scene} />;
}

function Garment({ slot, item }) {
  if (!item) return null;
  const [rt, rb, h] = SLOTS[slot].geo;
  const s = item.scale;
  const xs = slot === "ayakkabi" ? [-0.1, 0.1] : [0];
  return xs.map((x) => (
    <mesh key={x} position={[x, item.y, 0]} scale={[s, 1, s]}>
      <cylinderGeometry args={[rt, rb, h, 48, 1, true]} />
      <meshStandardMaterial map={item.tex} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  ));
}

function Fit({ target }) {
  const { camera } = useThree();
  const done = useRef(false);
  useFrame(() => {
    if (done.current || !target.current) return;
    const box = new THREE.Box3().setFromObject(target.current);
    if (box.isEmpty()) return;
    const h = box.max.y - box.min.y;
    const c = box.getCenter(new THREE.Vector3());
    const fov = (camera.fov * Math.PI) / 180;
    const dist = (h * 0.68) / Math.tan(fov / 2);
    camera.position.set(0, c.y, dist);
    camera.lookAt(0, c.y - h * 0.04, 0);
    done.current = true;
  });
  return null;
}

const btn = {
  padding: "8px 12px", borderRadius: 10, border: "none",
  background: "#fff", color: "#111", fontSize: 14,
};

export default function Studio({ user, apply }) {
  const [skin, setSkin] = useState(SKINS[1]);
  const [items, setItems] = useState({});
  const [active, setActive] = useState("ust");
  const [angle, setAngle] = useState(0);
  const [body, setBody] = useState(DEFAULT_BODY);
  const [loaded, setLoaded] = useState(false);
  const [outfits, setOutfits] = useState([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const avatarRef = useRef();
  const drag = useRef(null);

  // Avatar profilini yükle
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("avatar_profiles").select("data").eq("user_id", user.id).maybeSingle();
      if (data && data.data) {
        if (data.data.skin) setSkin(data.data.skin);
        if (data.data.body) setBody({ ...DEFAULT_BODY, ...data.data.body });
      }
      setLoaded(true);
    })();
    loadOutfits();
  }, [user.id]);

  // Ten ve ölçüleri otomatik kaydet
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(async () => {
      const { error } = await supabase.from("avatar_profiles").upsert({
        user_id: user.id, data: { skin, body }, updated_at: new Date().toISOString(),
      });
      if (error) setMsg("Profil kaydedilemedi: " + error.message);
    }, 800);
    return () => clearTimeout(t);
  }, [skin, body, loaded]);

  useEffect(() => { if (apply && loaded) applyOutfit(apply); }, [apply, loaded]);

  const loadOutfits = async () => {
    const { data } = await supabase
      .from("outfits").select("id,name,data").order("created_at", { ascending: false });
    setOutfits(data || []);
  };

  const saveOutfit = async () => {
    const slots = Object.keys(items);
    if (!slots.length) { setMsg("Önce bir parça giydir."); return; }
    setMsg("Kaydediliyor...");
    try {
      const out = {};
      for (const k of slots) {
        const it = items[k];
        let path = it.path;
        if (!path) {
          path = `${user.id}/${crypto.randomUUID()}`;
          const { error } = await supabase.storage.from("wardrobe")
            .upload(path, it.file, { contentType: it.file.type || "image/jpeg" });
          if (error) throw error;
        }
        out[k] = { path, y: it.y, scale: it.scale };
      }
      const { error } = await supabase.from("outfits").insert({
        user_id: user.id, name: name.trim() || "Kombin", data: { items: out, skin, body },
      });
      if (error) throw error;
      setName(""); setMsg("Kaydedildi ✓"); loadOutfits();
    } catch (e) { setMsg("Hata: " + e.message); }
  };

  const applyOutfit = async (o) => {
    setMsg("Yükleniyor...");
    try {
      const next = {};
      for (const [k, v] of Object.entries((o.data && o.data.items) || {})) {
        if (!SLOTS[k]) continue;
        const { data: blob, error } = await supabase.storage.from("wardrobe").download(v.path);
        if (error) throw error;
        const tex = await loadTex(URL.createObjectURL(blob));
        next[k] = { tex, y: v.y, scale: v.scale, file: blob, path: v.path };
      }
      setItems(next);
      if (o.data.skin) setSkin(o.data.skin);
      if (o.data.body) setBody({ ...DEFAULT_BODY, ...o.data.body });
      setMsg("");
    } catch (e) { setMsg("Hata: " + e.message); }
  };

  const deleteOutfit = async (o) => {
    const { error } = await supabase.from("outfits").delete().eq("id", o.id);
    if (error) setMsg("Hata: " + error.message); else loadOutfits();
  };

  const onFile = (slot) => async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const tex = await loadTex(URL.createObjectURL(f));
    setItems((p) => {
      const n = { ...p };
      SLOTS[slot].clears.forEach((c) => delete n[c]);
      n[slot] = { tex, y: SLOTS[slot].y, scale: 1, file: f };
      return n;
    });
    setActive(slot);
  };
  const update = (slot, k, v) =>
    setItems((p) => ({ ...p, [slot]: { ...p[slot], [k]: v } }));
  const remove = (slot) =>
    setItems((p) => { const n = { ...p }; delete n[slot]; return n; });

  const cur = items[active];
  const nearest = VIEWS.find((v) => v.angle === angle);

  const down = (e) => {
    if (["INPUT", "BUTTON", "LABEL"].includes(e.target.tagName)) return;
    if (e.target.closest("[data-panel]")) return;
    drag.current = e.clientX;
  };
  const move = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = e.clientX;
    setAngle((a) => (((Math.round(a + dx * 0.5)) % 360) + 360) % 360);
  };
  const up = () => { drag.current = null; };

  return (
    <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
      style={{ position: "absolute", inset: 0, background: "#1a1a1a", touchAction: "none", overflow: "hidden" }}>
      <Canvas style={{ position: "absolute", inset: 0 }} camera={{ position: [0, 1, 4], fov: 40 }}>
        <Environment preset="studio" />
        <group rotation-y={(angle * Math.PI) / 180} scale={[body.genislik, body.boy, body.genislik]}>
          <group ref={avatarRef}>
            <Suspense fallback={null}>
              <Avatar skin={skin} />
            </Suspense>
          </group>
          {Object.keys(SLOTS).map((k) => (
            <Garment key={k} slot={k} item={items[k]} />
          ))}
        </group>
        <ContactShadows opacity={0.5} blur={2} position={[0, 0, 0]} />
        <Fit target={avatarRef} />
      </Canvas>

      <div style={{ position: "absolute", zIndex: 1, top: 12, left: 12, color: "#fff", fontFamily: "sans-serif", maxWidth: "58%" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span>Ten:</span>
          {SKINS.map((c) => (
            <button key={c} onClick={() => setSkin(c)}
              style={{ width: 32, height: 32, borderRadius: 16, background: c,
                border: c === skin ? "3px solid #fff" : "3px solid transparent" }} />
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          {Object.keys(SLOTS).map((k) => (
            <label key={k} style={{ ...btn, outline: active === k ? "3px solid #4da3ff" : "none" }}
              onClick={() => setActive(k)}>
              {SLOTS[k].label}{items[k] ? " ✓" : ""} · yükle
              <input type="file" accept="image/*" onChange={onFile(k)} style={{ display: "none" }} />
            </label>
          ))}
        </div>
        {cur && (
          <div style={{ marginTop: 10, display: "grid", gap: 6, maxWidth: 280 }}>
            <b>{SLOTS[active].label} ayarı</b>
            <label>Yükseklik <input type="range" min="0" max="1.7" step="0.01" value={cur.y} onChange={(e) => update(active, "y", +e.target.value)} /></label>
            <label>Genişlik <input type="range" min="0.5" max="1.8" step="0.01" value={cur.scale} onChange={(e) => update(active, "scale", +e.target.value)} /></label>
            <button style={btn} onClick={() => remove(active)}>Çıkar</button>
          </div>
        )}
      </div>

      <div data-panel="1" style={{ position: "absolute", zIndex: 2, top: 12, right: 12, width: 230,
        color: "#fff", fontFamily: "sans-serif", background: "rgba(0,0,0,0.55)",
        borderRadius: 12, padding: 12, display: "grid", gap: 8, touchAction: "pan-y" }}>
        <b>Kombinlerim</b>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kombin adı"
          style={{ padding: 8, borderRadius: 8, border: "none", fontSize: 14 }} />
        <button style={btn} onClick={saveOutfit}>Kombini kaydet</button>
        {msg && <div style={{ fontSize: 12, color: "#ffd9a0" }}>{msg}</div>}
        <div style={{ maxHeight: 180, overflowY: "auto", display: "grid", gap: 6 }}>
          {outfits.length === 0 && <span style={{ fontSize: 12, opacity: 0.7 }}>Henüz kayıtlı kombin yok.</span>}
          {outfits.map((o) => (
            <div key={o.id} style={{ display: "flex", gap: 6 }}>
              <button style={{ ...btn, flex: 1, textAlign: "left" }} onClick={() => applyOutfit(o)}>{o.name}</button>
              <button style={{ ...btn, padding: "8px 10px" }} onClick={() => deleteOutfit(o)}>✕</button>
            </div>
          ))}
        </div>
        <button style={{ ...btn, background: "#444", color: "#fff" }} onClick={() => supabase.auth.signOut()}>Çıkış</button>
      </div>

      <div style={{ position: "absolute", zIndex: 1, left: 12, right: 12, bottom: 12,
        color: "#fff", fontFamily: "sans-serif", display: "grid", gap: 8 }}>
        <div style={{ display: "grid", gap: 6, maxWidth: 320, margin: "0 auto", width: "100%" }}>
          <label>Boy <input type="range" min="0.85" max="1.15" step="0.01" value={body.boy} onChange={(e) => setBody({ ...body, boy: +e.target.value })} style={{ width: "70%" }} /></label>
          <label>Genişlik <input type="range" min="0.85" max="1.2" step="0.01" value={body.genislik} onChange={(e) => setBody({ ...body, genislik: +e.target.value })} style={{ width: "70%" }} /></label>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {VIEWS.map((v) => (
            <button key={v.label} onClick={() => setAngle(v.angle)}
              style={{ ...btn, flex: 1, maxWidth: 90,
                background: nearest && nearest.angle === v.angle ? "#292724" : "#fff",
                color: nearest && nearest.angle === v.angle ? "#fff" : "#111" }}>
              {v.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 40, textAlign: "right" }}>{angle}°</span>
          <input type="range" min="0" max="359" step="1" value={angle}
            onChange={(e) => setAngle(+e.target.value)} style={{ flex: 1 }} />
          <span>360°</span>
        </div>
      </div>
    </div>
  );
}

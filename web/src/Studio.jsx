import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, useGLTF, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

const SKINS = ["#ffffff", "#ffe9d6", "#f3c9a5", "#d9a47a", "#a8734f"];

const SLOTS = {
  ust: { label: "Üst", geo: [0.2, 0.19, 0.55], y: 1.25, clears: ["elbise"] },
  alt: { label: "Alt", geo: [0.2, 0.14, 0.8], y: 0.65, clears: ["elbise"] },
  elbise: { label: "Elbise", geo: [0.2, 0.3, 1.1], y: 0.95, clears: ["ust", "alt"] },
  ayakkabi: { label: "Ayakkabı", geo: [0.13, 0.13, 0.15], y: 0.08, clears: [] },
};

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

const btn = {
  padding: "8px 12px", borderRadius: 10, border: "none",
  background: "#fff", color: "#111", fontSize: 14,
};

export default function Studio() {
  const [skin, setSkin] = useState(SKINS[1]);
  const [items, setItems] = useState({});
  const [active, setActive] = useState("ust");

  const onFile = (slot) => (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      setItems((p) => {
        const n = { ...p };
        SLOTS[slot].clears.forEach((c) => delete n[c]);
        n[slot] = { tex: t, y: SLOTS[slot].y, scale: 1 };
        return n;
      });
      setActive(slot);
    });
  };
  const update = (slot, k, v) =>
    setItems((p) => ({ ...p, [slot]: { ...p[slot], [k]: v } }));
  const remove = (slot) =>
    setItems((p) => { const n = { ...p }; delete n[slot]; return n; });

  const cur = items[active];

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#1a1a1a" }}>
      <div style={{ position: "absolute", zIndex: 1, top: 12, left: 12, right: 12, color: "#fff", fontFamily: "sans-serif" }}>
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
      <Canvas camera={{ position: [0, 1.3, 3], fov: 40 }}>
        <Environment preset="studio" />
        <Suspense fallback={null}>
          <Avatar skin={skin} />
        </Suspense>
        {Object.keys(SLOTS).map((k) => (
          <Garment key={k} slot={k} item={items[k]} />
        ))}
        <ContactShadows opacity={0.5} blur={2} position={[0, 0, 0]} />
        <OrbitControls target={[0, 0.9, 0]} />
      </Canvas>
    </div>
  );
}

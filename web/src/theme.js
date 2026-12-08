export const C = { ink: "#292724", cream: "#E9E2D8", taupe: "#B7A99A", paper: "#F8F6F2", line: "#D8D4CE" };
export const font = "Inter, system-ui, sans-serif";
export const CATS = [
  { id: "ust", label: "Üst" },
  { id: "alt", label: "Alt" },
  { id: "elbise", label: "Elbise" },
  { id: "ayakkabi", label: "Ayakkabı" },
  { id: "canta", label: "Çanta" },
  { id: "aksesuar", label: "Aksesuar" },
];
export const SLOT_Y = { ust: 1.25, alt: 0.65, elbise: 0.95, ayakkabi: 0.08 };
export const chip = (on) => ({
  padding: "8px 14px", borderRadius: 999, border: "none", fontSize: 13, whiteSpace: "nowrap",
  background: on ? C.ink : C.cream, color: on ? "#fff" : C.ink, fontFamily: font,
});
export const input = {
  padding: 12, borderRadius: 12, border: `1px solid ${C.line}`, fontSize: 16,
  width: "100%", boxSizing: "border-box", background: "#fff", fontFamily: font,
};
export const primary = {
  padding: 14, borderRadius: 12, border: "none", background: C.ink, color: "#fff",
  fontSize: 15, width: "100%", fontFamily: font,
};
export const ghost = {
  padding: 12, borderRadius: 12, border: `1px solid ${C.line}`, background: "#fff", color: C.ink,
  fontSize: 14, width: "100%", fontFamily: font,
};

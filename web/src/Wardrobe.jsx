import { useState } from "react";
import { C, font, chip } from "./theme";
import Pieces from "./Pieces";
import Outfits from "./Outfits";

export default function Wardrobe({ user, onTry }) {
  const [sec, setSec] = useState("parcalar");
  return (
    <div style={{ fontFamily: font }}>
      <h2 style={{ margin: "0 0 12px", color: C.ink, fontWeight: 600 }}>Gardırobum</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button style={chip(sec === "parcalar")} onClick={() => setSec("parcalar")}>Parçalar</button>
        <button style={chip(sec === "kombinler")} onClick={() => setSec("kombinler")}>Kombinler</button>
      </div>
      {sec === "parcalar" ? <Pieces user={user} /> : <Outfits user={user} onTry={onTry} />}
    </div>
  );
}

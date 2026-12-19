"use client";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

const SECENEKLER = [["system", "Sistem"], ["light", "Açık"], ["dark", "Koyu"]] as const;

export function TemaSecimi() {
  const { theme, setTheme } = useTheme();
  const [hazir, setHazir] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- tema yalnızca tarayıcıda bilinir
  useEffect(() => setHazir(true), []);
  return (
    <div className="segment" role="tablist" aria-label="Tema">
      {SECENEKLER.map(([d, e]) => (
        <button key={d} type="button" role="tab" aria-selected={hazir && (theme ?? "system") === d} onClick={() => setTheme(d)}>{e}</button>
      ))}
    </div>
  );
}

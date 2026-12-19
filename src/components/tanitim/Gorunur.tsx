"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Ekrana girince yumuşakça beliren kap. */
export function Gorunur({ children, gecikme = 0, className = "" }: { children: ReactNode; gecikme?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [gorundu, setGorundu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const g = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setGorundu(true); g.disconnect(); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    g.observe(el);
    return () => g.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${gecikme}ms` }} className={`belir ${gorundu ? "belir-acik" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** Görününce 0'dan hedefe sayan sayı. */
export function Sayac({ hedef, sonek = "" }: { hedef: number; sonek?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [deger, setDeger] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const g = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      g.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setDeger(hedef);
      const bas = performance.now();
      const adim = (t: number) => {
        const p = Math.min(1, (t - bas) / 1200);
        setDeger(Math.round(hedef * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(adim);
      };
      requestAnimationFrame(adim);
    }, { threshold: 0.5 });
    g.observe(el);
    return () => g.disconnect();
  }, [hedef]);
  return <span ref={ref}>{deger}{sonek}</span>;
}

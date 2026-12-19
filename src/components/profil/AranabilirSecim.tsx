"use client";
import { useId, useMemo, useRef, useState } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Secenek = { deger: string; etiket: string };

// "Boğaziçi", "bogazici", "BOĞAZİÇİ" aynı sonucu versin: Türkçe küçük harf + aksanları at.
export function sadelestir(s: string) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function secenekFiltrele(secenekler: Secenek[], arama: string) {
  const kelimeler = sadelestir(arama).split(" ").filter(Boolean);
  if (!kelimeler.length) return secenekler;
  return secenekler.filter((s) => {
    const metin = sadelestir(`${s.etiket} ${s.deger}`);
    return kelimeler.every((k) => metin.includes(k));
  });
}

export function AranabilirSecim({ etiket, deger, degistir, secenekler, aramaIpucu = "Ara…" }: {
  etiket: string;
  deger: string;
  degistir: (v: string) => void;
  secenekler: Secenek[];
  aramaIpucu?: string;
}) {
  const [acik, setAcik] = useState(false);
  const [arama, setArama] = useState("");
  const [vurgu, setVurgu] = useState(0);
  const listeRef = useRef<HTMLUListElement>(null);
  const id = useId();

  const sonuc = useMemo(() => secenekFiltrele(secenekler, arama), [secenekler, arama]);
  const secili = secenekler.find((s) => s.deger === deger);

  function ac(v: boolean) {
    setAcik(v);
    if (v) {
      setArama("");
      setVurgu(Math.max(0, secenekler.findIndex((s) => s.deger === deger)));
    }
  }

  function sec(s: Secenek) {
    degistir(s.deger);
    setAcik(false);
  }

  function vurguyuGoster(i: number) {
    setVurgu(i);
    listeRef.current?.children[i]?.scrollIntoView({ block: "nearest" });
  }

  function tus(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      vurguyuGoster(Math.min(vurgu + 1, sonuc.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      vurguyuGoster(Math.max(vurgu - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (sonuc[vurgu]) sec(sonuc[vurgu]);
    }
  }

  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{etiket}</Label>
      <PopoverPrimitive.Root open={acik} onOpenChange={ac}>
        <PopoverPrimitive.Trigger asChild>
          <button id={id} type="button" role="combobox" aria-expanded={acik} aria-controls={`${id}-liste`}
            className="flex h-11 w-full items-center justify-between gap-2 rounded-[12px] border border-white/80 bg-white/70 px-3 text-left text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <span className={cn("truncate", !secili && "text-muted-foreground")}>{secili?.etiket ?? "Seç"}</span>
            <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content align="start" sideOffset={4}
            className="z-50 w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-[12px] border bg-popover text-popover-foreground shadow-md">
            <div className="flex items-center gap-2 border-b px-3">
              <SearchIcon className="size-4 shrink-0 opacity-50" />
              <input autoFocus value={arama} placeholder={aramaIpucu} aria-label={`${etiket} ara`}
                aria-activedescendant={sonuc[vurgu] ? `${id}-${vurgu}` : undefined}
                onChange={(e) => { setArama(e.target.value); setVurgu(0); }} onKeyDown={tus}
                className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </div>
            <ul ref={listeRef} id={`${id}-liste`} role="listbox" className="max-h-64 overflow-y-auto p-1">
              {sonuc.length === 0 && <li className="px-2 py-3 text-center text-sm text-muted-foreground">Sonuç yok</li>}
              {sonuc.map((s, i) => (
                <li key={s.deger} id={`${id}-${i}`} role="option" aria-selected={s.deger === deger}
                  onMouseEnter={() => setVurgu(i)} onClick={() => sec(s)}
                  className={cn("flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm",
                    i === vurgu && "bg-accent text-accent-foreground")}>
                  <span>{s.etiket}</span>
                  {s.deger === deger && <CheckIcon className="size-4 shrink-0" />}
                </li>
              ))}
            </ul>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

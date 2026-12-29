"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

type Fonte = { deitado: string; emPe: string };

/** Vídeo em repetição. Só carrega e toca perto da tela; com movimento reduzido fica a imagem parada até a pessoa tocar.
 * Com `som`, tenta abrir já com a trilha. Os navegadores só soltam som depois de um toque, clique ou tecla na página:
 * se recusarem, o vídeo segue mudo e a trilha entra no primeiro gesto. O botão silencia, e a escolha fica valendo. */
export function Filme({ video, imagem, rotulo, className = "", adiantar = false, som = false }: { video: Fonte; imagem: Fonte; rotulo: string; className?: string; adiantar?: boolean; som?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const parou = useRef(false); // a pessoa pausou: não voltar a tocar sozinho
  const [tocando, setTocando] = useState(false);
  const [comSom, setComSom] = useState(false);
  const querSom = useRef(som); // vira falso quando a pessoa silencia
  const jaOuviu = useRef(false);
  const gesto = useRef(0); // quando um gesto qualquer na página ligou a trilha

  const tocar = useCallback(() => {
    const v = ref.current!;
    v.muted = !querSom.current;
    v.play().then(() => { if (!v.muted) jaOuviu.current = true; }).catch((erro) => {
      if (erro.name !== "NotAllowedError" || v.muted) return;
      v.muted = true;
      v.play().catch(() => {});
    });
  }, []);

  useEffect(() => {
    const v = ref.current!;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)");
    parou.current = calmo.matches;
    v.muted = true;
    let visivel = false;
    const conferir = () => {
      if (visivel && !document.hidden && !parou.current) { if (v.paused) tocar(); }
      else v.pause();
    };
    const olho = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; conferir(); }, { rootMargin: "120px" });
    olho.observe(v);
    const mudou = () => { parou.current = calmo.matches; conferir(); };
    document.addEventListener("visibilitychange", conferir);
    calmo.addEventListener("change", mudou);

    // Primeiro gesto na página: libera a trilha, para o filme já abrir com som. Rolar com a roda do mouse não conta como gesto.
    // No iPhone vale o dedo encostar na tela, mesmo que seja para rolar; quando ele sai depois de rolar, o Safari já recusa.
    // No Android só vale o dedo sair sem ter rolado: por isso a capa conduz o primeiro deslizar (Hero.tsx).
    const iphone = CSS.supports("-webkit-touch-callout", "none");
    const GESTOS = ["touchstart", "pointerup", "touchend", "keydown", "click"] as const;
    const liberar = (ev: Event) => {
      if (!querSom.current || !v.muted || (ev.target as Element).closest?.(".filme button")) return;
      if (ev.type === "touchstart" ? !iphone : navigator.userActivation && !navigator.userActivation.isActive) return;
      if (v.paused) {
        // Ainda fora da tela: só destrava, sem tocar nada (o Safari pede o gesto no próprio vídeo).
        if (!parou.current) v.muted = false;
        return;
      }
      gesto.current = performance.now();
      tocar();
    };
    if (som) for (const g of GESTOS) window.addEventListener(g, liberar, { capture: true, passive: true });

    // `adiantar`: baixa logo depois da página, para já estar pronto quando aparecer.
    const baixar = () => {
      const economia = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (!calmo.matches && !economia && v.preload === "none") v.preload = "auto";
    };
    if (adiantar) {
      if (document.readyState === "complete") baixar();
      else window.addEventListener("load", baixar, { once: true });
    }
    return () => {
      window.removeEventListener("load", baixar);
      for (const g of GESTOS) window.removeEventListener(g, liberar, { capture: true });
      olho.disconnect();
      document.removeEventListener("visibilitychange", conferir);
      calmo.removeEventListener("change", mudou);
    };
  }, [adiantar, som, tocar]);

  const alternar = () => {
    const v = ref.current!;
    parou.current = !v.paused;
    if (v.paused) tocar();
    else v.pause();
  };

  const trocarSom = () => {
    const v = ref.current!;
    if (performance.now() - gesto.current < 700) return; // este mesmo toque acabou de ligar a trilha
    querSom.current = v.muted;
    if (!v.muted) { v.muted = true; return; }
    // Na primeira vez o filme volta ao começo, para a música entrar inteira.
    if (!jaOuviu.current) v.currentTime = 0;
    parou.current = false;
    tocar();
  };

  return (
    <div className={`filme ${className}`} style={{ "--deitado": `url(${imagem.deitado})`, "--em-pe": `url(${imagem.emPe})` } as CSSProperties}>
      <video ref={ref} muted loop playsInline preload="none" disablePictureInPicture aria-label={rotulo} onClick={som ? trocarSom : undefined} onPlaying={() => setTocando(true)} onPause={() => setTocando(false)} onVolumeChange={(ev) => setComSom(!ev.currentTarget.muted)}>
        <source src={video.emPe} media="(max-aspect-ratio: 4/5)" type="video/mp4" />
        <source src={video.deitado} type="video/mp4" />
      </video>
      {som && (
        <button type="button" className="filme-som" onClick={trocarSom} data-ligado={comSom || undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" strokeLinejoin="round" />{comSom ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg>
          {comSom ? "Silenciar" : "Ligar o som"}
        </button>
      )}
      <button type="button" className="filme-botao" onClick={alternar} aria-label={tocando ? "Pausar o vídeo" : "Tocar o vídeo"}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{tocando ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4.5v15L19.5 12z" />}</svg>
      </button>
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TIME, type Atleta } from "../lib/dados";
import { COM_MOVIMENTO, gsap, useGSAP } from "../lib/movimento";
import { Ficha } from "./Ficha";
import { Simbolo } from "./Marca";

const COM_FICHA = TIME.filter((a) => a.foto);
const doEndereco = () => COM_FICHA.find((a) => `#${a.chave}` === location.hash) ?? null;
const calmo = () => !matchMedia(COM_MOVIMENTO).matches;
const recorte = (r: DOMRect) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`;

/** Nome em duas linhas: o último nome sempre embaixo. */
function NomeCurto({ a }: { a: Atleta }) {
  return <span className="cartao-nome">{a.nome.slice(0, -1).join(" ")} <span>{a.nome.at(-1)}</span></span>;
}

export function Time() {
  const raiz = useRef<HTMLElement>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const passagem = useRef<HTMLImageElement>(null);
  const cartoes = useRef<Record<string, HTMLButtonElement | null>>({});
  const aberto = useRef<Atleta | null>(null);
  const empilhou = useRef(false); // a ficha foi aberta por um clique: o "voltar" do aparelho fecha
  const [atleta, setAtleta] = useState<Atleta | null>(null);

  const foto = (a: Atleta) => {
    const r = cartoes.current[a.chave]!.querySelector(".cartao-foto")!.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight ? r : null;
  };

  function mostrar(novo: Atleta | null, daFoto = true) {
    const d = janela.current!, antes = aberto.current;
    if (novo === antes) return;
    aberto.current = novo;
    gsap.killTweensOf([d, passagem.current]);
    if (!novo) return fechar(antes!);
    flushSync(() => setAtleta(novo));
    d.scrollTop = 0;
    const primeira = !d.open;
    if (primeira) d.showModal();
    d.focus({ preventScroll: true }); // o leitor de tela anuncia o nome, e nenhum botão nasce marcado
    if (calmo()) return;
    const conteudo = d.querySelectorAll("[data-entra]");
    const linhas = d.querySelectorAll(".ficha-nome .linha > span");
    if (!primeira) {
      gsap.set(d, { clearProps: "clipPath" });
      gsap.from(d.querySelector(".ficha-midia"), { autoAlpha: 0, duration: 0.35, ease: "none" });
    }
    const espera = primeira ? 0.32 : 0;
    gsap.from(linhas, { yPercent: 110, duration: 0.7, ease: "power4.out", stagger: 0.07, delay: espera });
    gsap.from(conteudo, { autoAlpha: 0, y: 22, duration: 0.55, ease: "power2.out", stagger: 0.05, delay: espera + 0.12, clearProps: "all" });
    const de = primeira && daFoto && foto(novo);
    if (!de) return;
    // A 3x4 clicada cresce até o lugar do vídeo enquanto a ficha se abre a partir dela.
    const alvo = [...d.querySelectorAll(".ficha-3x4, .ficha-midia")].find((e) => e.getClientRects().length)!.getBoundingClientRect();
    gsap.fromTo(d, { clipPath: recorte(de) }, { clipPath: "inset(0px 0px 0px 0px)", duration: 0.65, ease: "power4.inOut", clearProps: "clipPath" });
    gsap.set(passagem.current, { display: "block", autoAlpha: 1, left: de.left, top: de.top, width: de.width, height: de.height });
    gsap.to(passagem.current, { left: alvo.left, top: alvo.top, width: alvo.width, height: alvo.height, duration: 0.65, ease: "power4.inOut" });
    gsap.to(passagem.current, { autoAlpha: 0, duration: 0.3, delay: 0.6, ease: "none", onComplete: () => void gsap.set(passagem.current, { clearProps: "all" }) });
  }

  function fechar(antes: Atleta) {
    const d = janela.current!;
    const fim = () => {
      if (d.open) d.close();
      gsap.set([d, passagem.current], { clearProps: "all" });
      setAtleta(null);
      cartoes.current[antes.chave]?.focus({ preventScroll: true });
    };
    const para = foto(antes);
    if (calmo() || !d.open) return fim();
    d.querySelector("video")?.pause();
    if (!para) return void gsap.to(d, { autoAlpha: 0, duration: 0.25, onComplete: fim });
    gsap.set(passagem.current, { display: "block", autoAlpha: 0, left: para.left, top: para.top, width: para.width, height: para.height });
    gsap.to(passagem.current, { autoAlpha: 1, duration: 0.22, delay: 0.2, ease: "none" });
    gsap.fromTo(d, { clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: recorte(para), duration: 0.45, ease: "power3.inOut", onComplete: fim });
  }

  const abrir = (a: Atleta) => {
    // Entre uma ficha e outra o endereço troca sem empilhar: um "voltar" só já fecha.
    if (aberto.current) history.replaceState(null, "", `#${a.chave}`);
    else {
      history.pushState(null, "", `#${a.chave}`);
      empilhou.current = true;
    }
    mostrar(a);
  };
  const sair = () => {
    if (!aberto.current) return;
    if (empilhou.current) return history.back(); // o popstate fecha
    history.replaceState(null, "", location.pathname + location.search);
    mostrar(null);
  };
  const vizinho = (passo: number) => {
    const i = COM_FICHA.indexOf(aberto.current!);
    abrir(COM_FICHA[(i + passo + COM_FICHA.length) % COM_FICHA.length]);
  };

  useEffect(() => {
    const voltou = () => {
      const a = doEndereco();
      if (!a) empilhou.current = false;
      mostrar(a);
    };
    // Link direto para um atleta, como /#bueno.
    const inicial = doEndereco();
    const quadro = inicial && requestAnimationFrame(() => {
      raiz.current!.scrollIntoView({ behavior: "instant" });
      mostrar(inicial, false);
    });
    addEventListener("popstate", voltou);
    return () => {
      if (quadro) cancelAnimationFrame(quadro);
      removeEventListener("popstate", voltou);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(COM_MOVIMENTO, () => {
        gsap.from(".time-abre .linha > span", { yPercent: 110, stagger: 0.09, duration: 0.9, ease: "power4.out", scrollTrigger: { trigger: ".time-abre", start: "top 70%" } });
        gsap.from(".grade > li", { x: () => innerWidth * 0.22, autoAlpha: 0, duration: 0.85, ease: "power4.out", stagger: 0.035, clearProps: "all", scrollTrigger: { trigger: ".grade", start: "top 82%" } });
      });
      return () => mm.revert();
    },
    { scope: raiz },
  );

  return (
    <section className="time" id="time" data-tom="preto" ref={raiz}>
      <h2 className="time-abre titulo">
        {["Cada atleta", "dita o ritmo", "na própria", "cidade."].map((l) => <span className="linha" key={l}><span>{l} </span></span>)}
      </h2>
      <ul className="grade">
        {TIME.map((a) => (
          <li key={a.chave}>
            {a.foto ? (
              <button type="button" className="cartao" aria-haspopup="dialog" ref={(b) => { cartoes.current[a.chave] = b; }} onClick={() => abrir(a)}>
                <span className="cartao-foto"><img src={`/fotos/${a.chave}-3x4.webp`} alt="" loading="lazy" width={480} height={640} /></span>
                <NomeCurto a={a} />
              </button>
            ) : (
              <div className="cartao" data-espera="">
                <span className="cartao-foto"><Simbolo /><small className="mono">Em breve</small></span>
                <NomeCurto a={a} />
              </div>
            )}
          </li>
        ))}
        <li className="grade-marca" aria-hidden="true"><Simbolo /></li>
      </ul>
      <dialog
        className="ficha"
        ref={janela}
        tabIndex={-1}
        aria-labelledby="ficha-nome"
        onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); sair(); } }}
        onClose={(e) => { if (e.target === e.currentTarget) sair(); }}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLVideoElement || e.altKey || e.metaKey || e.ctrlKey) return;
          if (e.key === "ArrowRight") vizinho(1);
          if (e.key === "ArrowLeft") vizinho(-1);
        }}
      >
        {atleta && <Ficha key={atleta.chave} a={atleta} sair={sair} vizinho={vizinho} />}
        <img className="ficha-passagem" ref={passagem} src={atleta ? `/fotos/${atleta.chave}-3x4.webp` : undefined} alt="" />
      </dialog>
    </section>
  );
}

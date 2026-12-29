"use client";
import { useRef } from "react";
import { ScrollTrigger, useGSAP } from "../lib/movimento";

/** Cabeçalho do brandbook. A cor acompanha a seção que está passando por baixo dele. */
export function Topo() {
  const topo = useRef<HTMLElement>(null);
  useGSAP(() => {
    // Link direto para uma seção (/#fundadores): o navegador desce antes de a hero ocupar o espaço dela, então repete no fim.
    const alvo = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const descer = () => requestAnimationFrame(() => { ScrollTrigger.refresh(); if (alvo) alvo.scrollIntoView({ behavior: "instant" }); });
    if (alvo) {
      if (document.readyState === "complete") descer();
      else window.addEventListener("load", descer, { once: true });
    }
    // Na capa ficam só a logo e a frase. O menu aparece quando o filme já tomou a tela.
    const capa = () => topo.current!.toggleAttribute("data-capa", scrollY < innerHeight * 0.62);
    capa();
    // Fora da hero ele sai de cena ao descer e volta, com fundo, ao subir.
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (st) => {
        capa();
        const fora = document.querySelector(".hero")!.getBoundingClientRect().bottom < innerHeight * 0.9;
        topo.current!.toggleAttribute("data-fundo", fora);
        if (!fora) topo.current!.removeAttribute("data-recolhido");
        else if (Math.abs(st.getVelocity()) > 60) topo.current!.toggleAttribute("data-recolhido", st.direction === 1);
      },
    });
    for (const s of document.querySelectorAll<HTMLElement>("[data-tom]:not(.hero)"))
      ScrollTrigger.create({
        trigger: s,
        start: "top 32px",
        end: "bottom 32px",
        onToggle: (st) => {
          if (st.isActive) document.documentElement.dataset.tom = document.documentElement.dataset.tomNav = s.dataset.tom;
        },
      });
  });
  return (
    <header className="topo mono" ref={topo} data-capa="">
      <a href="#topo">LETZ Hybrid Club</a>
      <nav aria-label="Seções">
        <a href="#time">Time</a>
        <a href="#fundadores">Fundadores</a>
        <a href="#htc">HTC</a>
      </nav>
    </header>
  );
}

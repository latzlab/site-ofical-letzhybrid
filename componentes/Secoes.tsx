"use client";
import { useRef } from "react";
import { FUNDADORES } from "../lib/dados";
import { COM_MOVIMENTO, gsap, useGSAP } from "../lib/movimento";
import { Filme } from "./Filme";
import { IconeInstagram, LogoAdidas, LogoHtc, Simbolo } from "./Marca";

function useCena(anima: (raiz: HTMLElement) => void | (() => void)) {
  const raiz = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(COM_MOVIMENTO, () => anima(raiz.current!));
      return () => mm.revert();
    },
    { scope: raiz },
  );
  return raiz;
}

const MANIFESTO =
  "O Letz Hybrid Club não é só uma equipe de competição. É o time que reúne, pela primeira vez, os melhores atletas de HYROX do Brasil num só lugar e constrói o ecossistema em volta deles.";

export function Manifesto() {
  const raiz = useCena(() => {
    gsap.fromTo(".manifesto-texto span", { opacity: 0.16 }, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: ".manifesto-texto", start: "top 78%", end: "bottom 52%", scrub: 0.4 },
    });
  });
  return (
    <section className="manifesto" data-tom="branco" ref={raiz}>
      <p className="manifesto-texto">{MANIFESTO.split(" ").map((p, i) => <span key={i}>{p} </span>)}</p>
      <div className="manifesto-lado">
        <p>No HYROX, a força bruta encontra a resistência aeróbica. No Letz Hybrid, a excelência técnica encontra a visão empreendedora e a base familiar.</p>
        <p>Não somos apenas atletas cruzando a linha de chegada: somos líderes regionais, donos de estrutura e referências moldando o futuro do esporte no país.</p>
      </div>
    </section>
  );
}

export function Fundadores() {
  const raiz = useCena(() => {
    gsap.from(".fundadores .linha > span", { yPercent: 110, stagger: 0.09, duration: 0.9, ease: "power4.out", scrollTrigger: { trigger: ".fundadores h2", start: "top 78%" } });
    for (const f of gsap.utils.toArray<HTMLElement>(".fundador")) {
      gsap.fromTo(f.querySelector(".fundador-foto"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "power4.inOut", scrollTrigger: { trigger: f, start: "top 80%" } });
      gsap.fromTo(f.querySelector("img"), { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: f, start: "top bottom", end: "bottom 40%", scrub: 0.4 } });
    }
  });
  return (
    <section className="fundadores" id="fundadores" data-tom="branco" ref={raiz}>
      <div className="fundadores-abre">
        <h2 className="titulo"><span className="linha"><span>A tríade de </span></span><span className="linha"><span>fundadores.</span></span></h2>
        <p>Os três competem. Ninguém manda de fora da pista.</p>
      </div>
      <ul>
        {FUNDADORES.map((f) => (
          <li className="fundador" key={f.nome}>
            <div className="fundador-foto"><img src={`/fotos/${f.foto}.webp`} alt={f.alt} loading="lazy" width={1080} height={1080} /></div>
            <h3 className="mono">{f.nome}</h3>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Htc() {
  const raiz = useCena((raiz) => {
    // O vídeo chega como janela e abre até tomar a tela. As marcas só são reveladas:
    // o manual da HTC proíbe girar, distorcer ou encostar qualquer elemento na logo.
    const filme = raiz.querySelector<HTMLElement>(".htc-filme")!, janela = { fecha: 1 };
    // Em pixels inteiros: fração de pixel deixa um fio claro na borda do vídeo.
    const abrir = () => { filme.style.clipPath = janela.fecha ? `inset(${Math.round(filme.clientHeight * 0.22 * janela.fecha)}px ${Math.round(filme.clientWidth * 0.34 * janela.fecha)}px)` : ""; };
    abrir();
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".htc-cena", start: "top 85%", end: "bottom bottom", scrub: 0.5 } })
      .fromTo(janela, { fecha: 1 }, { fecha: 0, duration: 1, ease: "power2.inOut", onUpdate: abrir }, 0)
      .fromTo(".htc-filme video", { scale: 1.3 }, { scale: 1, duration: 1.7 }, 0)
      .from(".htc-marcas h2", { autoAlpha: 0, y: 24, duration: 0.2 }, 0.8)
      .fromTo(".htc-dupla svg:first-child", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.35, ease: "power2.out" }, 0.86)
      .fromTo(".htc-dupla i", { scaleY: 0 }, { scaleY: 1, duration: 0.25, ease: "power2.out" }, 1.05)
      .fromTo(".htc-dupla svg:last-child", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.3, ease: "power2.out" }, 1.12)
      .from(".htc-marcas p", { autoAlpha: 0, y: 16, duration: 0.2 }, 1.3)
      .set({}, {}, 1.75);
    return () => { filme.style.clipPath = ""; };
    gsap.from(".htc-grade > *", { y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: ".htc-grade", start: "top 82%" } });
  });
  return (
    <section className="htc" id="htc" data-tom="preto" ref={raiz}>
      <div className="htc-cena">
        <div className="htc-palco">
          <Filme
            className="htc-filme"
            video={{ deitado: "/video/htc-deitado.mp4", emPe: "/video/htc-em-pe.mp4" }}
            imagem={{ deitado: "/video/htc-deitado.webp", emPe: "/video/htc-em-pe.webp" }}
            rotulo="Treino e prova de um atleta da HTC: SkiErg, trenó, corrida e arremesso de bola."
          />
          <div className="htc-marcas">
            <h2 className="titulo">Powered by</h2>
            <div className="htc-dupla"><LogoHtc /><i aria-hidden="true" /><LogoAdidas /></div>
            <p className="mono">adidas Hybrid House, Parque Ibirapuera</p>
          </div>
        </div>
      </div>
      <div className="htc-grade">
        <p className="htc-texto">Hyper Training Club: clube de treinamento de alta performance com inteligência, método e comunidade.</p>
        <p><strong className="mono">Método</strong>Estrutura e consistência em cada treino.</p>
        <p><strong className="mono">Intensidade</strong>Alta, com inteligência.</p>
        <p><strong className="mono">Comunidade</strong>Sustenta e potencializa cada membro.</p>
        <a className="botao" href="https://www.hypertrainingclub.com.br/" target="_blank" rel="noreferrer">Conhecer a HTC</a>
      </div>
    </section>
  );
}

export function Fecho() {
  const raiz = useCena((fecho) => {
    gsap.fromTo(".fecho-simbolo", { xPercent: 42, scale: 0.72 }, { xPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: fecho, start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
    gsap.from(".fecho .linha > span", { yPercent: 110, stagger: 0.1, duration: 0.9, ease: "power4.out", scrollTrigger: { trigger: fecho, start: "top 45%" } });
  });
  return (
    <footer className="fecho" data-tom="limao" ref={raiz}>
      <div className="fecho-simbolo"><Simbolo /></div>
      <div className="fecho-texto">
        <h2 className="titulo"><span className="linha"><span>Letz </span></span><span className="linha"><span>bora.</span></span></h2>
        <p className="mono">O próximo capítulo se constrói junto.</p>
      </div>
      <div className="fecho-pe">
        <a className="botao" href="https://htcmanager.com.br/acao/aXhWWpB7GlHF" target="_blank" rel="noreferrer">Treine com o HTC no Ibirapuera</a>
        <a className="fecho-insta" href="https://www.instagram.com/letz.hybrid/" target="_blank" rel="noreferrer" aria-label="Instagram do Letz Hybrid Club: @letz.hybrid"><IconeInstagram />@letz.hybrid</a>
        <p className="fecho-htc mono">Powered by <LogoHtc /></p>
      </div>
    </footer>
  );
}

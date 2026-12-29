"use client";
import { useRef } from "react";
import { BRANCO, criarCena, LIMAO, PRETO, type Cor, type Quadro } from "../lib/cena";
import { PROVA, PROVA_DUPLA, relogio, SPLITS } from "../lib/dados";
import { CENTRO, distancia, ponto, TOTAL } from "../lib/fio";
import { COM_MOVIMENTO, gsap, ScrollTrigger, useGSAP } from "../lib/movimento";
import { Filme } from "./Filme";
import { IconeSom, Nome, Simbolo } from "./Marca";

const suave = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const entre = (a: number, b: number, k: number) => a + (b - a) * k;
const misturar = (a: Cor, b: Cor, k: number): Cor => [entre(a[0], b[0], k), entre(a[1], b[1], k), entre(a[2], b[2], k)];

/** Câmera: média de um trecho do fio, para as quinas do cavalo virarem curva. */
function camera(l: number) {
  const s = { x: 0, y: 0, nx: 0, ny: 0 };
  for (let i = -3; i <= 3; i++) {
    const p = ponto(Math.min(TOTAL, Math.max(0, l + i * 26)));
    s.x += p.x / 7;
    s.y += p.y / 7;
    s.nx += p.nx / 7;
    s.ny += p.ny / 7;
  }
  return s;
}

/** Tempo de prova em qualquer ponto, pelos splits oficiais. */
function tempoEm(t: number) {
  const n = Math.min(15, Math.floor(t));
  const antes = n ? PROVA.acumulado[n - 1] : 0;
  return antes + (PROVA.acumulado[n] - antes) * Math.min(1, t - n);
}

const ESTACOES = SPLITS.flatMap((s) => ("foto" in s ? [s] : []));

export function Hero() {
  const raiz = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const secao = raiz.current!;
      const $ = <T extends Element = HTMLElement>(s: string) => secao.querySelector<T>(s)!;
      const cena = criarCena(tela.current!);
      // Sem o mergulho, o filme vem embaixo da capa: o cabeçalho clareia quando passa sobre ele.
      const filmeSolto = () => ScrollTrigger.create({
        trigger: ".hero-filme", start: "top 32px", end: "bottom 32px",
        onToggle: (st) => { const d = document.documentElement.dataset; if (st.isActive) d.tom = d.tomNav = "preto"; else if (st.direction < 0) d.tom = d.tomNav = "limao"; },
      });
      if (!cena) { secao.dataset.solto = ""; filmeSolto(); return; }
      secao.dataset.cena = "";

      const nome = $<SVGSVGElement>(".hero-nome");
      const molde = $(".hero-molde");
      const filme = $(".hero-filme"), video = $<HTMLVideoElement>(".hero-filme video");
      const chegadaMolde = $(".hero-chegada-molde");
      const visor = {
        etapa: $("[data-v=etapa]"), nome: $("[data-v=nome]"), relogio: $("[data-v=relogio]"),
        posicao: $("[data-v=posicao]"), quem: $("[data-v=quem]"), barras: [...secao.querySelectorAll<HTMLElement>(".splits i")],
      };

      // Estado da cena. O GSAP mexe aqui, e cada mudança vira um quadro.
      const e = { desenho: 0, mergulho: 0, janela: 0, t: 0, subida: 0, respiro: 0, imersao: 0, falta: 0 };
      let w = 1, h = 1, k0 = 1, k2 = 1, c0: [number, number] = [0, 0], c2: [number, number] = [0, 0];
      let ultimo = -1, rapidez = 0, pedido = 0, naTela = true, preso = false;

      const medir = () => {
        w = secao.clientWidth;
        h = tela.current!.clientHeight;
        cena.medir(w, h);
        const m = molde.getBoundingClientRect(), f = chegadaMolde.getBoundingClientRect(), p = $(".hero-palco").getBoundingClientRect();
        k0 = m.width / 1114;
        c0 = [m.left - p.left + m.width / 2, m.top - p.top + m.width / 2];
        k2 = f.width / 1114;
        c2 = [f.left - p.left + f.width / 2, f.top - p.top + f.width / 2];
      };

      const pintar = () => {
        pedido = 0;
        const l = distancia(e.t);
        const c = camera(l);
        const n = Math.min(15, Math.floor(e.t));
        const largo = w > h;
        const util = h - (largo ? 132 : 188); // o visor ocupa o pé da tela

        // Estação perto da lente, corrida mais aberta.
        const perto = Math.max(...[1.5, 3.5, 5.5, 7.5, 9.5, 11.5, 13.5, 15.5].map((s) => 1 - suave(0.45, 1.05, Math.abs(e.t - s))));
        const k1 = (Math.min(util, w * 1.25) / 560) * entre(1, 1.28, perto);
        const j = Math.min(7, Math.max(0, Math.round((e.t - 1.5) / 2)));
        const est = ESTACOES[j];
        const parada = largo ? est.bloco : "blocoEmPe" in est ? est.blocoEmPe : ([0.5 + Math.sign(c.nx || 1) * 0.26, 0.25] as const);
        const alvo: [number, number] = [
          entre(w / 2 + c.nx * w * (largo ? 0.27 : 0.24), w * parada[0], perto),
          entre(util / 2 + c.ny * util * 0.27, util * parada[1], perto),
        ];

        // Mergulho e subida giram em torno do ponto da prova, sem inclinar o símbolo.
        const ida = e.mergulho, volta = e.subida;
        let escala = Math.exp(entre(Math.log(k0), Math.log(k1), ida));
        let px = entre(c0[0] + (c.x - CENTRO) * k0, alvo[0], ida);
        let py = entre(c0[1] + (c.y - CENTRO) * k0, alvo[1], ida);
        if (volta > 0) {
          escala = Math.exp(entre(Math.log(k1), Math.log(k2), volta));
          px = entre(alvo[0], c2[0] + (c.x - CENTRO) * k2, volta);
          py = entre(alvo[1], c2[1] + (c.y - CENTRO) * k2, volta);
        }

        // Foto da estação: chega em rastro, congela, e sai em rastro.
        const s = 2 * j + 1;
        const nitida = suave(s - 0.4, s + 0.1, e.t) * (1 - (j < 7 ? suave(s + 0.92, s + 1.35, e.t) : 0));
        const frente = c.nx || c.ny ? 1 : 0;
        const corrida = ida * (1 - volta);
        const q: Quadro = {
          mundo: [c.x, c.y],
          tela: [px, py],
          escala,
          fundo: volta > 0 ? BRANCO : LIMAO,
          // Capa: fio limão no disco preto. Prova: feito em claro, agora em limão. Chegada: tudo claro.
          feito: volta > 0 ? BRANCO : misturar(LIMAO, BRANCO, ida),
          agora: volta > 0 ? misturar(LIMAO, BRANCO, suave(0, 0.35, volta)) : LIMAO,
          falta: e.falta,
          imersao: e.imersao,
          janela: e.janela,
          percorrido: ida === 0 ? e.desenho * (TOTAL + 40) : volta > 0 ? TOTAL + 40 : entre((1 - suave(0.3, 0.95, ida)) * TOTAL, l, suave(0.94, 1, ida)),
          respiro: e.respiro,
          foto: j,
          luz: corrida * entre(0.16, 1, nitida) * suave(0.55, 1, ida),
          rastro: Math.min(1, (1 - nitida) * 0.85 + rapidez),
          direcao: [1, 0],
          aproxima: entre(1.16, 1.04, suave(s - 0.4, s + 1, e.t)),
          desvio: [(e.t - s - 0.5) * 0.018, 0],
          frente: corrida * (1 - perto) * 0.75 * frente * suave(0.5, 1, ida),
          veu: corrida * nitida * 0.86,
        };
        cena.desenhar(q);

        // O nome vive no mesmo espaço da marca: sai de quadro junto com o zoom.
        // Tela larga: assinatura A, nome ao lado. Tela estreita: assinatura B, nome embaixo.
        const [nx, ny] = w > 760 ? [1294.9, -22] : [0, 1280];
        nome.style.transform = `translate(${px - (c.x - nx) * escala}px,${py - (c.y - ny) * escala}px) scale(${escala / k0})`;
        nome.style.visibility = ida < 0.75 && volta === 0 ? "visible" : "hidden";

        // O filme só existe enquanto a janela está aberta. Quem chega pela capa vê desde o começo.
        const aberta = !preso ? "" : e.janela > 0 ? "block" : "none";
        if (filme.style.display !== aberta) {
          filme.style.display = aberta;
          if (aberta === "block" && ida < 0.6 && video.readyState) video.currentTime = 0;
        }
        // A trilha sobe e desce junto com a janela. No iPhone o volume é do aparelho: lá ela só para quando o filme sai.
        video.volume = preso ? e.janela * e.janela : 1;
        filme.toggleAttribute("data-cheio", !preso || (ida === 1 && e.janela > 0.5)); // o botão de pausar só entra com o filme na tela toda

        // O cabeçalho só obedece à hero enquanto ela está na tela. Cada ponta segue o que tem atrás dela.
        if (naTela) {
          const raio = 557 * escala + e.imersao * 1.3 * (w + h), cx = px + (CENTRO - c.x) * escala, cy = py + (CENTRO - c.y) * escala;
          const tom = (x: number) => (Math.hypot(x - cx, 32 - cy) < raio ? "preto" : volta > 0 ? "branco" : "limao");
          const d = document.documentElement.dataset, esq = tom(largo ? 120 : 80), dir = tom(w - (largo ? 170 : 90));
          if (d.tom !== esq) d.tom = esq;
          if (d.tomNav !== dir) d.tomNav = dir;
          // No iPhone o fundo da seção aparece atrás da barra do navegador, abaixo do palco.
          const chao = `var(--${volta > 0 ? "branco" : e.imersao > 0.5 ? "preto" : "limao"})`;
          if (preso && secao.style.background !== chao) secao.style.background = chao;
        }


        visor.relogio.textContent = relogio(tempoEm(e.t));
        for (let i = 0; i < 16; i++) visor.barras[i].style.setProperty("--k", String(Math.min(1, Math.max(0, e.t - i))));
        if (n !== ultimo) {
          ultimo = n;
          const sp = SPLITS[n];
          visor.etapa.textContent = n % 2 ? `Estação ${(n + 1) / 2} de 8 · ${sp.medida}` : `${sp.medida}`;
          visor.nome.textContent = sp.nome;
          visor.posicao.textContent = `${PROVA.posicoes[Math.max(0, n - 1)]}º`;
          visor.quem.textContent = "quem" in sp ? `Na foto: ${sp.quem}` : "";
          visor.barras.forEach((b, i) => b.toggleAttribute("data-agora", i === n));
        }
        if (e.t >= 16) visor.posicao.textContent = `${PROVA.posicao}º`;
      };
      const pedir = () => { pedido ||= requestAnimationFrame(pintar); };

      const tamanho = window.innerWidth > 900 ? 1600 : 900;
      let vivo = true;
      // Uma de cada vez, na ordem da prova, para não disputar com a abertura.
      (async () => {
        for (const [i, s] of ESTACOES.entries()) {
          if (!vivo) return;
          await cena.carregar(i, `/fotos/${s.foto}-${tamanho}.webp`, w > h ? s.foco : 0.5).catch(() => {});
          pedir();
        }
      })();

      const observador = new ResizeObserver(() => { medir(); pedir(); });
      medir();
      observador.observe(secao);

      const mm = gsap.matchMedia();
      mm.add(COM_MOVIMENTO, () => {
        preso = true;
        gsap.timeline({ onUpdate: pedir })
          .fromTo(e, { desenho: 0 }, { desenho: 1, duration: 1.5, ease: "power2.inOut" })
          .from(".hero-nome path", { yPercent: 14, autoAlpha: 0, duration: 0.7, ease: "power3.out" }, 0.7)
          .from(".hero-frase span", { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" }, 1);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: secao,
            pin: ".hero-palco",
            start: "top top",
            end: () => `+=${window.innerHeight * (window.innerWidth > 760 ? 8.9 : 7.6)}`,
            scrub: 0.7,
            invalidateOnRefresh: true,
            refreshPriority: 1, // o pin empurra a página: as outras seções medem depois dele
            onToggle: (st) => { naTela = st.isActive || st.progress === 0; },
            onUpdate: (st) => {
              rapidez = Math.min(0.5, Math.abs(st.getVelocity()) / 9000);
              pedir();
            },
          },
          onUpdate: pedir,
        });
        // A logo cresce, o disco abre como janela para o filme e o filme toma a tela.
        const FILME_EM = 2.2, PROVA_EM = 5.3;
        // A entrada move o texto de dentro e a rolagem move o parágrafo: quem rola antes da hora não deixa a frase para trás.
        tl.to(".hero-frase", { autoAlpha: 0, y: -30, duration: 0.4 }, 0)
          .fromTo(".hero-entrar", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.4, immediateRender: false }, 0)
          .to(e, { mergulho: 1, duration: 1.9, ease: "power1.inOut" }, 0)
          .to(e, { janela: 1, duration: 0.7 }, 0.12)
          .fromTo(".hero-filme video", { scale: 1.3 }, { scale: 1, duration: 1.9, ease: "power1.out" }, 0)
          .to(e, { imersao: 1, duration: 0.9, ease: "power2.in" }, 0.75)
          // O filme fica na tela, depois escurece e a prova começa.
          .to(e, { janela: 0, duration: 0.6 }, PROVA_EM - 0.75)
          .to(e, { respiro: 1, falta: 1, duration: 0.6 }, PROVA_EM - 0.6)
          .fromTo(".visor", { yPercent: 105, visibility: "visible" }, { yPercent: 0, duration: 0.5, ease: "power2.out" }, PROVA_EM - 0.5);
        // Corrida passa rápido, estação segura: o ritmo da prova.
        for (let i = 0; i < 16; i++) tl.to(e, { t: i + 1, duration: i % 2 ? 1.1 : 0.8 }, i ? ">" : PROVA_EM);
        tl.addLabel("chegada", ">0.35")
          .fromTo(".grito", { xPercent: 60, autoAlpha: 1 }, { xPercent: -130, duration: 1.7 }, "chegada-=2.35")
          .to(".visor", { yPercent: 105, duration: 0.5, ease: "power2.in" }, "chegada+=.1")
          .to(e, { subida: 1, duration: 2, ease: "power2.inOut" }, "chegada")
          .to(e, { imersao: 0, duration: 0.8, ease: "power2.out" }, "chegada+=.1")
          .to(e, { respiro: 0, duration: 0.8 }, "chegada+=.7")
          .from(".hero-chegada .linha > span", { yPercent: 110, duration: 0.7, stagger: 0.1, ease: "power3.out" }, "chegada+=1.35")
          .from(".hero-chegada p", { autoAlpha: 0, y: 20, duration: 0.5 }, "chegada+=1.75")
          .set({}, {}, ">0.7");
        // Da capa ao filme: clique ou toque na capa leva até ele. A rolagem normal continua valendo.
        let viagem: gsap.core.Tween | undefined;
        const naCapa = () => window.scrollY < 8;
        const irAoFilme = () => {
          const st = tl.scrollTrigger!, o = { y: window.scrollY };
          viagem?.kill();
          viagem = gsap.to(o, { y: st.start + (FILME_EM / tl.duration()) * (st.end - st.start), duration: 1.2, ease: "power2.out", onUpdate: () => window.scrollTo({ top: o.y, behavior: "instant" }) });
        };
        const palco = $(".hero-palco"), pararViagem = () => { viagem?.kill(); };
        const clicou = () => { if (naCapa()) irAoFilme(); };

        // Android: o Chrome só libera som quando o dedo sai da tela sem que ele mesmo tenha rolado a página.
        // O primeiro deslizar na capa é conduzido aqui: acompanha o dedo e, ao soltar, segue até o filme já com a trilha.
        const conduz = !CSS.supports("-webkit-touch-callout", "none") && !!navigator.userActivation;
        let dedo = 0, partida = 0, puxando = false;
        const armar = () => { palco.style.touchAction = conduz && naCapa() && !navigator.userActivation.hasBeenActive ? "pinch-zoom" : ""; };
        const encostou = (ev: PointerEvent) => {
          pararViagem();
          puxando = ev.pointerType === "touch" && ev.isPrimary && palco.style.touchAction !== "";
          dedo = ev.clientY;
          partida = window.scrollY;
        };
        const puxou = (ev: PointerEvent) => { if (puxando && ev.isPrimary) window.scrollTo({ top: Math.max(0, partida + dedo - ev.clientY), behavior: "instant" }); };
        const soltou = (ev: PointerEvent) => {
          if (!puxando || !ev.isPrimary) return;
          puxando = false;
          palco.style.touchAction = "";
          if (ev.type === "pointerup" && dedo - ev.clientY > 20) irAoFilme();
        };
        armar();

        // Computador: rodinha e trackpad não contam como gesto, e sem gesto o navegador deixa o filme mudo.
        // A capa espera o primeiro clique ou tecla; quem tenta rolar antes vê o botão "Entrar" chamar.
        const comMouse = matchMedia("(hover: hover) and (pointer: fine)").matches && !!navigator.userActivation;
        const entrar = $(".hero-entrar"), semGesto = () => comMouse && !navigator.userActivation.hasBeenActive;
        let chamada: Animation | undefined;
        const segurar = (ev: WheelEvent) => {
          if (!naCapa() || !semGesto() || ev.deltaY <= 0 || ev.ctrlKey) return;
          ev.preventDefault();
          if (chamada?.playState !== "running") chamada = entrar.animate([{ scale: 1 }, { scale: 1.16, background: "var(--branco)", color: "var(--preto)" }, { scale: 1 }], { duration: 520, easing: "ease-out" });
        };
        // Recarregar a página no meio da hero volta para a capa: o navegador esquece o gesto.
        const recomecar = () => requestAnimationFrame(() => { if (semGesto() && !location.hash && window.scrollY < tl.scrollTrigger!.end) window.scrollTo({ top: 0, behavior: "instant" }); });
        if (document.readyState === "complete") recomecar();
        else window.addEventListener("load", recomecar, { once: true });
        window.addEventListener("wheel", segurar, { passive: false });
        window.addEventListener("scroll", armar, { passive: true });
        window.addEventListener("wheel", pararViagem, { passive: true });
        palco.addEventListener("click", clicou);
        palco.addEventListener("pointerdown", encostou);
        palco.addEventListener("pointermove", puxou);
        palco.addEventListener("pointerup", soltou);
        palco.addEventListener("pointercancel", soltou);

        // Sair da aba e voltar no meio da página não pode deixar o rastro ligado.
        const soltar = () => { rapidez = 0; pedir(); };
        ScrollTrigger.addEventListener("scrollEnd", soltar);
        return () => {
          preso = false;
          pararViagem();
          palco.style.touchAction = "";
          window.removeEventListener("load", recomecar);
          window.removeEventListener("wheel", segurar);
          window.removeEventListener("scroll", armar);
          window.removeEventListener("wheel", pararViagem);
          palco.removeEventListener("click", clicou);
          palco.removeEventListener("pointerdown", encostou);
          palco.removeEventListener("pointermove", puxou);
          palco.removeEventListener("pointerup", soltou);
          palco.removeEventListener("pointercancel", soltou);
          ScrollTrigger.removeEventListener("scrollEnd", soltar);
        };
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        e.desenho = 1;
        naTela = false; // quem cuida da cor do cabeçalho aqui é o filmeSolto
        filmeSolto();
        pedir();
        return () => { naTela = true; };
      });

      return () => {
        vivo = false;
        cancelAnimationFrame(pedido);
        observador.disconnect();
        mm.revert();
        cena.fechar();
      };
    },
    { scope: raiz },
  );

  return (
    <section className="hero" ref={raiz} id="topo" data-tom="limao">
      <div className="hero-palco">
        <Filme
          adiantar
          som
          className="hero-filme"
          video={{ deitado: "/video/time-deitado.mp4", emPe: "/video/time-celular.mp4" }}
          imagem={{ deitado: "/video/time-deitado.webp", emPe: "/video/time-celular.webp" }}
          rotulo="Seis atletas do time em prova e treino. A cada rosto, a imagem congela e mostra nome, medidas e resultados. Com trilha sonora."
        />
        <canvas ref={tela} aria-hidden="true" />
        <h1 className="so-leitor">LETZ Hybrid Club, time brasileiro de HYROX. Powered by HTC.</h1>

        <div className="hero-capa">
          <div className="hero-marca">
            <div className="hero-molde"><Simbolo /><Nome /></div>
          </div>
          <div className="hero-pe">
            <p className="hero-frase"><span>O time que reúne os melhores atletas de HYROX do Brasil.</span></p>
            <button type="button" className="hero-entrar">Entrar<IconeSom ligado /></button>
          </div>
        </div>
        <Nome className="hero-nome" />

        <div className="grito titulo" aria-hidden="true">Vaai kvlo</div>

        <div className="visor" aria-hidden="true">
          <div className="splits">{SPLITS.map((s) => <i key={s.nome} />)}</div>
          <div className="visor-grade">
            <div className="visor-nome">
              <span className="mono" data-v="etapa" />
              <strong className="titulo" data-v="nome" />
            </div>
            <div className="visor-relogio"><span className="mono">Tempo de prova</span><strong className="mono" data-v="relogio">00:00</strong></div>
            <div className="visor-posicao"><span className="mono">Posição entre {PROVA.largaram}</span><strong className="mono" data-v="posicao" /></div>
            <div className="visor-prova"><span className="mono">{PROVA.prova}, {PROVA.data}</span><span>{PROVA_DUPLA}, {PROVA.formato}</span><span data-v="quem" /></div>
          </div>
        </div>

        <div className="hero-chegada">
          <div className="hero-chegada-molde" />
          <div className="hero-chegada-texto">
            <h2 className="titulo">
              {["O esporte", "cresce com", "quem leva", "gente junto."].map((l) => <span className="linha" key={l}><span>{l} </span></span>)}
            </h2>
            <p>Performance, cultura e comunidade em movimento.</p>
          </div>
        </div>
      </div>
      <a className="pular mono" href="#time">Pular para o time</a>
    </section>
  );
}

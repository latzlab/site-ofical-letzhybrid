import { useEffect, useRef, useState } from "react";
import { marcasDe, relogio, SPLITS, type Atleta, type Resultado } from "../lib/dados";
import { COM_MOVIMENTO } from "../lib/movimento";
import { IconeInstagram } from "./Marca";

/** Os 16 splits com a largura do tempo real. O limão marca a melhor posição, ou o split escolhido. */
function Prova({ r }: { r: Resultado }) {
  const melhor = r.posicoes.indexOf(Math.min(...r.posicoes));
  const [aberto, setAberto] = useState(melhor);
  return (
    <div className="prova" data-entra="" onPointerLeave={(e) => e.pointerType === "mouse" && setAberto(melhor)}>
      <p className="prova-leitura mono" aria-live="polite">
        <span>{SPLITS[aberto].nome}</span>
        <span>{relogio(r.acumulado[aberto])} de prova</span>
        <span>passou em {r.posicoes[aberto]}º</span>
      </p>
      <div className="prova-barra">
        {SPLITS.map((s, i) => (
          <button
            key={s.nome}
            type="button"
            data-agora={i === aberto || undefined}
            style={{ flexGrow: r.acumulado[i] - (r.acumulado[i - 1] ?? 0) }}
            aria-label={`${s.nome}: ${relogio(r.acumulado[i])} de prova, passou em ${r.posicoes[i]}º`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setAberto(i)}
            onFocus={() => setAberto(i)}
            onClick={() => setAberto(i)}
          />
        ))}
      </div>
    </div>
  );
}

function Video({ a }: { a: Atleta }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (matchMedia(COM_MOVIMENTO).matches) ref.current!.play().catch(() => {});
  }, []);
  return (
    <video ref={ref} controls muted loop playsInline preload="metadata" poster={`/video/atletas/${a.chave}.webp`} aria-label={`Vídeo de ${a.nome.join(" ")}`}>
      <source src={`/video/atletas/${a.chave}.mp4`} type="video/mp4" />
    </video>
  );
}

const Seta = ({ volta = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d={volta ? "M20 12H4m7-7-7 7 7 7" : "M4 12h16m-7-7 7 7-7 7"} /></svg>
);

/** O perfil do atleta: vídeo, nome, Instagram, informações básicas, resultados e fotos. */
export function Ficha({ a, sair, vizinho }: { a: Atleta; sair: () => void; vizinho: (passo: number) => void }) {
  const marcas = marcasDe(a);
  const info = [a.lugar, a.oficio, a.desde && `HYROX desde ${a.desde}`].filter(Boolean);
  const fotos = (a.album ?? []).map((f, i) => ({ ...f, src: `/fotos/${a.chave}-${i + 1}.webp` }));
  const album = a.video ? fotos : fotos.slice(1);
  return (
    <article className="ficha-grade">
      <button type="button" className="ficha-fecha" onClick={sair} aria-label="Fechar">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 5 14 14M19 5 5 19" /></svg>
      </button>
      <header className="ficha-topo">
        <img className="ficha-3x4" src={`/fotos/${a.chave}-3x4.webp`} alt="" width={480} height={640} />
        <h3 className="ficha-nome titulo" id="ficha-nome">
          {a.nome.map((n) => <span className="linha" key={n}><span>{n} </span></span>)}
        </h3>
        {info.length > 0 && <p className="ficha-info" data-entra="">{info.map((i) => <span key={String(i)}>{i}</span>)}</p>}
        {a.instagram && (
          <a className="ficha-insta" data-entra="" href={`https://www.instagram.com/${a.instagram}/`} target="_blank" rel="noreferrer" aria-label={`Instagram de ${a.nome.join(" ")}: @${a.instagram}`}>
            <IconeInstagram />
            @{a.instagram}
          </a>
        )}
      </header>
      <div className="ficha-midia">{a.video ? <Video a={a} /> : <img src={fotos[0].src} alt={fotos[0].alt} />}</div>
      <div className="ficha-corpo">
        {a.frase && <blockquote className="ficha-frase" data-entra="">{a.frase}</blockquote>}
        {marcas.length > 0 && (
          <ul className="ficha-marcas" aria-label="Resultados">
            {marcas.map((m) => (
              <li key={m.prova + m.formato} data-entra="">
                <strong className="mono">{m.valor}</strong>
                <p><b>{m.formato}</b> {m.prova}{m.nota && <span>{m.nota}</span>}</p>
                <a href={m.link} target="_blank" rel="noreferrer" aria-label={`Ver resultado: ${m.formato}, ${m.prova}`}>Ver resultado</a>
              </li>
            ))}
          </ul>
        )}
        {a.resultado && <Prova r={a.resultado} />}
        {album.length > 0 && (
          <ul className="ficha-album" aria-label="Fotos" data-entra="">
            {album.map((f) => <li key={f.src} style={{ "--forma": f.forma } as React.CSSProperties}><img src={f.src} alt={f.alt} loading="lazy" /></li>)}
          </ul>
        )}
        <nav className="ficha-passa" aria-label="Outros atletas" data-entra="">
          <button type="button" onClick={() => vizinho(-1)}><Seta volta /> Anterior</button>
          <button type="button" onClick={() => vizinho(1)}>Próximo <Seta /></button>
        </nav>
      </div>
    </article>
  );
}

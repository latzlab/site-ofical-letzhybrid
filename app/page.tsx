import { Hero } from "../componentes/Hero";
import { Fecho, Fundadores, Htc, Manifesto } from "../componentes/Secoes";
import { Time } from "../componentes/Time";
import { Topo } from "../componentes/Topo";

export default function Pagina() {
  return (
    <>
      <Topo />
      <main>
        <Hero />
        <Manifesto />
        <Time />
        <Fundadores />
        <Htc />
      </main>
      <Fecho />
    </>
  );
}

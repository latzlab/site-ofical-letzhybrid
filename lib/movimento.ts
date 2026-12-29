import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.config({ nullTargetWarn: false }); // nem todo atleta tem resultado
gsap.registerPlugin(ScrollTrigger, useGSAP);
// A barra de endereço do celular muda a altura da tela o tempo todo; não recalcular por isso.
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, useGSAP };
export const COM_MOVIMENTO = "(prefers-reduced-motion: no-preference)";

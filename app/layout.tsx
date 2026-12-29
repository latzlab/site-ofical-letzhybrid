import type { Metadata, Viewport } from "next";
import { Archivo, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Brandbook: Archivo 900 com largura 125% nos títulos, mono nos números e PP Neue Montreal no texto.
// Inter Tight é a substituta indicada no próprio brandbook enquanto não há os arquivos da PP Neue Montreal.
const titulo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-titulo" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono" });
const texto = Inter_Tight({ subsets: ["latin"], variable: "--f-texto" });

const descricao = "O time que reúne os melhores atletas de HYROX do Brasil. Powered by HTC.";
// Domínio próprio em NEXT_PUBLIC_SITE_URL; sem ele, o endereço de produção que a Vercel informa.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3297")),
  title: "LETZ Hybrid Club, time brasileiro de HYROX",
  description: descricao,
  icons: { icon: "/marca/simbolo.svg" },
  openGraph: { title: "LETZ Hybrid Club", description: descricao, locale: "pt_BR", type: "website", images: ["/marca/link.png"] },
};
export const viewport: Viewport = { themeColor: "#0A0A0B", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-tom="limao" className={`${titulo.variable} ${mono.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}

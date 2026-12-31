# Site do LETZ Hybrid Club

Onepage do time de HYROX, powered by HTC. Next.js 16, React 19 e GSAP. A logo da hero é desenhada por um shader WebGL próprio.

## Rodar
```bash
npm install
npm run dev     # http://localhost:3297
npm run build   # versão de produção
npm run tipos   # confere os tipos
```

## Onde mexer
| O quê | Arquivo |
| --- | --- |
| Atletas, resultados, fundadores e os 16 splits | `lib/dados.ts` |
| Roteiro da hero (tempos da rolagem) | `componentes/Hero.tsx` |
| Filme da hero e vídeo da HTC (tocar, pausar, carregar) | `componentes/Filme.tsx` |
| Desenho do símbolo, foto e desfoque | `lib/cena.ts` e `lib/fio.ts` |
| Grade com as 3x4 dos atletas, abertura e fechamento da ficha | `componentes/Time.tsx` |
| Ficha do atleta: vídeo, Instagram, resultados, splits e fotos | `componentes/Ficha.tsx` |
| Manifesto, fundadores, HTC e fechamento | `componentes/Secoes.tsx` |
| Cores e layout | `app/globals.css` |

## Vídeos com a ficha congelada
No rosto do atleta o vídeo para por 3 segundos, mostra nome, altura, peso e resultados, e volta do mesmo ponto.
```bash
npm run fichas                     # tudo: um vídeo por atleta e os dois filmes da hero
npm run fichas -- --so=cadu        # só um atleta (não refaz o filme)
npm run fichas -- --hero           # só o filme da hero (celular e computador)
npm run fichas -- --sem-medidas    # sem altura e peso
npm run videos                     # versão leve, para a ficha do atleta no site (aceita --so=cadu)
npm run htc                        # vídeo da sessão da HTC
```
- Textos e momento do congelamento: `scripts/ficha/fichas.json`. Desenho e tempos do efeito: `scripts/ficha/ficha.html`. Som: `scripts/ficha/som.mjs`.
- Filme da hero e trilha: `scripts/ficha/filme.json`. O som é só o de `trilha-do-video-hero.mp4`, sem o áudio dos atletas. Os tempos são segundos da música: cada atleta congela numa batida e solta três batidas depois. Para trocar a música, troque o arquivo, acerte os tempos e rode `npm run fichas -- --hero`.
- O filme abre com som. O navegador exige um gesto antes: no iPhone vale encostar o dedo na capa para rolar (`Filme.tsx`); no Android o primeiro deslizar da capa é conduzido pelo site, porque a rolagem normal não conta (`Hero.tsx`); no computador a rodinha não conta, então a capa segura a rolagem até o primeiro clique ou tecla e mostra o botão "Entrar".
- Os vídeos prontos saem em `../Conteudo-Atletas/<atleta>/`, com `-com-ficha` no nome. Os originais não mudam.
- Altura ou peso `null` não aparece na ficha.
- Precisa de macOS (o recorte do atleta usa o Apple Vision), ffmpeg e Swift. O vídeo da HTC vem do projeto do HTC Ibirapuera; outra pasta: `HTC_VIDEOS=<pasta>`.

## Atletas
A grade mostra todos os nomes de `TIME`, em `lib/dados.ts`. Quem tem `foto: true` abre a ficha ao clicar; quem não tem aparece como "Em breve". Cada ficha tem endereço próprio, como `/#bueno`. A grade fecha com 14 nomes e o quadro da logo (`.grade-marca`, em `app/globals.css`): ao mudar o número de nomes, conferir a última linha.

Para completar um atleta:
1. O atleta conclui o cadastro e autoriza o uso da imagem.
2. Em `dados/fotos.json`, uma linha com `uso: "retrato"` (a 3x4) e uma `uso: "album"` para cada foto da ficha. O `arquivo` é o id da foto no cadastro. Na 3x4, `rosto` é o centro x, o centro y e a altura do rosto, em fração da imagem: o script iguala o tamanho da cabeça e a luz.
3. `npm run fotos`. O script só lê o cadastro e recusa quem não autorizou.
4. Se houver vídeo: ficha em `scripts/ficha/fichas.json`, depois `npm run fichas -- --so=<chave>` e `npm run videos -- --so=<chave>`.
5. Em `lib/dados.ts`: `foto`, `video`, `instagram`, lugar, profissão, `marcas` (resultado com o link da página onde pode ser conferido) e `album`.

Sem foto no cadastro, a 3x4 pode sair de um quadro do vídeo do atleta (`video` e `tempo` em `dados/fotos.json`).

O script usa a credencial guardada em `../cadastro-atletas/.env.producao`. Se um atleta retirar a autorização, tirar das duas listas e rodar de novo: as fotos dele saem da pasta. O vídeo em `public/video/atletas/` é apagado à mão.

## Regras
- Número só entra se puder ser conferido em página pública.
- Logo do clube: uma cor só, sem contorno, degradê ou distorção.
- Logo da HTC: não girar, distorcer nem encostar elementos.

## Publicação
Vercel, projeto `site-oficial-letz-hybrid`: `vercel deploy --prod` nesta pasta. Com domínio próprio, definir `NEXT_PUBLIC_SITE_URL` (usado na imagem do link compartilhado).

Ficam só no computador, fora deste repositório: `dados/` (lista de fotos do cadastro), `trilha-do-video-hero.mp4` (o render do filme precisa dela) e `NOTAS-INTERNAS.md` (pendências). O site compila sem eles.

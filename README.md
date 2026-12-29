# Kraken Energy Drink

Site de uma página, estático, feito com Vite, CSS e JavaScript puro. O three.js entra só no tentáculo da abertura.

```
npm install
npm run dev       # desenvolvimento
npm run build     # gera dist/, pronta para publicar em qualquer hospedagem estática
npm run previa    # gera previa/index.html, um arquivo único que abre com dois cliques
npm run publicar  # gera dist/ e envia para o branch gh-pages, que alimenta o GitHub Pages
```

## Onde mexer

- `src/sabores.js`: nomes, cores e frases de cada sabor, e `LINK_COMPRAR`. Com o link vazio, o botão "Comprar" não aparece.
- `ENDERECO`, no mesmo arquivo: endereço público, usado na imagem do link (`public/og.jpg`). Se mudar de domínio, troque também o link de `public/404.html`.
- `src/tentaculo.js`: forma e material do tentáculo 3D.
- `public/latas/`: recortes das latas. `-macro` é a versão grande da seção "A lata".

## Direção

O elemento central é a lata presa pelo tentáculo. Cada sabor é uma cor chapada na tela toda, e a inclinação dos botões vem da placa do rótulo.

## Movimento

Referências: [emilkowalski/skills](https://github.com/emilkowalski/skills) e [impeccable](https://github.com/pbakaus/impeccable).

| Onde | O que dispara | O que muda | Para que serve | Com movimento reduzido |
|---|---|---|---|---|
| Abertura | Rolagem | O tentáculo desenrola e solta a lata | Cumpre o "Solte o Kraken" | Tentáculo parado |
| Abertura até os cartões | Rolagem | A lata viaja até o cartão do sabor escolhido | Liga a escolha ao produto | A lata já está no cartão |
| Troca de sabor | Clique ou teclado | A cor abre a partir da lata, a lata é trocada e o tentáculo aperta de novo | Mostra o que mudou | Troca suave de opacidade |
| Tentáculo | Rolagem ou ponteiro | Ondulação leve, que para após 5 s sem interação | Dá vida ao monstro | Sem ondulação |
| Botões e latas | Pressionar ou passar o mouse | Escala 0,97 ou deslocamento curto | Resposta ao toque | Sem deslocamento |

Sem WebGL, a página funciona igual, só com a foto da lata.

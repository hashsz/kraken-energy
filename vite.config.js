import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, existsSync } from 'node:fs';
import { SABORES, LINK_COMPRAR, ENDERECO } from './src/sabores.js';

const img = (s, extra = '') => `<img src="./latas/${s.id}.webp" alt="" width="432" height="1100" loading="lazy" decoding="async"${extra} />`;

// Os botões de sabor já saem prontos no HTML, a partir de src/sabores.js
const sabores = {
  name: 'sabores',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html
      .replaceAll('%ENDERECO%', ENDERECO)
      .replace('<!--seletor-->', SABORES.map((s, i) => `<button type="button" data-sabor="${s.id}" aria-pressed="${!i}"><span>${s.nome}</span></button>`).join(''))
      .replace('<!--cartoes-->', SABORES.map((s, i) => `
        <button type="button" class="cartao" data-sabor="${s.id}" aria-pressed="${!i}" style="--c:${s.claro};--f:${s.fundo}">
          <span class="cartao-nome">${s.nome}</span>
          <span class="vaga">${img(s)}</span>
          <span class="cartao-pe"><span>${s.rotulo}</span><span class="estado"><span class="nao">Escolher</span><span class="sim">Escolhido</span></span></span>
        </button>`).join(''))
      .replace('<!--fila-->', SABORES.map((s) => `
        <button type="button" data-soltar="${s.id}">${img(s)}<span>${s.nome}</span></button>`).join(''))
      .replace('<!--comprar-->', LINK_COMPRAR ? `<a class="botao comprar" href="${LINK_COMPRAR}">Comprar</a>` : ''),
  },
};

// `npm run previa`: um único arquivo HTML com tudo embutido, para abrir sem servidor
const embutir = {
  name: 'embutir', enforce: 'post',
  generateBundle(_, pacote) {
    const h = pacote['index.html']; if (!h) return;
    // cada imagem entra uma vez só; o resto aponta para ela
    const dados = {};
    let s = String(h.source).replace(/<link rel="preload"[^>]*>/g, '').replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(readFileSync('public/favicon.svg', 'utf8'))}">`);
    s = s.replace(/src="\.\/latas\/([\w-]+)\.webp"/g, 'data-l="$1"');
    for (const { id } of SABORES) for (const n of [id, `${id}-macro`]) if (existsSync(`public/latas/${n}.webp`)) dados[n] = readFileSync(`public/latas/${n}.webp`).toString('base64');
    const boot = `<script>window.__LATAS=(function(d){var o={};for(var k in d){var b=atob(d[k]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);o[k]=URL.createObjectURL(new Blob([u],{type:'image/webp'}))}document.querySelectorAll('[data-l]').forEach(function(e){e.src=o[e.dataset.l]});return o})(${JSON.stringify(dados)})</script>`;
    h.source = s.replace('</body>', () => `${boot}</body>`);
  },
};

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'previa' ? [sabores, viteSingleFile(), embutir] : [sabores],
  build: mode === 'previa' ? { outDir: 'previa', copyPublicDir: false, chunkSizeWarningLimit: 2000 } : { chunkSizeWarningLimit: 700 },
}));

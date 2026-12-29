import { SABORES } from './sabores.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const vaivem = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const SAIDA = 'cubic-bezier(0.23, 1, 0.32, 1)';
const foto = (id) => window.__LATAS?.[id] ?? `./latas/${id}.webp`;

const raiz = document.documentElement;
const abertura = $('.abertura'), vagaInicio = $('.vaga-inicio'), viajante = $('.viajante'), tela = $('.tentaculo');
const fundo = $('.fundo'), macro = $('[data-macro]'), agarra = $('[data-agarra]');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

let atual = SABORES[0];
let tentaculo = null;
let med = {};              // medidas da página, refeitas só quando ela muda de tamanho
let pouso = 0;             // 0 = na abertura, 1 = no cartão
let aperto = 0, velAperto = 0, alvoAperto = 1;
let vida = 0, ultimoGesto = 0;
let pedido = 0, antes = 0;

/* ---------- medidas ---------- */
function medir() {
  const y = scrollY, l = raiz.clientWidth, a = abertura.firstElementChild.offsetHeight;
  const r = vagaInicio.getBoundingClientRect(), palco = abertura.firstElementChild.getBoundingClientRect();
  const c = $(`.cartao[data-sabor="${atual.id}"] .vaga`).getBoundingClientRect();
  const cartao = { x: c.left + c.width / 2, y: c.top + y + c.height / 2, alt: c.height };
  const inicio = { x: r.left + r.width / 2, y: r.top - palco.top + r.height / 2, larg: r.width, alt: r.height };
  const pino = abertura.offsetHeight - a;
  med = { l, a, inicio, cartao, pino, s0: pino * 0.62, s1: Math.max(pino + a * 0.5, cartao.y - a * 0.54) };
  viajante.style.width = `${inicio.larg}px`; viajante.style.height = `${inicio.alt}px`;
  tentaculo?.tamanho(l, a);
  acordar();
}

/* ---------- quadro ---------- */
function acordar() { if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(quadro); } }

function posicionar(y) {
  const { inicio, cartao, s0, s1 } = med;
  const parado = calmo.matches;
  pouso = parado ? 0 : lim((y - s0) / (s1 - s0));
  const t = vaivem(pouso), solto = pouso >= 1 || parado;
  let x, py, esc, giro = 0;
  if (parado) { x = inicio.x; py = inicio.y; esc = 1; }
  else if (solto) { x = cartao.x; py = cartao.y; esc = cartao.alt / inicio.alt; }
  else {
    x = mix(inicio.x, cartao.x, t); py = mix(inicio.y, cartao.y - s1, t);
    esc = mix(1, cartao.alt / inicio.alt, t); giro = Math.sin(pouso * Math.PI) * -11;
  }
  viajante.style.position = solto ? 'absolute' : 'fixed';
  viajante.style.transform = `translate3d(${x - inicio.larg / 2}px, ${py - inicio.alt / 2}px, 0) rotate(${giro}deg) scale(${esc})`;
}

function quadro(agora) {
  pedido = 0;
  const dt = Math.min((agora - antes) / 1000, 0.05); antes = agora;
  const y = scrollY;
  posicionar(y);
  if (!tentaculo) return;
  const solta = calmo.matches ? 0 : lim(y / (med.pino + med.a * 0.12));
  // mola do aperto: troca de sabor afrouxa o braço e ele volta a fechar
  if (calmo.matches) aperto = 1;
  else { const f = 120 * (alvoAperto - aperto) - 17 * velAperto; velAperto += f * dt; aperto += velAperto * dt; }
  const querVida = !calmo.matches && agora - ultimoGesto < 5000 ? 1 : 0;
  vida += (querVida - vida) * (1 - Math.exp(-dt * 1.6));
  const visivel = solta < 1;
  tela.style.visibility = visivel ? 'visible' : 'hidden';
  if (!visivel) return;
  tentaculo.desenhar({ ...med.inicio, solta, aperto, vida }, agora / 1000, dt || 1);
  const movendo = Math.abs(alvoAperto - aperto) > 0.002 || Math.abs(velAperto) > 0.01 || vida > 0.01 || agora - ultimaTroca < 900;
  if (movendo && !document.hidden) acordar();
}

/* ---------- troca de sabor ---------- */
let ultimaTroca = -1e4, versao = 0;
function trocar(id) {
  if (id === atual.id) return;
  const de = SABORES.indexOf(atual); atual = SABORES.find((s) => s.id === id);
  const sentido = SABORES.indexOf(atual) > de ? 1 : -1;
  raiz.dataset.sabor = id;
  $('meta[name="theme-color"]').content = atual.claro;
  $$('[data-sabor][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sabor === id));
  agarra.textContent = atual.agarra;
  macro.src = foto(`${id}-macro`); macro.alt = `Rótulo da lata ${atual.nome} de perto, com o tridente cercado por tentáculos`;

  pintar();
  trocarLata(sentido);
  tentaculo?.cores(atual);
  ultimaTroca = ultimoGesto = performance.now();
  if (pouso < 1) { velAperto = -9; }
  medir();
}

// A cor nova abre a partir da lata e toma o fundo inteiro
function pintar() {
  const { x, y } = med.inicio, raio = Math.hypot(Math.max(x, med.l - x), Math.max(y, med.a - y));
  const camada = document.createElement('div'); camada.style.backgroundColor = atual.claro; fundo.append(camada);
  const fim = () => { while (fundo.firstChild !== camada && camada.isConnected) fundo.firstChild.remove(); };
  const p = calmo.matches || scrollY > med.a * 1.5
    ? camada.animate({ opacity: [0, 1] }, { duration: 200 })
    : camada.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] }, { duration: 800, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' });
  p.finished.then(fim, () => {});
}

async function trocarLata(sentido) {
  const v = ++versao, nova = new Image(432, 1100); nova.alt = ''; nova.src = foto(atual.id);
  try { await nova.decode(); } catch { /* segue com o carregamento normal */ }
  if (v !== versao) return;
  const velhas = [...viajante.children];
  viajante.append(nova);
  if (pouso >= 1) { velhas.forEach((o) => o.remove()); return; }
  const anda = calmo.matches ? 0 : 16 * sentido;
  velhas.forEach((o) => {
    const agora = getComputedStyle(o);
    o.animate([{ transform: agora.transform, opacity: agora.opacity }, { transform: `translateY(${-anda}%)`, opacity: 0 }], { duration: 240, easing: SAIDA, fill: 'forwards' })
      .finished.then(() => o.remove(), () => {});
  });
  nova.animate([{ transform: `translateY(${anda}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: SAIDA });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-sabor], button[data-soltar]');
  if (!b) return;
  trocar(b.dataset.sabor ?? b.dataset.soltar);
  if (b.dataset.soltar) {
    scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' });
    $(`.seletor [data-sabor="${atual.id}"]`).focus({ preventScroll: true });
  }
});

/* ---------- início ---------- */
addEventListener('scroll', () => { ultimoGesto = performance.now(); acordar(); }, { passive: true });
addEventListener('pointermove', () => { ultimoGesto = performance.now(); if (scrollY < med.a) acordar(); }, { passive: true });
document.addEventListener('visibilitychange', () => !document.hidden && acordar());
calmo.addEventListener('change', medir);
new ResizeObserver(medir).observe(document.body);
raiz.classList.add('js');
medir();
document.fonts.ready.then(medir);

async function ligarTentaculo() {
  try {
    const { criarTentaculo } = await import('./tentaculo.js');
    tentaculo = criarTentaculo(tela);
    tentaculo.cores(atual, true);
    tela.addEventListener('webglcontextlost', () => { tentaculo = null; tela.style.visibility = 'hidden'; });
    ultimoGesto = performance.now();
    medir();
    tela.classList.add('pronto');
  } catch { tela.remove(); /* sem WebGL a página segue completa, só com a foto da lata */ }
}
if (document.readyState === 'complete') ligarTentaculo(); else addEventListener('load', ligarTentaculo);

import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OrthographicCamera, PCFShadowMap, PMREMGenerator,
  RepeatWrapping, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Tentáculo 3D em volta da foto da lata. A cena usa pixels como unidade, e um cilindro
// invisível no lugar da lata esconde o que passa por trás e recebe a sombra do que passa na frente.
const ANEIS = 220, LADOS = 28, VENTOSAS = 80;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function texturaPele() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = r() * 256, y = r() * 256, s = 2 + r() * 7, v = r() > 0.5 ? 255 : 0;
    const d = g.createRadialGradient(x, y, 0, x, y, s);
    d.addColorStop(0, `rgba(${v},${v},${v},.35)`); d.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = d; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 16); return t;
}

export function criarTentaculo(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const cena = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const ambiente = new RoomEnvironment();
  cena.environment = pmrem.fromScene(ambiente, 0.03).texture; cena.environmentIntensity = 0.38;
  pmrem.dispose();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 6000); camera.position.z = 3000;
  const luz = new DirectionalLight('#fff', 2.6); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.radius = 7; luz.shadow.bias = -0.002;
  cena.add(luz, luz.target);

  // Malha do braço
  const geo = new BufferGeometry();
  const total = (ANEIS + 1) * (LADOS + 1);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), cor = new Float32Array(total * 3);
  const idx = [];
  for (let i = 0; i <= ANEIS; i++) for (let j = 0; j <= LADOS; j++) {
    const k = i * (LADOS + 1) + j; uv[k * 2] = j / LADOS; uv[k * 2 + 1] = i / ANEIS;
    if (i < ANEIS && j < LADOS) idx.push(k, k + 1, k + LADOS + 1, k + 1, k + LADOS + 2, k + LADOS + 1);
  }
  geo.setIndex(idx);
  for (const [n, a, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', cor, 3]]) {
    const b = new BufferAttribute(a, t); if (n !== 'uv') b.setUsage(DynamicDrawUsage); geo.setAttribute(n, b);
  }
  const pele = texturaPele();
  const matBraco = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.22, bumpMap: pele, bumpScale: 2.2 });
  const braco = new Mesh(geo, matBraco); braco.castShadow = true; braco.receiveShadow = true; braco.frustumCulled = false;

  // Ventosa: anel com fundo afundado
  const perfil = [[0, 0.1], [0.34, 0.12], [0.5, 0.3], [0.62, 0.5], [0.8, 0.54], [0.96, 0.4], [1, 0.1], [0.96, -0.3]].reverse().map(([x, y]) => new Vector2(x, y));
  const matVent = new MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const vent = new InstancedMesh(new LatheGeometry(perfil, 20), matVent, VENTOSAS * 2); vent.frustumCulled = false; vent.receiveShadow = true;

  // Perfil da lata (raio e altura relativos), só para oclusão e sombra
  const lata = new Mesh(
    new LatheGeometry([[0, -0.5], [0.76, -0.49], [0.93, -0.455], [1, -0.43], [1, 0.39], [0.95, 0.425], [0.84, 0.475], [0.83, 0.495], [0, 0.495]].map(([x, y]) => new Vector2(x, y)), 48),
    new ShadowMaterial({ opacity: 0.55 }),
  );
  lata.receiveShadow = true;
  // materiais transparentes são desenhados por último, então a oclusão fica em uma malha opaca que só grava profundidade
  const oclusor = new Mesh(lata.geometry, new MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
  oclusor.renderOrder = -1; lata.add(oclusor);
  cena.add(lata, braco, vent);

  const P = Array.from({ length: ANEIS + 1 }, () => new Vector3());
  const T = P.map(() => new Vector3()), N = P.map(() => new Vector3()), B = P.map(() => new Vector3());
  const raio = new Float32Array(ANEIS + 1);
  const alvo = { pele: new Color('#17120d'), ventosa: new Color('#e9b23a') };
  const atual = { pele: alvo.pele.clone(), ventosa: alvo.ventosa.clone() };
  const v = new Vector3(), esc = new Vector3(), w = new Vector3(), q = new Vector3(), m = new Matrix4(), c = new Color();
  let L = 1, A = 1;

  function curva(e, tempo) {
    // e: { x, y, larg, alt, solta (0..1), aperto (0..1), vida (0..1) }
    const R = e.larg / 2, H = e.alt;
    const cx = e.x - L / 2, cy = A / 2 - e.y;
    const u = 1 - suave(0.02, 0.66, e.solta);          // 1 enrolado, 0 desenrolado
    const foge = suave(0.45, 1, e.solta);              // volta para o fundo
    const folga = (1 - e.aperto) * 0.35;
    const s0 = 0.27, s1 = 0.84;                        // encosta na lata; começa a ponta
    const T0 = 0.78, VOLTA = 7.9;                      // ângulo de chegada e quanto enrola (rad)
    const estreita = L < 600 || L <= A;
    const helice = (k, r, p) => {
      // embaixo cruza a frente, sobe por trás e reaparece em cima, sem cobrir o rótulo
      const ang = T0 - VOLTA * u * k;
      const abre = (1 - u) * (0.12 + 2.1 * k) + folga * (0.3 + k);
      const ro = R * (1 + abre) + r * 0.84;
      const onda = Math.sin(tempo * 1.1 + k * 5) * e.vida * k * e.larg * (0.012 + 0.05 * (1 - u));
      const y = mix(-0.462, 0.425, suave(0.25, mix(1.2, 0.74, u), k)) * H + (1 - u) * k * H * 0.06 + onda;
      p.set(Math.sin(ang) * ro, y, Math.cos(ang) * ro);
      p.y -= p.z * 0.13;                               // leve vista de cima, como na foto
    };
    for (let i = 0; i <= ANEIS; i++) {
      const s = i / ANEIS;
      raio[i] = e.larg * (0.17 * Math.pow(1 - s, 0.8) + 0.02) * (s > 0.985 ? Math.sqrt(lim((1 - s) / 0.015, 0.02)) : 1);
      if (s >= s0 && s <= s1) helice((s - s0) / (s1 - s0), raio[i], P[i]);
    }
    // raiz: vem de fora da tela e chega tangente à lata
    const i0 = Math.ceil(s0 * ANEIS), i1 = Math.floor(s1 * ANEIS);
    const ini = P[i0]; v.subVectors(P[i0], P[i0 + 1]).normalize();
    const ax = estreita ? L / 2 - cx + e.larg * 0.35 : R * 3.5, ay = estreita ? -0.54 * H : -A / 2 - cy - e.larg * 0.6, az = -R * 0.2;
    const bx = estreita ? mix(ini.x, ax, 0.75) : R * 3.1, by = estreita ? -0.54 * H : mix(ay, ini.y, 0.8), bz = R * 0.2;
    const alcance = estreita ? R * 0.7 : R * 1.35;
    const dx = ini.x + v.x * alcance, dy = ini.y + v.y * alcance, dz = ini.z + v.z * alcance;
    for (let i = 0; i < i0; i++) {
      const t = i / i0, o = 1 - t, b0 = o ** 3, b1 = 3 * o * o * t, b2 = 3 * o * t * t, b3 = t ** 3;
      P[i].set(ax * b0 + bx * b1 + dx * b2 + ini.x * b3, ay * b0 + by * b1 + dy * b2 + ini.y * b3, az * b0 + bz * b1 + dz * b2 + ini.z * b3);
    }
    // ponta: segue a direção em que estava e fecha em espiral, para cima e para fora
    v.subVectors(P[i1], P[i1 - 2]).normalize();
    w.set(P[i1].x * 0.25 + (1 - u) * R * 1.6, R, P[i1].z * 0.55 * u); w.addScaledVector(v, -w.dot(v)).normalize();
    const n = ANEIS - i1, passo = (R * 2.5) / n;
    for (let j = 1; j <= n; j++) {
      const z = j / n, g = Math.pow(z, 1.7) * (5.4 + Math.sin(tempo * 1.1) * 0.35 * e.vida + (1 - u) * 0.8);
      P[i1 + j].copy(P[i1 + j - 1]).addScaledVector(v, Math.cos(g) * passo * (1.25 - 0.5 * z)).addScaledVector(w, Math.sin(g) * passo * (1.25 - 0.5 * z));
      P[i1 + j].z += passo * 0.12;
    }
    for (const p of P) { p.x += cx + foge * e.larg * 0.9; p.y += cy - foge * (A * 0.95 + H * 0.3); }
  }

  function quadros(cx) {
    for (let i = 0; i <= ANEIS; i++) T[i].subVectors(P[Math.min(i + 1, ANEIS)], P[Math.max(i - 1, 0)]).normalize();
    const meio = Math.round(ANEIS * 0.45);
    N[meio].set(P[meio].x - cx, 0, P[meio].z); N[meio].addScaledVector(T[meio], -N[meio].dot(T[meio])).normalize();
    const leva = (de, para) => { N[para].copy(N[de]).addScaledVector(T[para], -N[de].dot(T[para])).normalize(); };
    for (let i = meio; i < ANEIS; i++) leva(i, i + 1);
    for (let i = meio; i > 0; i--) leva(i, i - 1);
    for (let i = 0; i <= ANEIS; i++) B[i].crossVectors(T[i], N[i]);
  }

  function malha() {
    const lado = -0.98;                                // direção das ventosas: borda de baixo, meio viradas para quem olha
    for (let i = 0; i <= ANEIS; i++) for (let j = 0; j <= LADOS; j++) {
      const a = (j / LADOS) * Math.PI * 2, k = (i * (LADOS + 1) + j) * 3;
      const d = Math.cos(a - lado);
      const r = raio[i] * (1 - 0.1 * Math.max(0, d));  // face das ventosas um pouco achatada
      v.copy(N[i]).multiplyScalar(Math.cos(a)).addScaledVector(B[i], Math.sin(a));
      pos[k] = P[i].x + v.x * r; pos[k + 1] = P[i].y + v.y * r; pos[k + 2] = P[i].z + v.z * r;
      nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      c.copy(atual.pele).lerp(atual.ventosa, suave(0.45, 0.95, d) * 0.5);
      cor[k] = c.r; cor[k + 1] = c.g; cor[k + 2] = c.b;
    }
    for (const n of ['position', 'normal', 'color']) geo.attributes[n].needsUpdate = true;
    // espaçamento das ventosas acompanha a espessura
    let s = 0.06;
    for (let n = 0; n < VENTOSAS; n++) {
      const f = lim(s) * ANEIS, i = Math.min(Math.floor(f), ANEIS - 1), t = f - i;
      const r = mix(raio[i], raio[i + 1], t);
      for (let l = 0; l < 2; l++) {
        const a = lado + (l ? 0.42 : -0.42);
        v.copy(N[i]).multiplyScalar(Math.cos(a)).addScaledVector(B[i], Math.sin(a)).normalize();
        q.lerpVectors(P[i], P[i + 1], t).addScaledVector(v, r * 0.9);
        if (l) q.addScaledVector(T[i], r * 0.36);
        w.crossVectors(v, T[i]).normalize();
        const e = s > 0.97 ? 0.0001 : r * 0.36;
        m.makeBasis(w, v, T[i]).scale(esc.setScalar(e)).setPosition(q);
        vent.setMatrixAt(n * 2 + l, m);
      }
      s += lim(r / comprimento, 0.003, 0.05) * 0.78;
    }
    vent.instanceMatrix.needsUpdate = true;
  }
  let comprimento = 1;

  return {
    cores(s, ja) { alvo.pele.set(s.pele); alvo.ventosa.set(s.ventosa); if (ja) { atual.pele.copy(alvo.pele); atual.ventosa.copy(alvo.ventosa); } },
    tamanho(l, a) {
      L = l; A = a;
      renderer.setPixelRatio(Math.min(devicePixelRatio, l < 700 ? 1.75 : 1.5)); renderer.setSize(l, a, false);
      camera.left = -l / 2; camera.right = l / 2; camera.top = a / 2; camera.bottom = -a / 2; camera.updateProjectionMatrix();
    },
    desenhar(e, tempo, dt) {
      const f = 1 - Math.exp(-dt * 7);
      atual.pele.lerp(alvo.pele, f); atual.ventosa.lerp(alvo.ventosa, f); matVent.color.copy(atual.ventosa);
      curva(e, tempo);
      comprimento = 0; for (let i = 1; i <= ANEIS; i++) comprimento += P[i].distanceTo(P[i - 1]);
      const cx = e.x - L / 2, cy = A / 2 - e.y;
      quadros(cx); malha();
      lata.position.set(cx, cy, 0); lata.scale.set(e.larg / 2 * 0.99, e.alt, e.larg / 2 * 0.99); lata.visible = e.solta < 0.72;
      luz.position.set(cx - e.larg * 2.2, cy + e.alt * 1.1, e.larg * 4); luz.target.position.set(cx, cy, 0);
      const s = luz.shadow.camera, d = e.alt * 0.75; s.left = s.bottom = -d; s.right = s.top = d; s.near = 1; s.far = e.larg * 12; s.updateProjectionMatrix();
      renderer.render(cena, camera);
    },
  };
}

/* ============================================================
   JOLADÊ
   Abertura com a serpente da logo, câmera no Repulegô, varal da
   coleção e detalhes. Tudo continua legível sem este arquivo.
   ============================================================ */

/* ---------- Contato: troque aqui se o número mudar ---------- */
const WHATSAPP = '5571981827811';

const raiz = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const trecho = (v, a, b) => limitar((v - a) / (b - a));
const suave = t => t * t * (3 - 2 * t);
const sair = t => 1 - (1 - t) ** 4;
const misto = (a, b, t) => a + (b - a) * t;

raiz.dataset.js = '';

/* ---------- Preferência de movimento ---------- */
const guardado = {
  // window[area] fica dentro do try: há páginas em que só tocar nele já dá erro
  ler(k, area = 'localStorage') { try { return window[area].getItem(k); } catch { return null; } },
  gravar(k, v, area = 'localStorage') { try { window[area].setItem(k, v); } catch { /* navegação privada */ } }
};
const sistemaPedeMenos = matchMedia('(prefers-reduced-motion: reduce)');
const MOVIMENTO = !sistemaPedeMenos.matches;
raiz.dataset.movimento = MOVIMENTO ? 'sim' : 'nao';

/* ---------- WhatsApp com a peça já escrita ---------- */
function ligarWhatsApp() {
  $$('[data-peca]').forEach(a => {
    const texto = a.dataset.peca
      ? `Olá! Vi a peça "${a.dataset.peca}" no site da Joladê e gostaria de um orçamento.`
      : 'Olá! Vi o site da Joladê e gostaria de um orçamento.';
    a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  });
}

/* ---------- Texto dividido, sem atrapalhar leitor de tela ---------- */
function dividir(el, classe) {
  const texto = el.textContent.trim().replace(/\s+/g, ' ');
  const leitor = Object.assign(document.createElement('span'), { className: 'so-leitor', textContent: texto });
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  texto.split(' ').forEach((p, i) => {
    if (i) visual.append(' ');
    const fora = document.createElement('span');
    fora.className = classe;
    fora.style.setProperty('--n', i);
    if (classe === 'linha') fora.append(Object.assign(document.createElement('span'), { textContent: p }));
    else fora.textContent = p;
    visual.append(fora);
  });
  el.style.position = 'relative';
  el.replaceChildren(leitor, visual);
  return $$('.' + classe, visual);
}

/* ---------- Rolagem com inércia ---------- */
let lenis = null;
if (MOVIMENTO && window.Lenis) lenis = new Lenis({ lerp: .1, anchors: { duration: 1.8, easing: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2 }, autoRaf: false });
const irPara = y => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' });

/* ---------- Movimento preso à rolagem ----------
   Onde o navegador sabe fazer (Chrome e Safari recentes), ele mesmo liga a animação à rolagem,
   sem esperar o JavaScript. Onde não sabe, ou se o resultado não bater, o JavaScript assume. */
function prender(secao, pares, passos = 48) {
  if (!('ViewTimeline' in window)) return null;
  try {
    const timeline = new ViewTimeline({ subject: secao, axis: 'block', inset: '0px' });
    return pares.map(([el, estado]) => el.animate(
      Array.from({ length: passos + 1 }, (_, i) => ({ offset: i / passos, ...estado(i / passos) })),
      { timeline, fill: 'both', easing: 'linear', rangeStart: 'contain 0%', rangeEnd: 'contain 100%' }
    ));
  } catch { return null; }
}
const soltar = lista => lista?.forEach(a => a.cancel());
// confere se o navegador está mesmo acompanhando a rolagem
function confere(dono, p) {
  if (p < .08 || p > .92) return;
  const real = dono.presas[0].effect.getComputedTiming().progress;
  dono.erros = real === null || Math.abs(real - p) > .12 ? (dono.erros || 0) + 1 : 0;
  if (dono.erros > 10) { soltar(dono.presas); dono.presas = null; dono.desistiu = true; }
}

/* ---------- Menu ---------- */
function ligarMenu() {
  const topo = $('#topo'), botao = $('#botao-menu'), menu = $('#menu');
  const resto = [$('#conteudo'), $('.rodape')];
  const aberto = () => botao.getAttribute('aria-expanded') === 'true';
  const abrir = sim => {
    botao.setAttribute('aria-expanded', String(sim));
    $('.topo__menu-texto', botao).textContent = sim ? 'Fechar' : 'Menu';
    menu.classList.toggle('aberto', sim);
    topo.classList.toggle('menu-aberto', sim);
    resto.forEach(el => { el.inert = sim; });
    if (lenis) sim ? lenis.stop() : lenis.start();
    else document.body.style.overflow = sim ? 'hidden' : '';
  };
  botao.addEventListener('click', () => abrir(!aberto()));
  // em captura, para destravar a rolagem antes de a âncora agir
  menu.addEventListener('click', e => { if (e.target.closest('a') && aberto()) abrir(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && aberto()) { abrir(false); botao.focus(); } });
  matchMedia('(min-width: 52.01rem)').addEventListener('change', e => { if (e.matches && aberto()) abrir(false); });

  let antes = scrollY;
  const fixa = matchMedia('(max-width: 60rem)'); // no celular a barra não some nem muda de cor
  const rolar = () => {
    const y = scrollY;
    if (fixa.matches) { topo.classList.remove('solido', 'recolhido'); antes = y; return; }
    topo.classList.toggle('solido', y > innerHeight * .3);
    if (Math.abs(y - antes) > 6) {
      topo.classList.toggle('recolhido', y > antes && y > innerHeight * .5 && !aberto());
      antes = y;
    }
  };
  addEventListener('scroll', rolar, { passive: true });
  rolar();

  const links = new Map($$('.menu a:not(.botao)').map(a => [a.hash.slice(1), a]));
  const olho = new IntersectionObserver(l => l.forEach(i => {
    const a = links.get(i.target.id);
    i.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((_, id) => olho.observe(document.getElementById(id)));
}

/* ============================================================
   ABERTURA
   1. a serpente dá a volta e morde a cauda; o nome se escreve
   2. o círculo se abre em pregas e o tecido aparece
   3. com a rolagem, a câmera atravessa o círculo
   ============================================================ */
const abertura = {
  async iniciar() {
    if (!MOVIMENTO) return;
    this.palco = $('#palco');
    this.nome = $('#palco-nome');
    this.texto = $('#abertura-texto');
    this.final = $('#abertura-final');
    this.pausa = $('#botao-pausa');
    if (matchMedia('(max-width: 60rem)').matches) return this.iniciarLeve();
    const pular = scrollY > 40 || !['', '#inicio'].includes(location.hash) || guardado.ler('jolade-intro', 'sessionStorage');
    try {
      this.cena = new Cena($('#cena'));
      if (!pular) raiz.dataset.intro = 'sim';
      raiz.dataset.cena = 'viva';
    } catch (e) {
      // sem WebGL: fica a versão parada, que já está na página
      delete raiz.dataset.cena;
      delete raiz.dataset.intro;
      this.cena = null;
      return;
    }
    this.relogio = pular ? 99 : 0;
    this.inicio = performance.now();
    this.ritmo = innerWidth < 960 ? 1.4 : 1; // no celular a entrada é mais curta
    this.abrir = 0;
    // a serpente já se desenha enquanto a foto chega
    this.cena.carregar(innerWidth < 960 ? 'midia/tecido-buzios-media.webp' : 'midia/tecido-buzios.webp').then(() => { if (pular) this.abrir = 1; }, () => {
      delete raiz.dataset.cena;
      delete raiz.dataset.intro;
      this.cena = null;
      medirTudo();
    });
    this.tempo = 0;
    this.vento = 1;
    this.luz = [0, 0];
    this.alvoLuz = [0, 0];
    addEventListener('pointermove', e => { this.alvoLuz = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    this.pausa.hidden = false;
    this.pausa.addEventListener('click', () => {
      this.parado = !this.parado;
      this.pausa.setAttribute('aria-pressed', String(this.parado));
    });
    this.medir();
  },
  /* versão do celular: camadas de imagem no lugar do WebGL */
  iniciarLeve() {
    this.leve = true;
    this.anel = $('.anel');
    const tecido = $('.anel__tecido');
    raiz.dataset.cena = 'leve';
    if (scrollY < 40 && ['', '#inicio'].includes(location.hash)) {
      raiz.dataset.intro = 'sim';
      const comecar = () => {
        if (raiz.classList.contains('com-tecido')) return;
        raiz.classList.add('com-tecido');
        setTimeout(() => { delete raiz.dataset.intro; }, 1700);
      };
      tecido.decode().then(comecar, comecar);
      setTimeout(comecar, 2500);
    }
    this.pausa.hidden = false;
    this.pausa.addEventListener('click', () => this.pausa.setAttribute('aria-pressed', String(raiz.classList.toggle('parada'))));
    const giro = $('.anel__serpente'), veu = $('.palco__veu');
    this.pares = [
      [this.anel, p => {
        const ida = suave(trecho(p, 0, .42)), zoom = suave(trecho(p, .02, .64));
        const s = (this.cheio / this.repouso.r) ** zoom / 3 * (1 + .07 * trecho(p, .64, 1));
        return { transform: `translate3d(${((this.l / 2 - this.repouso.x) * ida).toFixed(2)}px, ${((this.a / 2 - this.repouso.y) * ida).toFixed(2)}px, 0) scale(${s.toFixed(5)})` };
      }],
      [giro, p => ({ transform: `rotate(${(p * 150).toFixed(2)}deg)` })],
      [this.texto, p => {
        const sai = suave(trecho(p, .02, .2));
        return { opacity: 1 - sai, transform: `translate3d(${(-sai * 8).toFixed(2)}vw, 0, 0)` };
      }],
      // botões invisíveis não podem receber foco nem toque
      [$('.abertura__acoes'), p => ({ visibility: p > .19 ? 'hidden' : 'visible' })],
      [veu, p => ({ opacity: suave(trecho(p, .56, .76)) })],
      [this.final, p => {
        const entra = suave(trecho(p, .66, .84));
        return { opacity: entra, transform: `translate3d(0, ${((1 - entra) * 10).toFixed(2)}vh, 0)` };
      }]
    ];
    this.medir();
  },
  medirLeve() {
    this.l = this.palco.clientWidth;
    this.a = this.palco.clientHeight;
    this.repouso = { x: this.anel.offsetLeft, y: this.anel.offsetTop, r: this.anel.offsetWidth / 6 };
    this.curso = this.palco.parentElement.offsetHeight - this.a;
    this.cheio = Math.hypot(this.l, this.a) / 2 * 1.16;
    soltar(this.presas);
    this.presas = this.desistiu ? null : prender(this.palco.parentElement, this.pares);
    this.ultimo = null;
  },
  quadroLeve(y) {
    if (y > this.curso + this.a) return;
    const p = limitar(y / this.curso);
    if (p === this.ultimo) return;
    this.ultimo = p;
    if ((p > .42) !== this.fundo) this.palco.parentElement.classList.toggle('mergulhada', this.fundo = p > .42);
    if (this.presas) confere(this, p);
    else for (const [el, estado] of this.pares) Object.assign(el.style, estado(p));
  },
  medir() {
    if (this.leve) return this.medirLeve();
    if (!this.cena) return;
    const l = this.palco.clientWidth, a = this.palco.clientHeight;
    this.cena.medir(l, a);
    this.l = l;
    this.a = a;
    // a posição de repouso vem do CSS, pela figura parada
    const anel = $('.anel');
    this.repouso = { x: anel.offsetLeft, y: anel.offsetTop, r: anel.offsetWidth / 2 };
    const r = Math.min(l * .4, a * .36);
    // no celular a serpente já nasce no lugar final, porque o texto está logo abaixo
    this.centro = matchMedia('(max-width: 60rem)').matches ? { ...this.repouso } : { x: l / 2, y: a / 2, r };
    this.nome.style.width = this.centro.r * 1.42 + 'px';
    this.nome.style.left = this.centro.x + 'px';
    this.nome.style.top = this.centro.y + 'px';
    this.curso = this.palco.parentElement.offsetHeight - a;
    this.cheio = Math.hypot(l, a) / 2 * 1.16;
  },
  quadro(y, dt) {
    if (this.leve) return this.quadroLeve(y);
    if (!this.cena || y > this.curso + this.a) return;
    const p = limitar(y / this.curso);
    // rolar durante a introdução acelera a introdução
    this.relogio += dt * (y > 20 ? 4 : this.ritmo);
    // aparelho lento: o conteúdo não espera a introdução além disto
    if (raiz.dataset.intro && this.cena.pronta && performance.now() - this.inicio > 3500) this.relogio = Math.max(this.relogio, 2.61);
    const t = this.relogio;
    if (!this.parado) this.tempo += dt;
    this.vento += ((this.parado ? .35 : 1) - this.vento) * .05;
    this.luz = this.luz.map((v, i) => v + (this.alvoLuz[i] - v) * .06);

    const cresce = suave(trecho(t, .15, 1.65));
    const escreve = suave(trecho(t, .95, 1.85));
    const muda = sair(trecho(t, 2.35, 3.75));
    if (this.cena.pronta && t > 2.3) this.abrir = Math.min(1, this.abrir + dt / 1.2);
    const abre = suave(this.abrir);
    if (t > 2.6 && raiz.dataset.intro) {
      delete raiz.dataset.intro;
      guardado.gravar('jolade-intro', '1', 'sessionStorage');
    }
    if (t < 4) {
      const some = trecho(t, 2.25, 2.6);
      this.nome.style.clipPath = `inset(-5% ${(1 - escreve) * 104}% -5% -2%)`;
      this.nome.style.opacity = 1 - some;
      this.nome.style.transform = `scale(${1 + some * .08})`;
    } else this.nome.style.visibility = 'hidden';

    const zoom = suave(trecho(p, .02, .6));
    const base = { x: misto(this.centro.x, this.repouso.x, muda), y: misto(this.centro.y, this.repouso.y, muda), r: misto(this.centro.r, this.repouso.r, muda) };
    const ida = suave(trecho(p, 0, .34));
    this.cena.desenhar({
      x: misto(base.x, this.l / 2, ida),
      y: misto(base.y, this.a / 2, ida),
      raio: base.r * (this.cheio / base.r) ** zoom,
      tempo: this.tempo,
      giro: .16 - (1 - cresce) * 6.1 + p * 3.4 + Math.sin(this.tempo * .35) * .03,
      cresce: Math.max(.001, cresce),
      abre,
      mergulho: zoom,
      vento: this.vento * (1 + zoom * .25),
      veu: suave(trecho(p, .55, .75)),
      luz: this.luz
    });

    if ((p > .42) !== this.fundo) this.palco.parentElement.classList.toggle('mergulhada', this.fundo = p > .42);

    const sai = suave(trecho(p, .02, .2));
    this.texto.style.opacity = 1 - sai;
    this.texto.style.transform = sai ? `translate3d(${-sai * 8}vw, 0, 0)` : '';
    this.texto.style.visibility = sai > .98 ? 'hidden' : '';
    const entra = suave(trecho(p, .66, .82));
    this.final.style.opacity = entra;
    this.final.style.transform = `translate3d(0, ${(1 - entra) * 10}vh, 0)`;
    if (t > 1.2) this.cena.vigiar(dt * 1000);
  }
};

/* ---------- Câmera: percorre uma foto só, do todo até o ponto ---------- */
const camera = {
  // x, y: ponto da foto que fica em destaque; z: aproximação
  largos: [
    { x: .46, y: .536, z: 1.1 },
    { x: .36, y: .536, z: 1.8 },
    { x: .34, y: .536, z: 2.7 },
    { x: .50, y: .564, z: 1 }
  ],
  altos: [
    { x: .36, y: .75, z: 1.5 },
    { x: .36, y: .745, z: 2.2 },
    { x: .34, y: .745, z: 3 },
    { x: .50, y: .74, z: 1.15 }
  ],
  iniciar() {
    this.secao = $('#repulego');
    this.caixa = $('#camera');
    this.foto = $('#camera-foto');
    this.linha = $('#camera-linha');
    this.cenas = $$('.cena');
    this.atual = 0;
  },
  medir() {
    if (!MOVIMENTO) return;
    this.l = this.caixa.clientWidth;
    this.a = this.caixa.clientHeight;
    this.topo = this.secao.offsetTop;
    this.curso = this.secao.offsetHeight - this.a;
    this.estreito = matchMedia('(max-width: 60rem)').matches;
    // a foto vira uma camada pronta, já grande: a câmera só a move, sem redesenhar
    this.fl = (this.estreito ? 1900 : 2600) / Math.min(2, Math.max(1, devicePixelRatio || 1));
    this.fa = this.fl * (this.estreito ? 2667 / 2000 : 2218 / 3024);
    this.foto.style.setProperty('--fl', `${this.fl}px`);
    this.cobre = Math.max(this.l / this.fl, this.a / this.fa);
    this.quadros = this.estreito ? this.altos : this.largos;
    soltar(this.presas);
    this.ultimo = null;
    // no computador a rolagem já é suavizada pelo JavaScript; no celular o navegador cuida
    this.presas = this.estreito && !this.desistiu ? prender(this.secao, [[this.foto, p => ({ transform: this.olhar(p).transform })]], 72) : null;
  },
  // onde a câmera está em cada ponto da seção
  olhar(p) {
    const n = this.quadros.length - 1;
    const pos = p * (n + .999);
    const i = Math.min(n, Math.floor(pos));
    // desacelera em cada cena, sem nunca parar de todo
    const f = pos - i;
    const v = .22 * f + .78 * suave(trecho(f, .3, 1));
    const a = this.quadros[i], b = this.quadros[Math.min(n, i + 1)];
    const z = a.z * (b.z / a.z) ** v * (1 + p * .06);
    const s = this.cobre * z;
    // o detalhe fica fora da área do texto: à direita no computador, no alto no celular
    const alvoX = this.estreito ? .5 * this.l : (.5 + .14 * limitar(z - 1)) * this.l;
    const alvoY = (this.estreito ? .32 : .5) * this.a;
    const fundo = this.estreito ? .6 * this.a : this.a;
    const tx = limitar(alvoX - misto(a.x, b.x, v) * this.fl * s, this.l - this.fl * s, 0);
    const ty = limitar(alvoY - misto(a.y, b.y, v) * this.fa * s, fundo - this.fa * s, 0);
    return { transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(5)})`, cena: Math.min(n, v > .55 ? i + 1 : i) };
  },
  quadro(y) {
    if (!MOVIMENTO || y < this.topo - this.a || y > this.topo + this.curso + this.a) return;
    const p = limitar((y - this.topo) / this.curso);
    if (p === this.ultimo) return;
    this.ultimo = p;
    const { transform, cena } = this.olhar(p);
    if (this.presas) confere(this, p);
    else this.foto.style.transform = transform;
    this.linha.style.strokeDasharray = `${p} 1`;
    if (cena !== this.atual) {
      this.atual = cena;
      this.cenas.forEach((c, k) => c.classList.toggle('ativa', k === cena));
    }
  }
};

/* ---------- Varal: as peças balançam com a velocidade ---------- */
const varal = {
  iniciar() {
    this.secao = $('#colecao');
    this.caixa = $('#varal');
    this.trilho = $('#varal-trilho');
    this.svg = $('#varal-linha');
    this.linha = $('path', this.svg);
    this.pecas = $$('.peca').map((li, i) => ({ li, corpo: $('.peca__corpo', li), ang: 0, vel: 0, mola: .045 + (i * 7 % 5) * .006 }));
    this.antes = 0;
    this.v = 0;
    this.abre = $('.varal__abre');
    this.conta = $('#varal-conta');
    this.caixa.addEventListener('scroll', () => this.contar(), { passive: true });
    // com o varal preso à rolagem, o foco do teclado leva até a peça
    this.trilho.addEventListener('focusin', e => {
      if (!this.preso || !e.target.matches(':focus-visible')) return;
      this.caixa.scrollLeft = 0;
      const r = e.target.getBoundingClientRect(), t = this.trilho.getBoundingClientRect();
      irPara(this.topo + limitar(r.left - t.left - innerWidth / 2, 0, this.sobra));
    });
  },
  contar() {
    if (this.preso || !this.pecas[0].x) return;
    const meio = this.caixa.scrollLeft + innerWidth / 2;
    const n = this.pecas.reduce((m, p, i) => Math.abs(p.x - meio) < Math.abs(this.pecas[m].x - meio) ? i : m, 0) + 1;
    if (n !== this.vista) this.conta.textContent = `${this.vista = n} de ${this.pecas.length}`;
  },
  medir() {
    // em telas estreitas o título sai do varal e fica acima das peças
    const casa = matchMedia('(max-width: 60rem)').matches ? this.secao : this.trilho;
    if (this.abre.parentElement !== casa) casa.prepend(this.abre);
    this.preso = MOVIMENTO && matchMedia('(min-width: 60.01rem)').matches;
    if (!this.preso) { this.trilho.style.transform = ''; this.secao.style.height = ''; }
    const larg = this.trilho.offsetWidth;
    this.sobra = Math.max(0, larg - innerWidth);
    if (this.preso) this.secao.style.height = `${this.sobra + innerHeight}px`;
    this.topo = this.secao.offsetTop;

    // a linha passa por cada pregador e cede um pouco entre eles
    const pontos = this.pecas.map(({ li }) => {
      const estilo = parseFloat(getComputedStyle(li).paddingTop);
      let x = li.offsetWidth / 2, y = estilo - 8, el = li;
      while (el && el !== this.trilho) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return [x, y];
    });
    this.pecas.forEach((p, i) => { p.x = pontos[i][0]; });
    let d = `M0 ${pontos[0][1] - 20}`;
    let [ax, ay] = [0, pontos[0][1] - 20];
    for (const [x, y] of [...pontos, [larg, pontos.at(-1)[1] - 20]]) {
      d += ` Q${(ax + x) / 2} ${Math.max(ay, y) + 16} ${x} ${y}`;
      [ax, ay] = [x, y];
    }
    this.linha.setAttribute('d', d);
    this.contar();
  },
  quadro(y, dt) {
    if (!MOVIMENTO) return;
    const pos = this.preso ? limitar(y - this.topo, 0, this.sobra) : this.caixa.scrollLeft;
    if (this.preso && y > this.topo - innerHeight && y < this.topo + this.sobra + innerHeight * 1.2) this.trilho.style.transform = `translate3d(${-pos.toFixed(2)}px, 0, 0)`;
    const v = limitar((pos - this.antes) / Math.max(dt, .008) / 1000, -3, 3);
    this.antes = pos;
    this.v += (v - this.v) * (1 - Math.exp(-dt * 12));
    // mesmo balanço em telas de 60, 120 ou 144 quadros por segundo
    const k = Math.min(2.5, dt * 60), atrito = .93 ** k;
    for (const p of this.pecas) {
      p.vel = (p.vel + (this.v * 5.2 - p.ang) * p.mola * k) * atrito;
      p.ang += p.vel * k;
      // só mexe no que está perto da tela
      if (Math.abs(p.x - pos - innerWidth / 2) > innerWidth * .9) continue;
      const giro = Math.abs(p.ang) < .01 ? 0 : p.ang;
      if (giro !== p.giro) p.corpo.style.transform = `rotate(${(p.giro = giro).toFixed(3)}deg)`;
    }
  }
};

/* ---------- Frase tingida, fundo das fotos, medalha ---------- */
const detalhes = {
  iniciar() {
    this.frase = $('[data-tingir]');
    this.palavras = MOVIMENTO ? dividir(this.frase, 'palavra') : [];
    this.fundos = $$('[data-fundo]');
    this.medalha = $('#medalha-serpente');
  },
  // guarda as posições, para não perguntar ao navegador a cada quadro
  medir() {
    if (!MOVIMENTO) return;
    const caixa = el => { const r = el.getBoundingClientRect(); return { topo: r.top + scrollY, alt: r.height }; };
    this.cFrase = caixa(this.frase);
    this.cFundos = this.fundos.map(f => caixa(f.parentElement));
    this.cMedalha = caixa(this.medalha.parentElement);
    this.tela = innerHeight;
  },
  quadro(y) {
    if (!MOVIMENTO) return;
    const h = this.tela, visivel = c => c.topo - y < h && c.topo + c.alt - y > 0;
    if (visivel(this.cFrase)) {
      const n = Math.ceil(trecho(h - (this.cFrase.topo - y), h * .22, h * .85) * this.palavras.length);
      if (n !== this.acesas) this.palavras.forEach((w, i) => w.classList.toggle('apagada', i >= n));
      this.acesas = n;
    }
    this.fundos.forEach((f, i) => {
      const c = this.cFundos[i];
      if (visivel(c)) f.style.transform = `scale(${(1.14 - .14 * suave(trecho(h - (c.topo - y), 0, h * 1.1))).toFixed(4)})`;
    });
    if (visivel(this.cMedalha)) this.medalha.style.transform = `rotate(${((h - (this.cMedalha.topo - y)) / h * 70 - 70).toFixed(2)}deg)`;
  }
};

/* ---------- Pregas: tiras da cor do fundo que se recolhem e mostram a foto ---------- */
function ligarPregas() {
  if (!MOVIMENTO) return;
  $$('.pregas').forEach(el => {
    for (let i = 0; i < 9; i++) {
      const tira = document.createElement('i');
      tira.style.setProperty('--n', i);
      el.append(tira);
    }
  });
}

/* ---------- Amostra: cada valor mostra um detalhe real de costura ---------- */
function ligarAmostra() {
  if (matchMedia('(max-width: 60rem)').matches) return;
  const caixa = $('#amostra'), linhas = $$('[data-foto]');
  let atual = -1;
  // uma camada por foto, já carregada: a troca é só transparência
  const panos = linhas.map(l => {
    const pano = document.createElement('span');
    pano.className = 'amostra__pano';
    pano.style.backgroundImage = `url("${l.dataset.foto}")`;
    return pano;
  });
  caixa.replaceChildren(...panos);
  const mostrar = n => {
    if (n === atual) return;
    atual = n;
    [linhas, panos].forEach(g => g.forEach((el, i) => el.classList.toggle('ativo', i === n)));
  };
  linhas.forEach((l, i) => l.addEventListener('pointerenter', () => mostrar(i)));
  const olho = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) mostrar(linhas.indexOf(e.target)); }), { rootMargin: '-48% 0px -48% 0px' });
  linhas.forEach(l => olho.observe(l));
  mostrar(0);
}

/* ---------- Entradas em cena ---------- */
function ligarEntradas() {
  if (!MOVIMENTO) return;
  $$('[data-linhas]').forEach(el => dividir(el, 'linha'));
  dividir($('.abertura__titulo'), 'linha');
  const olho = new IntersectionObserver(l => l.forEach(i => {
    if (!i.isIntersecting && i.boundingClientRect.top > 0) return;
    i.target.classList.add('visto');
    olho.unobserve(i.target);
  }), { rootMargin: '0px 0px -14% 0px' });
  $$('[data-linhas], [data-ver]').forEach(el => olho.observe(el));
}

/* ---------- Um relógio para tudo ---------- */
function medirTudo() {
  abertura.medir();
  varal.medir();
  camera.medir();
  detalhes.medir();
}
let ultimo = 0;
function relogio(agora) {
  const dt = Math.min(.1, (agora - ultimo) / 1000 || .016);
  ultimo = agora;
  lenis?.raf(agora);
  // a posição com casas decimais deixa as cenas presas deslizarem sem degraus
  const fina = lenis?.animatedScroll;
  const y = Math.abs(fina - scrollY) < 2 ? fina : scrollY;
  abertura.quadro(y, dt);
  camera.quadro(y);
  varal.quadro(y, dt);
  detalhes.quadro(y);
  requestAnimationFrame(relogio);
}

/* ---------- Início ---------- */
ligarWhatsApp();
ligarMenu();
ligarEntradas();
ligarPregas();
camera.iniciar();
varal.iniciar();
detalhes.iniciar();
ligarAmostra();
abertura.iniciar().then(medirTudo);
medirTudo();
let larg = innerWidth, alt = innerHeight, espera;
addEventListener('resize', () => {
  // no celular, a barra de endereço some e volta: isso não é mudança de layout
  if (innerWidth === larg && Math.abs(innerHeight - alt) < 130 && matchMedia('(pointer: coarse)').matches) return;
  larg = innerWidth;
  alt = innerHeight;
  clearTimeout(espera);
  espera = setTimeout(medirTudo, 80);
});
document.fonts?.ready.then(medirTudo);
addEventListener('load', () => {
  medirTudo();
  // deixa a foto grande pronta antes de a pessoa chegar nela
  if (MOVIMENTO) setTimeout(() => { camera.foto.loading = 'eager'; camera.foto.decode().catch(() => {}); }, 1500);
});
if (MOVIMENTO) requestAnimationFrame(relogio);
sistemaPedeMenos.addEventListener('change', () => location.reload());

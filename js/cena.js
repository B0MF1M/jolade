/* ============================================================
   CENA DE ABERTURA
   Desenha em tempo real a serpente da logo, o fundo dourado e o
   tecido que se move com o vento. WebGL puro, sem bibliotecas.
   ============================================================ */
const SOMBREADOR = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uTela;      // pixels
uniform vec2 uCentro;    // centro do circulo, em pixels, origem em cima
uniform float uRaio;     // raio medio da serpente
uniform float uTempo;
uniform float uGiro;     // rotacao da serpente
uniform float uCresce;   // 0..1 quanto da serpente ja apareceu
uniform float uAbre;     // 0..1 o tecido aparece dentro do circulo
uniform float uMergulho; // 0..1 o circulo toma a tela
uniform float uVento;
uniform float uVeu;
uniform vec2 uLuz;
uniform vec2 uFoto;      // tamanho da foto
uniform vec4 uFoco;      // xy foco pequeno, zw foco grande
uniform sampler2D uTecido;
uniform float uSolo;
const float PI = 3.14159265;

float acaso(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(acaso(i), acaso(i+vec2(1,0)), f.x), mix(acaso(i+vec2(0,1)), acaso(i+vec2(1,1)), f.x), f.y); }

// grossura da serpente ao longo do corpo: 0 = focinho, 1 = ponta da cauda
float grossura(float t, float s){
  float cabeca = smoothstep(0., .004, s) * .22 + .60 * sqrt(clamp(s / .022, 0., 1.)) ;
  cabeca += .34 * exp(-pow((s - .046) / .021, 2.));
  float corpo = mix(.80, 1., smoothstep(.07, .22, s)) ;
  float cauda = mix(1., .30, pow(smoothstep(.50, 1., t), 1.25));
  return mix(cabeca, corpo, smoothstep(.055, .095, s)) * cauda;
}

vec3 ouro(float l){
  vec3 a = vec3(.085, .052, .012), b = vec3(.36, .245, .065), c = vec3(.74, .565, .225), d = vec3(1., .90, .63);
  return l < .35 ? mix(a, b, l/.35) : l < .7 ? mix(b, c, (l-.35)/.35) : mix(c, d, clamp((l-.7)/.3, 0., 1.));
}

vec3 tecido(vec2 px){
  // a foto cobre o circulo quando pequena e a tela inteira quando aberta
  float escP = 2.6 * uRaio / uFoto.x;
  float escG = max(uTela.x / uFoto.x, uTela.y / uFoto.y) * 1.06;
  float m = smoothstep(0., 1., uMergulho);
  float esc = mix(escP, max(escG, escP * .0 + escG), m);
  vec2 ancora = mix(uCentro, uTela * .5, m);
  vec2 foco = mix(uFoco.xy, uFoco.zw, m);
  vec2 uv = foco + (px - ancora) / (uFoto * esc);

  // vento: ondas verticais que correm pela saia e crescem na barra
  float q = .35 + .65 * smoothstep(0., 1., uv.y);
  float f1 = uv.x * 13. + uv.y * 2.6 + sin(uv.y * 5. + uTempo * .6) * .7 - uTempo * 1.15;
  float f2 = uv.x * 27. - uv.y * 3.4 + uTempo * 1.7;
  float a = uVento * q;
  vec2 des = vec2(sin(f1) * .0095 + sin(f2) * .0028, cos(f1 * .9) * .0055) * a;
  float incl = (cos(f1) * .75 + cos(f2) * .35) * a;
  vec3 cor = texture2D(uTecido, clamp(uv + des, .002, .998)).rgb;
  cor *= 1. + .17 * incl;
  cor += .05 * pow(max(0., cos(f1 - .6)), 8.) * a;
  return cor;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y);
  vec2 p = px - uCentro;
  float ro = length(p);
  float meia = uRaio * .098;

  float borda = fwidth(ro);
  float dentro = 1. - smoothstep(uRaio - borda, uRaio + borda, ro);
  vec3 fundo = vec3(0.);
  // atras do tecido ja aberto nao ha o que desenhar
  if (dentro < 1. || uAbre < .999) {
  // fundo dourado da marca, com a mesma luz difusa da logo
  vec2 n0 = px / uTela.y;
  float luzF = exp(-pow(length((px - uCentro) / (uRaio * 2.3)), 2.) * .9);
  fundo = mix(vec3(.690, .545, .240), vec3(.800, .668, .362), luzF * .85 + .16 * ruido(n0 * 2.2 + 3.));
  fundo += (acaso(px) - .5) * .018;

  // sombra da serpente sobre o fundo
  vec2 ps = p - vec2(.05, .085) * uRaio;
  float ds = abs(length(ps) - uRaio) / meia;
  float angS = fract((atan(ps.x, -ps.y) * -1. + uGiro) / (2. * PI));
  float somb = (1. - smoothstep(.3, 2.1, ds)) * (uCresce > .995 ? 1. : smoothstep(0., .02, angS) * (1. - smoothstep(uCresce - .06, uCresce, angS)));
  fundo *= 1. - .42 * somb;
  }

  vec3 cor = fundo;
  float cobre = 1.;
  if (uSolo > .5) { cobre = 0.; cor = vec3(0.); }

  // interior
  if (dentro > 0. && uAbre > 0.) {
    // abre em pregas verticais, do meio para os lados
    float col = (p.x / uRaio) * 7.;
    float at = clamp(uAbre * 2.1 - abs(p.x / uRaio) * 1.05, 0., 1.);
    float aberto = smoothstep(0., .04, at - abs(fract(col) - .5) * 2. * (1. - at * .0) + .0001 + step(.999, at));
    vec3 t = tecido(px);
    float bordaInt = smoothstep(uRaio, uRaio * .74, ro);
    t *= mix(.42 + .58 * bordaInt, 1., uMergulho);
    float baixo = px.y / uTela.y;
    t = mix(t, vec3(.085, .055, .015), uVeu * smoothstep(.12, .72, baixo) * (.94 - .22 * smoothstep(.35, .9, px.x / uTela.x)));
    cor = mix(cor, t, dentro * aberto);
  }

  // serpente
  float ang = fract((-atan(p.x, -p.y) + uGiro) / (2. * PI)); // 0 no focinho, cresce para tras
  float s = ang - (1. - uCresce);
  float tt = ang;
  if (uCresce < .999) { s = ang; }
  if (abs(ro - uRaio) < meia * 1.5 && uCresce > .001) {
    float compr = uCresce;
    float t = s / compr;
    if (t <= 1.) {
      float g = grossura(t, s) * meia;
      if (uCresce > .99 && s < .014) g = max(g, .31 * meia);
      float u = (ro - uRaio) / max(g, .001);
      float aa = fwidth(ro) / max(g, .001);
      float alfa = 1. - smoothstep(1. - aa * 1.5, 1., abs(u));
      if (uCresce < .99) alfa *= smoothstep(0., .0012, s) * smoothstep(1., .995, t);
      if (alfa > 0.) {
        float z = sqrt(max(0., 1. - u * u));
        float fi = asin(clamp(u, -1., 1.));
        float L = s * 2. * PI * uRaio / meia;
        // escamas em losango, sobrepostas em direcao a cauda
        float cab = 1. - smoothstep(.05, .085, s);
        vec2 e = vec2(L * 1.75, fi * 3.5);
        vec2 r = vec2(e.x + e.y, e.x - e.y) * .5;
        vec2 c = fract(r) - .5;
        float la = (c.x + c.y);
        float bo = max(abs(c.x), abs(c.y));
        float sulco = smoothstep(.36, .5, bo);
        vec2 nb = vec2(la * .9 + .1, (c.x - c.y) * .8) * (1. - cab);
        vec3 radial = vec3(p / ro, 0.);
        vec3 tang = vec3(radial.y, -radial.x, 0.); // para a cabeca
        vec3 N = normalize(radial * (u * 1.0 + nb.y * .45) + tang * (-nb.x * .5) + vec3(0, 0, z + .12));
        vec3 Lz = normalize(vec3(-.45 + uLuz.x * .6, -.75 + uLuz.y * .5, .62));
        float dif = max(0., dot(N, Lz));
        vec3 H = normalize(Lz + vec3(0, 0, 1));
        float esp = pow(max(0., dot(N, H)), 26.);
        float refl = .5 + .5 * sin(N.y * 5.5 + N.x * 2.5 + 1.2);
        float l = .10 + dif * .50 + refl * .10 + esp * .55;
        l *= 1. - sulco * .62 * (1. - cab);
        l *= .55 + .45 * smoothstep(0., .5, z);
        // cabeca: placas, boca e olho
        if (cab > 0.) {
          float placa = smoothstep(.0, .12, abs(fract(s * 46.) - .5)) ;
          l *= mix(1., .86 + .14 * placa, cab);
          float boca = smoothstep(.09, .03, abs(u + .30 - s * 5.)) * smoothstep(.046, .036, s);
          l *= 1. - .88 * boca;
          vec2 o = vec2((s - .0385) * 2. * PI * uRaio, (u - .34) * g) / meia;
          float od = length(o * vec2(1., 1.1));
          l = mix(l, .78, smoothstep(.235, .20, od) * .9);
          l = mix(l, .02, smoothstep(.165, .135, od));
          l = mix(l, 1., smoothstep(.06, .03, length(o - vec2(-.05, .06))));
          l *= 1. - .5 * smoothstep(.03, .0, abs(od - .25)) * .8;
        }
        cor = mix(cor, ouro(clamp(l, 0., 1.)), alfa);
        if (uSolo > .5) { cor = ouro(clamp(l, 0., 1.)); cobre = alfa; }
      }
    }
  }
  gl_FragColor = vec4(cor * cobre, cobre);
}
`;

class Cena {
  constructor(tela) {
    this.tela = tela;
    const opcoes = { alpha: false, antialias: false, powerPreference: 'high-performance' };
    const gl = this.gl = tela.getContext('webgl', opcoes);
    if (!gl || !gl.getExtension('OES_standard_derivatives')) throw new Error('sem WebGL');
    const prog = this.prog = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, SOMBREADOR]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, fonte);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'falha no sombreador');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // um ponto dourado no lugar da foto, ate ela chegar
    this.foto = [3, 4];
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([180, 143, 63]));
    this.locais = {};
    this.qualidade = Math.min(devicePixelRatio || 1, 1.75);
  }

  async carregar(arquivo) {
    // em alguns lugares (pasta local, paginas isoladas) o navegador nao deixa a
    // animacao ler o arquivo de imagem; nesse caso usa a copia em texto
    if (location.protocol !== 'file:') {
      try { return await this.vestir(arquivo); } catch { /* tenta a copia */ }
    }
    await new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = 'js/tecido-local.js';
      s.onload = ok;
      s.onerror = erro;
      document.head.append(s);
    });
    return this.vestir(window.TECIDO_LOCAL);
  }

  async vestir(origem) {
    const img = new Image();
    img.src = origem;
    await img.decode();
    // potencia de dois, para ter versoes menores e nao cintilar no circulo pequeno
    const gl = this.gl;
    const lado = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    let c;
    try { // redimensiona fora da linha principal, sem travar a introducao
      c = await createImageBitmap(img, { resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high' });
    } catch {
      c = document.createElement('canvas');
      c.width = c.height = lado;
      c.getContext('2d').drawImage(img, 0, 0, lado, lado);
    }
    const pano = gl.createTexture();
    const antes = gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D, pano);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); }
    catch (e) { gl.bindTexture(gl.TEXTURE_2D, antes); throw e; }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.foto = [img.naturalWidth, img.naturalHeight];
    this.pronta = true;
  }

  medir(larg, alt) {
    this.larg = larg;
    this.alt = alt;
    this.minimo = devicePixelRatio >= 2 ? 1 : .65;
    // teto de pixels: em telas enormes a cena nao precisa da resolucao toda
    const q = this.real = Math.min(this.qualidade, Math.sqrt(2.3e6 / (larg * alt)));
    this.tela.width = Math.round(larg * q);
    this.tela.height = Math.round(alt * q);
    this.gl.viewport(0, 0, this.tela.width, this.tela.height);
  }

  // se a maquina nao acompanha, baixa a resolucao em vez de engasgar
  vigiar(ms) {
    if (ms > 99) return; // aba trocada ou carregamento, nao conta
    this.media = this.media ? this.media + (ms - this.media) * .06 : ms;
    this.contados = (this.contados || 0) + 1;
    if (this.contados < 25 || this.media < 21 || this.fixo) return;
    const menor = Math.max(this.minimo, this.real * .78);
    if (this.antes && this.media > this.antes.media * .9) {
      // baixar nao ajudou: o limite e de outra coisa, entao a nitidez volta
      this.qualidade = this.antes.real;
      this.fixo = true;
    } else if (menor < this.real - .02) {
      this.antes = { real: this.real, media: this.media };
      this.qualidade = menor;
    } else return;
    this.contados = this.media = 0;
    this.medir(this.larg, this.alt);
  }

  desenhar(u) {
    const gl = this.gl, q = this.real;
    const v = {
      uTela: [this.tela.width, this.tela.height],
      uCentro: [u.x * q, u.y * q], uRaio: [u.raio * q],
      uTempo: [u.tempo], uGiro: [u.giro], uCresce: [u.cresce], uAbre: [u.abre], uMergulho: [u.mergulho],
      uVento: [u.vento], uVeu: [u.veu], uLuz: u.luz, uFoto: this.foto, uFoco: [.47, .63, .47, .66], uSolo: [0]
    };
    for (const k in v) {
      const l = this.locais[k] ??= gl.getUniformLocation(this.prog, k);
      gl[`uniform${v[k].length}f`](l, ...v[k]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
window.Cena = Cena;

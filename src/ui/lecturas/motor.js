// El motor de las animaciones fluidas (SPEC 3.49): la foto del ticket y la pantalla siguiente son un solo dibujo, hecho con la
// tarjeta gráfica (WebGL2), de principio a fin. Cada animación dice cómo viaja cada trozo del ticket hasta su sitio en la
// pantalla nueva (fluidas.js). Aquí va lo común: los programas de base, el lienzo, y buscar la tinta de la foto. Sin librerías.
import { q, qa, tope } from './comun.js?v=0.9.56';
import { lienzo, letrasDe } from './calca.js?v=0.9.56';

// ---------- Programas de base ----------

// R: tamaño de la app · t: segundos · dim: cuánto se ha oscurecido lo de detrás · g: cuánto ha crecido el ticket hasta ser la hoja
// P: sitio de la foto · Hj: sitio de la hoja · D: color de detrás · ej: centro e inclinación del ticket · ti: papel y tinta
// O: pantalla anterior · F: foto · Q: foto sin tinta · N: pantalla nueva sin fondo · C: pantalla nueva · J: tabla de alturas
export const COMUN = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 R;
uniform float t, dim, g, claro, corte, kx;
uniform vec4 P, Hj, D, ej;
uniform vec3 B, acc, tx;
uniform vec2 ti;
uniform sampler2D O, F, Q, N, C, J;
#define PI 3.14159265
float io(float x){
  x=clamp(x,0.,1.);
  return x*x*x*(x*(x*6.-15.)+10.);
}
float sale(float x){
  x=clamp(x,0.,1.);
  return 1.-pow(1.-x,3.);
}
float muelle(float x){ return x<=0. ? 0. : x>=1. ? 1. : 1.-exp(-6.5*x)*cos(8.*x)*(1.-x); }
float azar(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float ruido(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);
}
float nube(vec2 p){ return ruido(p)*.55+ruido(p*2.1+7.)*.3+ruido(p*4.3+3.)*.15; }
vec2 rizo(vec2 p){
  float e=.12;
  float a=nube(p+vec2(0,e)),b=nube(p-vec2(0,e)),c=nube(p+vec2(e,0)),d=nube(p-vec2(e,0));
  return vec2(a-b,d-c)/(2.*e);
}
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
float tinta(vec3 c){ return 1.-smoothstep(mix(ti.y,ti.x,.25),mix(ti.y,ti.x,.86),lum(c)); }
float caja(vec2 p, vec4 r, float q){
  vec2 h=r.zw*.5, d=abs(p-r.xy-h)-h+q;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-q;
}
vec4 sitio(vec2 p){ return vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.); }
`;
export const VLLENA = `${COMUN}void main() {
  vec2 c = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(c * 2. - 1., 0, 1);
}`;
export const FRAG = `${COMUN}
uniform float dprz;
out vec4 sal;
vec2 px(){ return vec2(gl_FragCoord.x, R.y*dprz-gl_FragCoord.y)/dprz; }
vec3 vieja(vec2 p){ return mix(texture(O,p/R).rgb, D.rgb, D.a*dim); }
vec3 nueva(vec2 p){ return texture(C,p/R).rgb; }
float cubre(float d){ return clamp(.5-d,0.,1.); }
/** La foto en un punto de la pantalla (con la foto en su sitio), con la tinta ya borrada donde toca. */
vec3 foto(vec2 q){
  vec2 uv=(q-P.xy)/P.zw;
  float b=dot(q-ej.xy,vec2(-ej.w,ej.z));
  float e=texelFetch(J,ivec2(1,int(clamp(b+R.y*.5,0.,R.y-1.))),0).x;
  return mix(texture(F,uv).rgb,texture(Q,uv).rgb,e);
}
float revela(float y){ return texelFetch(J,ivec2(0,int(clamp(y,0.,R.y-1.))),0).y; }
/** Qué punto del ticket acaba en este punto de la pantalla nueva: cada línea cae sobre su fila. */
vec2 origen(vec2 p){
  float y=clamp(p.y,0.,R.y-1.001);
  int i=int(y);
  float b=mix(texelFetch(J,ivec2(0,i),0).x,texelFetch(J,ivec2(0,i+1),0).x,fract(y));
  return ej.xy+(p.x-R.x*.5)*kx*ej.zw+b*vec2(-ej.w,ej.z);
}
/** El papel se vuelve fondo de la app y la tinta, su texto. "q" es el mismo punto sin tinta: así la mesa oscura no cuenta como letra. */
vec3 tenida(vec3 f, vec3 q, float k){ return mix(mix(f,B,k),mix(f,tx,k),clamp(tinta(f)-tinta(q),0.,1.)); }
vec3 sinTinta(vec2 q){ return texture(Q,(q-P.xy)/P.zw).rgb; }
/** Un punto de una tira del ticket que se convierte en un trozo de pantalla: el papel se estira y las letras no. u de -.5 a .5, v de 0 a 1, z = tira y destino. */
vec3 tira(float u, float v, vec4 z, float s, float den){
  vec2 n=vec2(-ej.w,ej.z), lo=ej.xy+u*P.z*ej.zw;
  float est=mix(1.,max(1.,(z.w-z.z)*(P.z/R.x)/(z.y-z.x)),smoothstep(0.,.45,s)), w=.5+(v-.5)*est;
  vec2 o=lo+mix(z.x,z.y,v)*n, oi=lo+mix(z.x,z.y,clamp(w,0.,1.))*n;
  vec3 q=sinTinta(o);
  vec3 f=mix(q,texture(F,(oi-P.xy)/P.zw).rgb,step(abs(w-.5),.5)*(1.-smoothstep(.4,.62,s)));
  f=tenida(f,mix(q,sinTinta(oi),step(abs(w-.5),.5)),smoothstep(.12,.5,s));
  f=mix(mix(q,B,smoothstep(.12,.5,s)),f,den);
  return mix(f,nueva(vec2((u+.5)*R.x,mix(z.z,z.w,v))),smoothstep(.58,.9,s));
}
/** Lo de detrás: la pantalla anterior y, subiendo por encima, la hoja nueva todavía vacía. */
vec3 fondo(vec2 p, float k){
  vec4 h=Hj;
  h.y+=(1.-k)*(R.y-Hj.y+30.);
  return mix(mix(vieja(p),nueva(p),k*(1.-cubre(caja(p,Hj,26.)))),B,cubre(caja(p,h,26.)));
}
`;
/** El ticket crece hasta ser la hoja: el fondo de las que mueven letras sueltas. */
export const F_CARTA = `${FRAG}
void main(){
  vec2 p=px();
  vec4 c=mix(P,Hj,g);
  float d=caja(p,c,mix(10.,26.,g));
  vec3 v=mix(vieja(p),nueva(p),smoothstep(.55,1.,g));
  v*=1.-.5*(1.-g)*exp(-pow(max(d,0.)/26.,2.))*step(.001,dim);
  vec3 f=mix(foto(P.xy+(p-c.xy)/c.zw*P.zw),B,io(g*1.15));
  f=mix(f,nueva(p),max(revela(p.y),smoothstep(.93,1.,g)*step(p.y,Hj.y+3.)));
  sal=vec4(mix(v,f,cubre(d)*min(1.,dim*4.)),1);
}`;
/** Trozos de la pantalla nueva que entran a su sitio. modo 0: se desliza · 1: crece a lo ancho · 2: asoma por detrás de una línea · 3: crece desde un punto */
export const V_TROZO = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 b;
layout(location=2) in vec4 d;
layout(location=3) in vec4 m;
uniform vec2 foco;
out vec2 v;
out float al, lim;
void main(){
  float q=(t-d.x)/d.y, s=m.w>.5?muelle(q):sale(q);
  al=clamp(q*2.4,0.,1.);
  lim=1e4;
  vec2 z=c*b.zw, p=b.xy;
  v=(p+z)/R;
  if(m.x==1.) z.x*=s;
  else if(m.x==2.){
    lim=b.y+b.w*.5;
    p.y+=(1.-s)*b.w;
    al=step(0.,q);
  }
  else if(m.x==3.){
    float e=exp(-m.y*(1.-s));
    p=foco+(b.xy-foco)*e;
    z*=e;
    al=smoothstep(0.,.4,q);
  }
  else {
    p+=d.zw*(1.-s);
    z*=mix(m.y,1.,s);
  }
  gl_Position=sitio(p+z);
}`;
export const F_TROZO = `${FRAG}
uniform float ya;
in vec2 v;
in float al, lim;
void main(){
  if(px().y>lim) discard;
  sal=texture(N,v)*al*(1.-ya);
}`;

// ---------- El lienzo ----------

const TEXTURAS = ['O', 'F', 'Q', 'N', 'C', 'J'];

/**
 * Un lienzo con sus programas. `null` si el móvil no puede.
 * @param {number} W ancho de la app
 * @param {number} H
 */
export function motor(W, H) {
  const dpr = Math.min(2, devicePixelRatio || 1), lz = lienzo(W * dpr, H * dpr);
  lz.className = 'lt-gl';
  lz.setAttribute('aria-hidden', 'true');
  const gl = lz.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const comunes = {}, hechos = new Map(), DATO = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' };

  const sombra = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const programa = (vs, fs) => {
    const ya = hechos.get(vs + fs);
    if (ya) return ya;
    const p = gl.createProgram(), a = sombra(gl.VERTEX_SHADER, vs), b = sombra(gl.FRAGMENT_SHADER, fs), u = {};
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`lectura: ${gl.getShaderInfoLog(a)}${gl.getShaderInfoLog(b)}${gl.getProgramInfoLog(p)}`);
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const x = gl.getActiveUniform(p, i);
      u[x.name.replace('[0]', '')] = { sitio: gl.getUniformLocation(p, x.name), tipo: x.type };
    }
    const hecho = { p, u };
    hechos.set(vs + fs, hecho);
    return hecho;
  };
  const da = ({ u }, datos) => {
    for (const [k, v] of Object.entries(datos)) {
      if (!u[k]) continue;
      const { sitio, tipo } = u[k];
      if (typeof v === 'number') gl.uniform1f(sitio, v);
      else gl[DATO[tipo]](sitio, v);
    }
  };
  const usa = (P) => {
    gl.useProgram(P.p);
    TEXTURAS.forEach((n, i) => P.u[n] && gl.uniform1i(P.u[n].sitio, i));
    da(P, comunes);
  };
  const abreTextura = (n, premultiplica) => {
    gl.activeTexture(gl.TEXTURE0 + TEXTURAS.indexOf(n));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplica);
  };
  const textura = (n, src, pequena = false) => {
    abreTextura(n, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (pequena) gl.generateMipmap(gl.TEXTURE_2D); // se ve más pequeña de lo que es
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pequena ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  };

  // J: una tabla de dos columnas. 0, por altura de la pantalla nueva: de dónde viene y si ya se ve. 1, por altura del ticket: si la tinta ya se ha ido.
  const J = new Float32Array(2 * H * 4);
  abreTextura('J', false);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 2, H, 0, gl.RGBA, gl.FLOAT, J);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, lz.width, lz.height);
  const vacio = gl.createVertexArray();
  return {
    lz, gl, dpr, W, H, J, comunes, textura,
    subeJ() {
      abreTextura('J', false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, H, gl.RGBA, gl.FLOAT, J);
    },
    /** Deja un programa listo: compilado y usado una vez, que es cuando de verdad se prepara. */
    calienta(vs, fs) {
      usa(programa(vs, fs));
      gl.bindVertexArray(vacio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** Un dibujo a pantalla completa. */
    lleno(fs) {
      const p = programa(VLLENA, fs);
      return (datos = {}) => {
        usa(p);
        da(p, datos);
        gl.bindVertexArray(vacio);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    },
    /**
     * Muchos trozos iguales, cada uno con sus números.
     * @param {number[]} partes cuántos números lleva cada dato
     * @param {number[]|Float32Array} datos
     * @param {[number, number]} [malla] columnas y filas de cada trozo; sin malla son puntos
     */
    trozos(vs, fs, partes, datos, malla) {
      const p = programa(vs, fs), vao = gl.createVertexArray(), paso = partes.reduce((a, b) => a + b, 0), n = datos.length / paso;
      gl.bindVertexArray(vao);
      let esquinas = 0;
      if (malla) {
        const [a, b] = malla, v = [];
        for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) v.push((x + i) / a - 0.5, (y + j) / b - 0.5);
        esquinas = v.length / 2;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      }
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, datos instanceof Float32Array ? datos : new Float32Array(datos), gl.DYNAMIC_DRAW);
      let van = 0;
      partes.forEach((k, i) => {
        const l = malla ? i + 1 : i;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, k, gl.FLOAT, false, paso * 4, van * 4);
        if (malla) gl.vertexAttribDivisor(l, 1);
        van += k;
      });
      return (o = {}, otros = null) => {
        if (!n) return;
        usa(p);
        da(p, o);
        gl.bindVertexArray(vao);
        if (otros) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, otros); }
        if (malla) gl.drawArraysInstanced(gl.TRIANGLES, 0, esquinas, n);
        else gl.drawArrays(gl.POINTS, 0, n);
      };
    },
    fuera() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      lz.remove();
    },
  };
}

// ---------- La tinta de la foto ----------

/** Deja respirar a la app cada pocos milisegundos: mientras se busca la tinta se puede estar escribiendo el gasto. */
function pausas(ms = 7) {
  let desde = performance.now();
  return async () => {
    if (performance.now() - desde < ms) return;
    await new Promise((ok) => setTimeout(ok));
    desde = performance.now();
  };
}

/**
 * Lo que hay en la foto: dónde está la tinta de cada letra, el título, el total y cómo es el papel limpio.
 * «a» y «b» son la posición a lo largo y a lo alto del ticket, con el ticket enderezado.
 * @param {CanvasImageSource} img
 * @param {{ x: number, y: number, w: number, h: number }} P el sitio de la foto en la pantalla
 * @param {import('./comun.js').Renglon[]} L
 * @param {number} H alto de la app
 */
export async function analiza(img, P, L, H) {
  const respira = pausas(), K = 2, w = Math.round(P.w * K), h = Math.round(P.h * K), c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, luz = new Uint8Array(w * h);
  for (let i = 0; i < luz.length; i++) luz[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  await respira();

  const ang = [...L.map((l) => l.ang)].sort((a, b) => a - b)[L.length >> 1], co = Math.cos(ang), si = Math.sin(ang), wl = Math.max(...L.map((l) => l.w));
  const ex = L.reduce((s, l) => s + l.cx, 0) / L.length, ey = (L[0].cy + L.at(-1).cy) / 2, alto = L[0].h;
  /** De ticket enderezado a pantalla. */
  const aPantalla = (a, b) => [ex + a * co - b * si, ey + a * si + b * co];
  /** Lo claro que es un punto del ticket; -1 si cae fuera de la foto. */
  const en = (a, b) => {
    const i = Math.round((ex + a * co - b * si - P.x) * K), j = Math.round((ey + a * si + b * co - P.y) * K);
    return i >= 0 && j >= 0 && i < w && j < h ? luz[j * w + i] : -1;
  };
  const deB = (l) => (l.cx - ex) * -si + (l.cy - ey) * co;

  // Cómo de claro es el papel y cómo de oscura la tinta, mirando solo dentro de las líneas.
  const m = [];
  for (const l of L) for (let a = -wl / 2; a < wl / 2; a += 2) for (let b = -l.h / 2; b < l.h / 2; b += 1) { const v = en(a, deB(l) + b); if (v >= 0) m.push(v); }
  m.sort((a, b) => a - b);
  const papel = m[Math.floor(m.length * 0.8)] || 240, negro = m[Math.floor(m.length * 0.015)] || 40, umbral = negro + (papel - negro) * 0.6;
  await respira();

  /** Cuánta tinta hay a una altura del ticket, y dónde empieza y acaba. */
  const fila = (b) => {
    let n = 0, k = 0, a0 = 1e3, a1 = -1e3;
    for (let a = -wl / 2 - 4; a <= wl / 2 + 4; a += 0.5) {
      const v = en(a, b);
      if (v < 0) continue;
      n++;
      if (v < umbral) { k++; a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
    }
    return [n ? k / n : 1, a0, a1];
  };
  /** Dónde acaba el papel por arriba (-1) o por abajo (1): varias filas seguidas casi negras son la mesa. */
  const borde = (desde, s) => {
    let b = desde, malas = 0;
    while (malas < 7 && Math.abs(b) < H) { b += s * 0.5; malas = fila(b)[0] > 0.62 ? malas + 1 : 0; }
    return b - s * 4;
  };
  const bT = borde(deB(L[0]), -1), bB = borde(deB(L.at(-1)), 1), bandas = [];
  let banda = null;
  for (let b = bT; b <= bB; b += 0.5) {
    const [f, a0, a1] = fila(b);
    if (f <= 0.006) continue;
    if (banda && b - banda.b1 < 2) Object.assign(banda, { b1: b, a0: Math.min(banda.a0, a0), a1: Math.max(banda.a1, a1), f: Math.max(banda.f, f) });
    else bandas.push(banda = { b0: b, b1: b, a0, a1, f });
  }
  await respira();
  const texto = bandas.filter((z) => !(z.f > 0.45 && z.b1 - z.b0 < 4)); // sin las rayas que separan
  const arriba = texto.filter((z) => z.b1 < deB(L[0]) - alto * 0.5 + 2), abajo = texto.filter((z) => z.b0 > deB(L.at(-1)) + alto * 0.5 - 2);

  const hayRaya = (u, b) => [-0.5, 0, 0.5].some((j) => { const v = en(u, b + j); return v >= 0 && v < umbral + (papel - negro) * 0.15; });
  /** ¿Este punto es de una raya del ticket y no de una letra? Lo es si la tinta sigue de lado más de lo que mide una letra. */
  const esRaya = (a, b) => {
    let n = 1;
    for (const s of [-1, 1]) for (let k = 1; k < 15 && hayRaya(a + s * k, b); k++) n++;
    return n > 13;
  };
  /** Las letras de una banda, una a una. */
  const letras = (b, hh) => {
    const s = [];
    let r = null;
    for (let a = -wl / 2 - 6; a <= wl / 2 + 6; a += 0.5) {
      let hay = false;
      for (let v = -hh / 2; v <= hh / 2 && !hay; v += 0.5) { const luces = en(a, b + v); hay = luces >= 0 && luces < umbral && !esRaya(a, b + v); }
      if (!hay) r = null;
      else if (r && r.a1 - r.a0 < hh * 0.8) r.a1 = a;
      else s.push(r = { a0: a, a1: a });
    }
    return s.map((z) => { const a = (z.a0 + z.a1) / 2, [px, py] = aPantalla(a, b); return { x: px, y: py, w: z.a1 - z.a0 + 1.4, h: hh, a }; });
  };
  /** Los puntos con tinta entre dos alturas. */
  const tintas = (ba, bb, paso = 0.5) => {
    const s = [];
    for (let b = ba; b < bb; b += paso) for (let a = -wl / 2 - 6; a < wl / 2 + 6; a += paso) { const v = en(a, b); if (v >= 0 && v < umbral) s.push([...aPantalla(a, b), a]); }
    return s;
  };

  // Papel limpio: la tinta se tapa con la media del papel que tiene alrededor.
  const limpio = lienzo(w, h), lx = limpio.getContext('2d'), LADO = 8;
  lx.drawImage(c, 0, 0);
  const ld = lx.getImageData(0, 0, w, h), o = ld.data;
  for (let y = 0; y < h; y++) {
    if (!(y % 8)) await respira();
    for (let i = 0; i < w; i++) {
      if (luz[y * w + i] > papel - 14) continue;
      const X = i / K + P.x - ex, Y = y / K + P.y - ey, a = X * co + Y * si, b = -X * si + Y * co;
      if (a < -wl / 2 - 6 || a > wl / 2 + 6 || b < bT + 2 || b > bB - 2) continue;
      const i0 = Math.max(0, i - LADO), i1 = Math.min(w - 1, i + LADO), j0 = Math.max(0, y - LADO), j1 = Math.min(h - 1, y + LADO);
      let claro = 0, r = 0, g = 0, az = 0, n = 0;
      for (let j = j0; j <= j1; j += 2) for (let k = i0; k <= i1; k += 2) claro = Math.max(claro, luz[j * w + k]);
      for (let j = j0; j <= j1; j += 2) for (let k = i0; k <= i1; k += 2) {
        const z = j * w + k;
        if (luz[z] > claro - 12) { r += d[z * 4]; g += d[z * 4 + 1]; az += d[z * 4 + 2]; n++; }
      }
      const z = (y * w + i) * 4;
      if (n) { o[z] = r / n; o[z + 1] = g / n; o[z + 2] = az / n; }
    }
  }
  lx.putImageData(ld, 0, 0);
  return {
    limpio, papel: papel / 255, negro: negro / 255, ang, co, si, ex, ey, wl, alto, bT, bB, deB, en, letras, tintas,
    titulo: arriba.sort((a, b) => (b.b1 - b.b0) - (a.b1 - a.b0))[0] ?? null,
    total: abajo.find((z) => z.b1 - z.b0 > alto * 0.4) ?? null,
    bFoto: [(P.y - ey) / co, (P.y + P.h - ey) / co],
  };
}

// ---------- La pantalla nueva ----------

/** Las medidas de «Repartir por líneas», ya abierta, en puntos de la app. */
export function medidas(raiz) {
  const R = raiz.getBoundingClientRect(), s = (k, r) => q(k, r ?? q('#hoja', raiz));
  const de = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect(), x = r.left - R.left, y = r.top - R.top;
    return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
  };
  const conLetras = (e) => (e ? { ...de(e), letras: letrasDe(e, R) } : null);
  const sc = de(s('.tk-scroll')), corte = sc.y + sc.h;
  const filas = qa('#hoja .tk-ln', raiz).map((f) => {
    const r = de(f), nombre = s('.tk-n', f), precio = s('.tk-precio span', f) ?? s('.tk-precio', f);
    return { ...r, y1: r.y + r.h, ve: r.y + 26 < corte, nombre: letrasDe(nombre, R), precio: letrasDe(precio, R), rn: de(nombre), rp: de(precio), sub: de(s('.tk-quien', f)), sep: de(s('.tk-separa span', f)), tic: de(s('.tk-tic', f)) };
  });
  return {
    hoja: de(q('#hoja', raiz)), sc, corte, filas, veo: filas.filter((f) => f.ve), pie: de(s('.tk-bandeja')), cab: de(s('.tk-cab')), titulo: conLetras(s('.tk-cab h1')), sello: de(s('.tk-sello')),
    atras: de(s('.tk-cab .tk-bot')), aviso: de(s('.tk-estado')), mas: de(s('.tk-mas')), total: conLetras(s('.tk-total')),
  };
}

/** Un color de CSS en números de 0 a 1. */
export const colorDe = (c) => {
  const x = lienzo(1, 1).getContext('2d');
  x.fillStyle = c;
  x.fillRect(0, 0, 1, 1);
  return [...x.getImageData(0, 0, 1, 1).data].map((v) => v / 255);
};

/**
 * Rellena la tabla de alturas: cuánto se ve ya de la pantalla nueva en cada altura y cuánta tinta se ha ido del ticket.
 * @param {any} m el motor
 * @param {((y: number) => number)|null} [ve]
 * @param {((b: number) => number)|null} [va]
 */
export function tabla(m, ve = null, va = null) {
  for (let y = 0; y < m.H; y++) {
    m.J[y * 8 + 1] = ve ? ve(y) : 0;
    m.J[y * 8 + 4] = va ? va(y - m.H / 2) : 0;
  }
  m.subeJ();
}

/**
 * Qué altura del ticket acaba en cada altura de la pantalla nueva: cada línea cae sobre su fila.
 * @param {any} e la escena de fluidas.js
 */
export function alturas({ m, M, L, A, W, H }) {
  const k = [[0, A.bFoto[0]]], esc = A.wl / (W - 28);
  const mete = (y, b, alto) => {
    const [y0, b0] = k.at(-1);
    if (y <= y0 + 1) return;
    const s = Math.min((alto / 2) * esc, A.alto * 0.42);
    k.push([y - alto / 2, Math.max(b - s, b0)], [y + alto / 2, Math.max(b + s, b0)]);
  };
  if (A.titulo && M.titulo) mete(M.titulo.cy, (A.titulo.b0 + A.titulo.b1) / 2, M.titulo.h);
  M.veo.forEach((f, i) => L[i] && mete(f.rn.cy, A.deB(L[i]), f.rn.h));
  if (A.total) mete(M.pie.y + M.pie.h * 0.2, (A.total.b0 + A.total.b1) / 2, 20);
  k.push([H, Math.max(A.bFoto[1], k.at(-1)[1])]);
  for (let y = 0, i = 0; y < H; y++) {
    while (i < k.length - 2 && k[i + 1][0] < y) i++;
    const [[y0, b0], [y1, b1]] = [k[i], k[i + 1]];
    m.J[y * 8] = b0 + (b1 - b0) * tope((y - y0) / Math.max(1, y1 - y0), 0, 1);
  }
}

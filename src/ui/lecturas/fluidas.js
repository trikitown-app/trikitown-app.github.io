// Nueve de las quince animaciones al leer un ticket (SPEC 3.49): la pantalla siguiente sale del propio ticket, sin cortes.
// Tiempos en segundos desde el toque. La foto entra en 0,36 s, creciendo desde el botón que se ha tocado (lecturas.js).
import { azar, tope, mezcla, io, sale, luzDe } from './comun.js?v=0.9.55';
import { COMUN, FRAG, VLLENA, F_CARTA, V_TROZO, F_TROZO, tabla } from './motor.js?v=0.9.55';

/** Cuándo empieza a moverse el ticket, ya con la foto en su sitio. */
const T0 = 0.38;
/** Como mucho, en cuántas tiras se parte el ticket: las filas que caben en el iPhone más alto y tres más. */
const ZONAS = 20;
const { PI, sin, cos, min, max, floor } = Math;

/**
 * @typedef {object} Escena
 * @property {any} m el motor
 * @property {number} W
 * @property {number} H
 * @property {{ x: number, y: number, w: number, h: number }} P el sitio de la foto
 * @property {import('./comun.js').Renglon[]} L
 * @property {any} M medidas de la pantalla nueva
 * @property {any} A lo que hay en la foto (`analiza`)
 * @property {HTMLCanvasElement} N la pantalla nueva sin fondo
 * @property {number[]} B color del fondo nuevo
 * @property {number[]} av los colores de la gente, seguidos
 * @property {number[]} coral
 * @typedef {{ ms: number, pinta: (t: number) => void }} Animacion
 */

// ---------- Piezas comunes ----------

const TROZO = [4, 4, 4];
/** Un trozo de la pantalla nueva que entra a su sitio (ver V_TROZO). */
const trozo = (r, t0, dura, { dx = 0, dy = 0, modo = 0, esc = 1, bota = 0 } = {}) => (r && r.w > 0.5 && r.h > 0.5 ? [r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, t0, dura, dx, dy, modo, esc, 0, bota] : []);
const franja = (e, y0, y1) => ({ x: 0, y: y0, w: e.W, h: y1 - y0 });

/** Lo que no sale directamente de una letra del ticket: iconos, detalles, líneas y el pie con los totales. */
function restos(e, tf, tCab, tPie, { titulo, total }) {
  const { M, W, H } = e, c = (r) => r && { ...r, h: min(r.y + r.h, M.corte) - r.y };
  const D = [
    ...trozo(M.atras, tCab, 0.4, { dx: 16 }), ...trozo(M.sello, tCab + 0.12, 0.4, { dy: 9 }), ...trozo(franja(e, M.sc.y - 1.5, M.sc.y + 0.5), tCab, 0.6, { modo: 1 }),
    ...trozo(M.aviso, tCab + 0.12, 0.5, { esc: 0.94, dy: 14 }), ...(titulo ? trozo(M.titulo, tCab, 0.45, { dy: 12 }) : []),
  ];
  M.veo.forEach((f, i) => {
    const t = tf(i), l = f.precio[0];
    if (i) D.push(...trozo({ x: 14, y: f.y - 0.5, w: W - 28, h: 2 }, t - 0.12, 0.55, { modo: 1 }));
    D.push(...trozo(c(f.sub), t, 0.4, { dy: 9 }), ...trozo(c(f.sep), t + 0.05, 0.5, { esc: 0.5, bota: 1 }), ...trozo(c(f.tic), t + 0.08, 0.5, { esc: 0.2, bota: 1 }));
    if (l) D.push(...trozo(c({ x: f.rp.x - 1, y: l.y + l.h, w: f.rp.w + 2, h: f.rp.y + f.rp.h + 1.5 - l.y - l.h }), t, 0.4, { modo: 1 })); // la raya de debajo del precio
  });
  D.push(...trozo(c(M.mas), tPie - 0.05, 0.45, { dy: 14 }));
  if (M.total && M.total.y < M.corte) {
    D.push(...trozo(franja(e, M.total.y - 1, M.total.y + 1), tPie - 0.1, 0.55, { modo: 1 }));
    if (total) D.push(...trozo({ x: 14, y: M.total.y + 2, w: W - 28, h: min(M.total.y + M.total.h, M.corte) - M.total.y - 2 }, tPie, 0.45, { dy: 14 }));
  }
  D.push(...trozo(franja(e, M.pie.y - 1, H), tPie, 0.7, { dy: M.pie.h * 0.75, bota: 1 }));
  return D;
}

/** El ticket partido a lo alto, con el trozo de pantalla nueva en que se convierte cada parte. */
function zonas({ M, L, A, H }) {
  const n = min(M.veo.length, L.length, ZONAS - 3), b = L.map((l) => A.deB(l)), paso = L.length > 1 ? (b.at(-1) - b[0]) / (L.length - 1) : 20;
  const Z = [{ b0: A.bFoto[0] - 10, b1: b[0] - paso / 2, y0: M.hoja.y, y1: M.veo[0].y }];
  for (let i = 0; i < n; i++) Z.push({ b0: b[i] - paso / 2, b1: b[i] + paso / 2, y0: M.veo[i].y, y1: i === n - 1 ? min(M.veo[i].y1, M.corte) : M.veo[i + 1].y });
  const bt = b[n - 1] + paso / 2, bf = A.bFoto[1] + 10, yt = Z.at(-1).y1, yp = M.pie.y - 8, bm = bt + (bf - bt) * 0.34;
  if (yp - yt > 30) Z.push({ b0: bt, b1: bm, y0: yt, y1: yp }, { b0: bm, b1: bf, y0: yp, y1: H });
  else Z.push({ b0: bt, b1: bf, y0: yt, y1: H });
  return Z;
}

/** Separa el nombre del precio por el hueco más grande. */
function parte(s) {
  let hueco = 0, c = s.length;
  for (let j = 1; j < s.length; j++) { const h = s[j].x - s[j - 1].x; if (h > hueco) { hueco = h; c = j; } }
  return [s.slice(0, c), s.slice(c)];
}

/** Cuándo se va la tinta de cada altura del ticket: el título al empezar, cada línea a su hora y el total al final. */
const seVa = ({ A, L }, t, tl) => {
  const b = L.map((l) => A.deB(l));
  return (y) => {
    if (A.titulo && y < A.titulo.b1 + 3) return +(t >= T0);
    if (A.total && y > A.total.b0 - 3) return +(t >= tl(L.length));
    return +b.some((v, i) => Math.abs(v - y) < A.alto * 0.62 && t >= tl(i));
  };
};
const alto = (z) => z.b1 - z.b0, medio = (z) => (z.b0 + z.b1) / 2;

// ---------- Letras: cada una vuela y acaba siendo una letra de su fila ----------

const V_LETRA = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 a;
layout(location=2) in vec4 b;
layout(location=3) in vec4 d;
out vec2 vF, vN;
out float vS, vA;
void main(){
  float q=clamp((t-d.x-d.y)/.86,0.,1.), s=io(q), v=sin(PI*q);
  vec2 l=b.xy-a.xy;
  float n=length(l);
  vec2 pe=vec2(-l.y,l.x)/max(n,1.);
  vec2 z=mix(a.zw,b.zw,s)*(1.+.24*v), o=c*a.zw;
  vF=(a.xy+vec2(o.x*ej.z-o.y*ej.w,o.x*ej.w+o.y*ej.z)-P.xy)/P.zw;
  vN=(b.xy+c*b.zw)/R;
  float fase=b.x*.012+d.z*.38-t*5., an=mix(atan(ej.w,ej.z),0.,s)+v*(.24*cos(fase));
  vec2 k=c*z;
  k=vec2(k.x*cos(an)-k.y*sin(an),k.x*sin(an)+k.y*cos(an));
  vec2 p=mix(a.xy,b.xy,s)+pe*v*(10.+.13*n)+vec2(0,1)*v*(15.*sin(fase)-14.);
  vS=s;
  vA=step(d.x-.001,t)*mix(1.,d.w,smoothstep(.08,.42,s));
  gl_Position=sitio(p+k);
}`;
const F_LETRA = `${FRAG}
uniform float ya;
in vec2 vF, vN;
in float vS, vA;
void main(){
  float k=tinta(texture(F,vF).rgb);
  vec4 r=mix(P,Hj,g);
  vec3 den=mix(vec3(.13),tx,smoothstep(.3,.62,io(g*1.15))), fue=mix(vec3(.96),tx,g);
  vec3 co=mix(den,fue,cubre(-caja(px(),r,14.)));
  sal=mix(vec4(co,1)*k,texture(N,vN),smoothstep(.46,.68,vS))*vA*(1.-ya);
}`;

/** @param {Escena} e @returns {Animacion} */
function letras(e) {
  const { m, L, M, A } = e, D = [], n = L.length, cada = min(0.075, 0.5 / n), tl = (i) => T0 + 0.04 + i * cada, carta = m.lleno(F_CARTA);
  const deTotal = A.total && M.total ? A.letras(medio(A.total), alto(A.total) + 5) : [], deTitulo = A.titulo ? A.letras(medio(A.titulo), alto(A.titulo) + 5) : [];
  const van = (ori, des, t, k, ve) => {
    if (!ori.length) return;
    des.forEach((d, j) => {
      const o = ori[min(ori.length - 1, floor((j * ori.length) / des.length))];
      D.push(o.x, o.y, o.w, o.h, d.x + d.w / 2, ve ? d.y + d.h / 2 : min(d.y, M.pie.y + 30), d.w, d.h, t, 0.2 * tope((d.x - 14) / 360, 0, 1), k, ve ? 1 : 0);
    });
  };
  const fila = (ori, d1, d2, t, k, ve) => { const [o1, o2] = parte(ori); van(o1, d1, t, k, ve); van(o2, d2, t, k, ve); };
  L.forEach((l, i) => { const f = M.filas[i]; if (f) fila(A.letras(A.deB(l), l.h * 0.95), f.nombre, f.precio, tl(i), i, f.ve); });
  van(deTitulo, M.titulo.letras, T0, -1, true);
  if (deTotal.length) fila(deTotal, ...parte(M.total.letras), tl(n), n, M.total.y + M.total.h * 0.6 < M.corte);
  const R = restos(e, (i) => tl(i) + 0.78, T0 + 0.75, tl(min(n, 7)) + 0.5, { titulo: !deTitulo.length, total: !deTotal.length });
  M.veo.slice(n).forEach((f, i) => R.push(...trozo(franja(e, f.y, min(f.y1, M.corte)), tl(n + i) + 0.6, 0.45, { dy: 14 }))); // filas que no salen de la foto
  const vuela = m.trozos(V_LETRA, F_LETRA, [4, 4, 4], D, [1, 1]), otros = m.trozos(V_TROZO, F_TROZO, TROZO, R, [1, 1]), ms = max(2300, (tl(n) + 1.12) * 1000);
  return {
    ms,
    pinta(t) {
      m.comunes.g = io((t - T0 - 0.08) / 0.95);
      const ya = io((t - ms / 1000 + 0.16) / 0.14); // aparece la pantalla entera y los trozos sueltos se apagan
      tabla(m, () => ya, seVa(e, t, tl));
      carta(); otros({ ya }); vuela({ ya });
    },
  };
}

// ---------- Tinta: cada punto vuela en bandada y cae en un punto de la pantalla nueva ----------

const V_TINTA = `${COMUN}
layout(location=0) in vec4 a;
layout(location=1) in vec4 d;
layout(location=2) in vec4 k;
uniform vec3 av[6];
uniform float dprz;
out vec4 co;
void main(){
  float q=(t-d.x)/d.y, s=io(q), v=sin(PI*clamp(q,0.,1.));
  vec2 p=mix(a.xy,a.zw,s);
  vec2 f=rizo(mix(a.xy,a.zw,s*.55)*.0052+vec2(t*.32,-t*.22));
  p+=f*v*88.+vec2(sin(d.z*40.),cos(d.z*57.))*v*7.;
  vec2 ce=R*vec2(.5,.46), r=p-ce;
  float an=v*v*1.25*exp(-dot(r,r)/90000.);
  p=ce+mat2(cos(an),-sin(an),sin(an),cos(an))*r;
  vec3 h=av[int(k.w)];
  h=mix(h,claro>.5?h*.78:mix(h,vec3(1),.25),.6);
  co=vec4(mix(mix(vec3(.14),h,smoothstep(.03,.22,q)),k.rgb,smoothstep(.62,.98,q)),1)*step(0.,q)*(1.-smoothstep(1.1,1.3,q));
  gl_Position=sitio(p);
  gl_PointSize=(mix(1.,d.w,s)+v*1.15)*dprz;
}`;
const F_TINTA = `${FRAG}
in vec4 co;
void main(){
  vec2 c=gl_PointCoord-.5;
  float r=smoothstep(.5,.36,length(c));
  sal=co*r;
}`;
/** Como mucho, los puntos que vuelan. */
const CUPO = 21000;

/** Los puntos de la pantalla nueva: finos en las letras y gordos dentro de lo que va relleno. Cada uno: x, y, dónde está su color y su tamaño. */
function destinos({ N, m, B }) {
  const w = N.width, h = N.height, K = m.dpr, d = N.getContext('2d').getImageData(0, 0, w, h).data, g = Math.round(2 * K), malla = Math.round(3 * K), fondo = luzDe(B) * 255, finos = [], gordos = [];
  const igual = (i, j) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) < 18 && d[j + 3] > 200;
  for (let y = g; y < h - g; y++) for (let x = g; x < w - g; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 120 || Math.abs(luzDe(d, i) - fondo) < 26) continue;
    if (igual(i, i - g * 4) && igual(i, i + g * 4) && igual(i, i - g * w * 4) && igual(i, i + g * w * 4)) { if (!(x % malla) && !(y % malla)) gordos.push([x / K, y / K, i, 3.5]); }
    else finos.push([x / K, y / K, i, 1.25]);
  }
  const p = (CUPO - gordos.length) / max(1, finos.length);
  return { puntos: [...finos.filter(() => Math.random() < p), ...gordos], color: d };
}

/** @param {Escena} e @returns {Animacion} */
function tinta(e) {
  const { m, L, M, A, P } = e, { puntos, color } = destinos(e), nv = min(M.veo.length, L.length), hh = A.alto * 0.55, b = L.map((l) => A.deB(l));
  const de = b.map((v) => A.tintas(v - hh, v + hh)), b0 = b[0] - hh, b1 = b.at(-1) + hh, y0 = M.veo[0].y;
  let cab = A.tintas(A.bT + 1, b0), pie = [...A.tintas(b1, A.bB - 1), ...de.slice(nv).flat()];
  if (cab.length < 50) cab = [...de[0]];
  if (pie.length < 50) pie = [...de[nv - 1]];
  /** De la cabecera, de cada fila y del pie: la tinta de la foto, los puntos adonde va y cuándo sale. */
  const G = [{ o: cab, d: [], t: T0 }, ...de.slice(0, nv).map((o, i) => ({ o, d: [], t: T0 + 0.04 + i * 0.06 })), { o: pie, d: [], t: T0 + 0.1 + nv * 0.06 }];
  const deY = (y) => { if (y < y0) return 0; const i = y < M.corte ? M.veo.findIndex((f, j) => j < nv && y < f.y1) : -1; return i < 0 ? nv + 1 : i + 1; };
  for (const p of puntos) G[deY(p[1])].d.push(p);
  const D = new Float32Array(puntos.length * 12);
  let n = 0;
  G.forEach((z, k) => {
    if (!z.o.length) return;
    z.o.sort((p, q) => p[0] - q[0]);
    z.d.sort((p, q) => p[0] - q[0]);
    z.d.forEach(([x, y, i, tam], j) => {
      const o = z.o[tope(floor((j / z.d.length + azar(-0.045, 0.045)) * z.o.length), 0, z.o.length - 1)], s = Math.random();
      D.set([o[0], o[1], x, y, z.t + 0.2 * tope((o[0] - P.x) / P.w, 0, 1) + s * 0.07, 1.12 + s * 0.1, s, tam, color[i] / 255, color[i + 1] / 255, color[i + 2] / 255, k % 6], n++ * 12);
    });
  });
  const vuela = m.trozos(V_TINTA, F_TINTA, [4, 4, 4], D.subarray(0, n * 12)), carta = m.lleno(F_CARTA), fin = G.at(-1).t;
  const cuando = (y) => { if (y > b1) return fin; if (y <= b0) return T0; const i = b.findIndex((v) => y < v + hh + 2); return i < 0 ? T0 : i < nv ? G[i + 1].t : fin; };
  return {
    ms: (fin + 1.62) * 1000,
    pinta(t) {
      m.comunes.g = io((t - T0 - 0.28) / 1.05);
      tabla(m, (y) => io((t - G[deY(y)].t - 1.24) / 0.24), (y) => sale((t - cuando(y)) / 0.32));
      carta(); vuela({ av: e.av });
    },
  };
}

// ---------- Cuerdas: cada línea se encoge en una cuerda de luz, vibra y se queda como la raya de su fila ----------

const V_CUERDA = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 a;
layout(location=2) in vec4 b;
layout(location=3) in vec4 d;
uniform vec3 av[6];
out float vV, vU, vQ, vE;
out vec3 vC;
void main(){
  float u=c.x+.5, q=(t-d.x)/.72, s=io(q*1.24-pow(sin(PI*u),2.)*.24);
  vec2 p=mix(mix(a.xy,a.zw,u),mix(b.xy,b.zw,u),s);
  float ya=max(0.,t-d.x-.42), am=d.y*exp(-ya*4.6)*smoothstep(.1,.5,q);
  p.y+=am*(sin(PI*d.z*u)*cos(t*31.+d.w)+.35*sin(PI*(d.z+2.)*u)*cos(t*47.+d.w));
  vE=step(9.5,d.w);
  vV=c.y*22.;
  vU=u;
  vQ=t-d.x;
  vC=av[int(mod(d.w,10.))];
  gl_Position=sitio(p+vec2(0,c.y*22.));
}`;
const F_CUERDA = `${FRAG}
in float vV, vU, vQ, vE;
in vec3 vC;
void main(){
  float n=exp(-vV*vV/1.1), h=exp(-vV*vV/26.)*.42, k=smoothstep(0.,.16,vQ), f=1.-smoothstep(mix(1.,.2,vE),mix(1.45,.55,vE),vQ), x=smoothstep(0.,.02,vU)*smoothstep(1.,.98,vU);
  vec3 co=mix(vec3(.14),vC,k);
  float viv=smoothstep(.05,.4,vQ);
  float al=max(n,h*viv)*step(0.,vQ)*f*x;
  sal=vec4(mix(co,vec3(1),n*.45*viv*(1.-claro))*al,al*mix(1.,.55,(1.-claro)*(1.-n)));
}`;
const V_APLASTA = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 a;
layout(location=2) in vec2 d;
out vec2 vF;
out float vA;
void main(){
  float q=clamp((t-d.x)/.22,0.,1.), s=q*q;
  vec2 o=c*a.zw;
  vF=(a.xy+vec2(o.x*ej.z-o.y*ej.w,o.x*ej.w+o.y*ej.z)-P.xy)/P.zw;
  o.y=mix(o.y,o.y*.05+a.w*.0,s);
  vA=step(d.x,t)*(1.-smoothstep(.75,1.,q));
  gl_Position=sitio(a.xy+vec2(o.x*ej.z-o.y*ej.w,o.x*ej.w+o.y*ej.z));
}`;
const F_APLASTA = `${FRAG}
in vec2 vF;
in float vA;
void main(){
  float k=tinta(texture(F,vF).rgb);
  sal=vec4(vec3(.13),1)*k*vA;
}`;

/** @param {Escena} e @returns {Animacion} */
function cuerdas(e) {
  const { m, L, M, A, W, H } = e, n = min(M.veo.length, L.length), cada = min(0.08, 0.5 / L.length), tl = (i) => T0 + 0.05 + i * cada, S = [], F = [], R = [];
  const cuerda = (b, a0, a1, y, t, k, h, sobra = false) => {
    const p = (a) => [A.ex + a * A.co - b * A.si, A.ey + a * A.si + b * A.co];
    S.push(...p(a0), ...p(a1), 0, y, W, y, t + 0.1, 15 - (k % 3) * 2, 2 + (k % 3), (k % 6) + (sobra ? 10 : 0));
    F.push(...p((a0 + a1) / 2), a1 - a0 + 6, h, t, 0);
  };
  if (A.titulo) cuerda(medio(A.titulo), A.titulo.a0, A.titulo.a1, M.sc.y - 0.5, T0, 5, alto(A.titulo) + 5);
  L.forEach((l, i) => cuerda(A.deB(l), -l.w / 2, l.w / 2, i < n ? min(M.veo[i].y1, M.corte) - 0.5 : M.pie.y - 4, tl(i), i, l.h, i >= n));
  if (A.total) cuerda(medio(A.total), A.total.a0, A.total.a1, M.pie.y - 4, tl(L.length), 4, alto(A.total) + 5);
  const sube = (y0, y1, t) => R.push(...trozo(franja(e, y0, y1), t, 0.62, { modo: 2 })), tp = tl(min(L.length, 8)) + 0.55;
  sube(M.hoja.y, M.sc.y, T0 + 0.62);
  if (M.aviso) R.push(...trozo(M.aviso, T0 + 0.72, 0.5, { esc: 0.94, dy: 14 }));
  M.veo.slice(0, n).forEach((f, i) => sube(f.y, min(f.y1, M.corte), tl(i) + 0.6));
  if (M.pie.y - M.veo[n - 1].y1 > 30) sube(M.veo[n - 1].y1, M.corte, tp);
  R.push(...trozo(franja(e, M.pie.y - 1, H), tp, 0.75, { dy: M.pie.h * 0.8, bota: 1 }));
  const carta = m.lleno(F_CARTA), tensa = m.trozos(V_CUERDA, F_CUERDA, [4, 4, 4], S, [72, 1]), chafa = m.trozos(V_APLASTA, F_APLASTA, [4, 2], F, [1, 1]), otros = m.trozos(V_TROZO, F_TROZO, TROZO, R, [1, 1]), ms = (tp + 0.95) * 1000;
  return {
    ms,
    pinta(t) {
      m.comunes.g = io((t - T0 - 0.12) / 0.85);
      const ya = io((t - ms / 1000 + 0.16) / 0.14);
      tabla(m, () => ya, seVa(e, t, tl));
      carta(); otros({ ya }); chafa(); tensa({ av: e.av });
    },
  };
}

// ---------- Cintas: el ticket se abre en tiras de papel que ondean y se tumban en su sitio ----------

const V_CINTA = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 a;
layout(location=2) in vec4 d;
uniform float som;
out vec2 vO, vD;
out float vS, vL, vV, vZ;
flat out vec4 vK;
void main(){
  float u=c.x+.5, v=c.y+.5, la=d.z>0.?u:1.-u, s=io((t-d.x-la*.3)/.82), e=sin(PI*s);
  vK=a;
  vO=ej.xy+c.x*P.z*ej.zw+mix(a.x,a.y,v)*vec2(-ej.w,ej.z);
  vD=vec2(u*R.x,mix(a.z,a.w,v));
  float on=u*6.2*d.z-t*6.5+d.y*.8, z=e*(66.+40.*sin(on));
  vL=e*cos(on)*d.z;
  vec2 p=mix(vO,vD,s);
  p.y+=e*(14.*sin(on*.7+1.)-z*.34);
  p.x+=e*d.z*20.;
  vec2 ce=R*.5;
  p=ce+(p-ce)*(1.+z/820.);
  if(som>.5) p+=vec2(6.,.62*z+8.)*e;
  vS=s;
  vV=v;
  vZ=e;
  gl_Position=sitio(p);
}`;
const F_CINTA = `${FRAG}
uniform float som;
in vec2 vO, vD;
in float vS, vL, vV, vZ;
flat in vec4 vK;
void main(){
  float dp=cubre(caja(vO,P,10.)), den=mix(dp,1.,smoothstep(.1,.36,vS));
  if(som>.5){
    sal=vec4(0,0,0,.5*vZ*smoothstep(0.,.3,vV)*smoothstep(1.,.7,vV)*den);
    return;
  }
  vec3 co=tira(vD.x/R.x-.5,vV,vK,vS,cubre(caja(vO,P,0.)));
  float l=vL;
  co=co*(1.+l*.2)+vec3(1)*pow(max(l,0.),4.)*mix(.13,.06,claro)+acc*pow(max(-l,0.),3.)*.12*(1.-claro);
  co*=1.-.25*vZ*(smoothstep(.9,1.,vV));
  sal=vec4(co,1)*den;
}`;
/** Lo de detrás de las tiras: la pantalla anterior y la hoja nueva, todavía vacía, que sube. */
const F_ATRAS = `${FRAG}
uniform float fin;
void main(){ sal=vec4(fondo(px(),fin),1); }`;

/** @param {Escena} e @returns {Animacion} */
function cintas(e) {
  const { m } = e, Z = zonas(e), empieza = (i) => T0 + 0.02 + i * min(0.07, 0.55 / Z.length);
  const cinta = m.trozos(V_CINTA, F_CINTA, [4, 4], Z.flatMap((z, i) => [z.b0, z.b1, z.y0, z.y1, empieza(i), i, i % 2 ? -1 : 1, 0]), [60, 2]), carta = m.lleno(F_CARTA), atras = m.lleno(F_ATRAS);
  tabla(m);
  return {
    ms: (empieza(Z.length - 1) + 1.3) * 1000,
    pinta(t) {
      if (t < T0) return carta();
      atras({ fin: io((t - T0 - 0.02) / 0.85) });
      cinta({ som: 1 }); // primero, las sombras
      return cinta({ som: 0 });
    },
  };
}

// ---------- Gotas: el papel se vuelve líquido, se separa en filas y las filas se juntan ----------

const F_GOTAS = `${FRAG}
uniform vec4 zc[${ZONAS}], zs[${ZONAS}];
uniform float n, vivo, abre, fin, sube;
uniform float zg[${ZONAS}], zh[${ZONAS}];
float una(int i, vec2 p){
  vec2 q=p-zc[i].xy;
  float an=zg[i];
  q=vec2(q.x*cos(an)+q.y*sin(an),-q.x*sin(an)+q.y*cos(an));
  vec2 h=zc[i].zw;
  float r=min(mix(10.,min(h.x,h.y),vivo),min(h.x,h.y));
  vec2 d=abs(q)-h+r;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
float todas(vec2 p){
  float d=1e3, k=1.+30.*vivo;
  for(int i=0;i<int(n);i++){
    float x=una(i,p), e=max(k-abs(d-x),0.)/k;
    d=min(d,x)-e*e*k*.25;
  }
  return max(d,caja(p,P,10.)-460.*abre);
}
void main(){
  vec2 p=px();
  float d=todas(p);
  vec2 g2=vec2(todas(p+vec2(1.5,0))-todas(p-vec2(1.5,0)),todas(p+vec2(0,1.5))-todas(p-vec2(0,1.5)));
  vec2 no=g2/max(length(g2),.001);
  float bo=smoothstep(-9.,0.,d);
  vec2 q=p-no*bo*bo*7.*vivo;
  vec3 co=vec3(0);
  float w=0.;
  for(int i=0;i<int(n);i++){
    float x=una(i,q), pe=exp(-max(x+6.,0.)*mix(1.4,.28,vivo));
    if(pe<1e-7) continue;
    vec2 l=q-zc[i].xy;
    float an=zg[i];
    l=vec2(l.x*cos(an)+l.y*sin(an),-l.x*sin(an)+l.y*cos(an));
    l/=zc[i].zw;
    float s=zs[i].w;
    vec2 o=ej.xy+l.x*P.z*.5*ej.zw+mix(zs[i].x,zs[i].y,l.y*.5+.5)*vec2(-ej.w,ej.z);
    co+=tira(l.x*.5,clamp(l.y*.5+.5,0.,1.),vec4(zs[i].xy,zs[i].z-zh[i],zs[i].z+zh[i]),s,cubre(caja(o,P,0.)))*pe;
    w+=pe;
  }
  co/=max(w,1e-7);
  float al=cubre(d);
  vec3 fo=fondo(p,sube);
  float so=exp(-pow(max(d-2.,0.)/22.,2.))*mix(.4,.24,claro)*vivo;
  fo*=1.-so*(1.-al);
  float br=pow(max(dot(no,normalize(vec2(-.45,-.9))),0.),2.5)*smoothstep(-9.,-1.,d);
  float ba=pow(max(dot(no,normalize(vec2(.4,.9))),0.),2.)*smoothstep(-14.,-1.,d);
  co+=vivo*(vec3(1)*br*mix(.62,.4,claro)*(1.-lum(co)*.75)+acc*ba*.4*(1.-lum(co)*.6));
  co=mix(co,co*(1.-.16*bo),vivo);
  sal=vec4(mix(fo,mix(co,nueva(p),fin),max(al,fin)),1);
}`;

/** @param {Escena} e @returns {Animacion} */
function gotas(e) {
  const { m, A, W, P } = e, Z = zonas(e), n = Z.length, zc = new Float32Array(ZONAS * 4), zs = new Float32Array(ZONAS * 4), zg = new Float32Array(ZONAS), zh = new Float32Array(ZONAS), dibuja = m.lleno(F_GOTAS), carta = m.lleno(F_CARTA);
  tabla(m);
  return {
    ms: 2250,
    pinta(t) {
      if (t < T0) return carta();
      Z.forEach((z, i) => {
        const s = io((t - T0 - 0.12 - i * min(0.05, 0.4 / n)) / 1.12), v = sin(PI * tope((t - T0 - i * 0.03) / 1.5, 0, 1)), b = medio(z);
        zc.set([
          mezcla(A.ex - b * A.si, W / 2, s) + v * 15 * sin(t * 5.2 + i * 1.9), mezcla(A.ey + b * A.co, (z.y0 + z.y1) / 2, s) + v * (i - (n - 1) / 2) * 5,
          mezcla(P.w / 2, W / 2 + 1, s) * (1 - v * (0.13 + 0.1 * sin(i * 2.4 + 1))), mezcla(alto(z) / 2, (z.y1 - z.y0) / 2, s) * (1 - v * 0.2) + 0.6,
        ], i * 4);
        zs.set([z.b0, z.b1, (z.y0 + z.y1) / 2, s], i * 4);
        zh[i] = (z.y1 - z.y0) / 2;
        zg[i] = A.ang * (1 - s) + v * 0.035 * sin(t * 4 + i * 2.3);
      });
      return dibuja({ zc, zs, zg, zh, n, vivo: sin(PI * tope((t - T0) / 1.72, 0, 1)) ** 0.8, abre: tope((t - T0) / 0.35, 0, 1), fin: io((t - 1.95) / 0.28), sube: io(t - T0 - 0.35) });
    },
  };
}

// ---------- Acordeón: el ticket se pliega en zigzag y se abre siendo la pantalla ----------

const V_PLIEGUE = `${COMUN}
layout(location=0) in vec2 c;
layout(location=1) in vec4 a;
layout(location=2) in vec4 d;
layout(location=3) in vec4 m;
uniform vec4 giro;
out vec2 vO, vD;
out float vS, vL, vV;
flat out vec4 vK;
void main(){
  float v=c.y+.5;
  vK=a;
  vO=ej.xy+c.x*P.z*ej.zw+mix(a.x,a.y,v)*vec2(-ej.w,ej.z);
  vD=vec2((c.x+.5)*R.x,mix(a.z,a.w,v));
  vec2 k=vec2(c.x*2.*m.x,mix(d.x,d.y,v));
  float z=mix(d.z,d.w,v);
  vec2 p=giro.xy+vec2(k.x*giro.z-k.y*giro.w,k.x*giro.w+k.y*giro.z);
  float w=1.-z/720.;
  vec2 ce=R*.5;
  p=ce+(p-ce)/w;
  vec4 q=sitio(p);
  vS=m.y;
  vL=m.z;
  vV=v;
  gl_Position=vec4(q.xy*w,0.,w);
}`;
const F_PLIEGUE = `${FRAG}
in vec2 vO, vD;
in float vS, vL, vV;
flat in vec4 vK;
void main(){
  float dp=cubre(caja(vO,P,10.)), den=mix(dp,1.,smoothstep(.1,.36,vS));
  vec3 co=tira(vD.x/R.x-.5,vV,vK,vS,cubre(caja(vO,P,0.)));
  float l=abs(vL);
  co*=1.+(vL>0.?.1:mix(-.42,-.2,claro))*l;
  co+=vec3(1)*max(vL,0.)*.05*(1.-claro);
  float pl=min(vV,1.-vV);
  co*=1.-l*.38*exp(-pl*9.);
  sal=vec4(co,1)*den;
}`;

/** @param {Escena} e @returns {Animacion} */
function acordeon(e) {
  const { m, A, W, H, P } = e, Z = zonas(e), n = Z.length, D = new Float32Array(n * 12), carta = m.lleno(F_CARTA), atras = m.lleno(F_ATRAS), dibuja = m.trozos(V_PLIEGUE, F_PLIEGUE, [4, 4, 4], D, [1, 1]), centro = (Z[0].b0 + Z.at(-1).b1) / 2;
  tabla(m);
  return {
    ms: 2300,
    pinta(t) {
      if (t < T0) return carta();
      const S = io((t - T0 - 0.32) / 1.2), lado = (i) => (i % 2 ? -1 : 1);
      const pliegues = Z.map((z, i) => {
        const s = io((t - T0 - 0.42 - i * min(0.045, 0.36 / n)) / 0.95), an = 1.2 * sin(PI * tope((t - T0 - i * 0.02) / 1.62, 0, 1)) ** 1.15, h = mezcla(alto(z), z.y1 - z.y0, s);
        D.set([z.b0, z.b1, z.y0, z.y1], i * 12);
        D.set([mezcla(P.w * 0.5, W / 2, s), s, lado(i) * sin(an), 0], i * 12 + 8);
        return { alto: h * cos(an), hondo: lado(i) * h * sin(an) };
      });
      let hondo = 0;
      const desde = pliegues.map((p) => { const a = hondo; hondo += p.hondo; return a; }), media = desde.reduce((s, a) => s + a, 0) / n;
      let y = mezcla(centro, 0, S) - pliegues.reduce((s, p) => s + p.alto, 0) / 2;
      pliegues.forEach((p, i) => { D.set([y, y + p.alto, desde[i] - media * 0.5, desde[i] + p.hondo - media * 0.5], i * 12 + 4); y += p.alto; });
      const g = A.ang * (1 - io((t - T0) / 0.7));
      atras({ fin: io((t - T0 - 0.3) / 0.95) });
      return dibuja({ giro: [mezcla(A.ex, W / 2, S), mezcla(A.ey, (Z[0].y0 + H) / 2, S), cos(g), sin(g)] }, D);
    },
  };
}

// ---------- Rollo: el ticket se enrolla hacia arriba y el rollo baja desenrollando la lista ----------

const F_ROLLO = `${FRAG}
uniform vec4 ro;
uniform float cola, queda, fin, gira;
void main(){
  vec2 p=px();
  float c=ro.x, r=ro.y, x0=ro.z, x1=ro.w;
  vec3 fo=vieja(p);
  float ix=cubre(max(x0-p.x,p.x-x1));
  if(queda>.5){
    vec4 pr=P;
    pr.w=clamp(c-P.y,20.,P.w);
    float d=caja(p,pr,10.);
    fo*=1.-.45*exp(-pow(max(d,0.)/26.,2.));
    if(p.y<c) fo=mix(fo,foto(p),cubre(d));
  }
  else {
    vec3 nu=nueva(p);
    fo=mix(fo,nu,step(p.y,c)*fin);
  }
  float y=(p.y-c)/r, so=queda>.5?-1.:1.;
  float s1=exp(-max(y-1.,0.)*1.5)*step(1.,y)*.6, s2=exp(-max(-y-1.,0.)*2.2)*step(y,-1.)*.42;
  float vi=smoothstep(0.,6.,r);
  fo*=1.-(s1+s2)*ix*vi;
  if(abs(y)<1.&&r>.5){
    float an=asin(y), lu=cos(an+.75);
    vec2 b=vec2(mix(P.x,P.x+P.z,(p.x-x0)/(x1-x0)),P.y+mod(gira+an*r*.9,P.w*.8)+P.w*.1);
    vec3 pa=mix(texture(Q,(b-P.xy)/P.zw).rgb,texture(F,(b-P.xy)/P.zw).rgb,.3*cola);
    vec3 pb=mix(vec3(.93,.92,.89),mix(B,vec3(1),.1),1.-cola);
    vec3 co=mix(pb,pa,cola);
    co*=.42+.62*max(lu,0.);
    co+=pow(max(cos(an+.95),0.),22.)*mix(.32,.2,claro);
    co+=acc*pow(max(sin(an),0.),4.)*.22*(1.-cola);
    float cp=fract((an*r+gira)/26.);
    co*=1.-.05*smoothstep(.9,1.,cp);
    fo=mix(fo,co,ix*smoothstep(1.,1.-1.2/r,abs(y)));
  }
  sal=vec4(fo,1);
}`;

/** @param {Escena} e @returns {Animacion} */
function rollo(e) {
  const { m, W, H, P, M } = e, f = m.lleno(F_ROLLO), carta = m.lleno(F_CARTA), GIRA = 1.06, FINO = 7, GORDO = 31;
  tabla(m);
  return {
    ms: 2400,
    pinta(t) {
      if (t < T0) return carta();
      if (t < GIRA) {
        const k = io((t - T0) / (GIRA - T0)) ** 0.9;
        return f({ ro: [mezcla(P.y + P.h + 10, P.y - 14, k), mezcla(FINO, GORDO, Math.sqrt(k)), P.x - 1, P.x + P.w + 1], cola: 1, queda: 1, gira: P.h - k * P.h, fin: 0 });
      }
      const k = io((t - GIRA) / 0.34), b = tope((t - GIRA - 0.26) / 0.98, 0, 1), baja = b * b * (3 - 2 * b);
      return f({ ro: [mezcla(mezcla(P.y - 14, M.hoja.y - 30, k), H + 60, baja), mezcla(mezcla(GORDO, GORDO + 5, k), 20, baja), mezcla(P.x - 1, -2, k), mezcla(P.x + P.w + 1, W + 2, k)], cola: 1 - io((t - GIRA) / 0.55), queda: 0, gira: baja * H, fin: b > 0 ? 1 : 0 });
    },
  };
}

// ---------- Calor: un borde caliente se abre desde el centro y detrás está la lista ----------

const F_REVELA = `${FRAG}
uniform float frente;
uniform vec3 calor;
void main(){
  vec2 p=px();
  vec2 c=vec2(R.x*.5,ej.y);
  float di=length((p-c)*vec2(1.12,.84))/520., nu=ruido(p*.0085+vec2(0,-t*.5))*.65+ruido(p*.021+vec2(4.,-t*.9))*.35-.5, v=frente-di-nu*.2, ca=exp(-pow((v-.05)/.08,2.));
  vec2 q=p+rizo(p*.009+vec2(t*.4,-t*.8))*9.*ca+normalize(p-c+.01)*-7.*ca;
  float k=io((v+.02)/.36);
  vec2 o=mix(q,origen(q),k);
  float den=cubre(caja(o,P,mix(10.,0.,k))), de0=cubre(caja(p,P,10.));
  o=clamp(o,P.xy+1.,P.xy+P.zw-1.);
  vec3 f=tenida(foto(o),sinTinta(o),smoothstep(0.,.22,k));
  vec3 vi=vieja(q)*(1.-.45*(1.-k)*exp(-pow(max(caja(o,P,10.),0.)/26.,2.)));
  vec3 co=mix(mix(vi,B,smoothstep(.0,.3,k)),f,den);
  co=mix(co,nueva(q),smoothstep(.4,.95,k));
  float tu=smoothstep(-.1,0.,v)*(1.-smoothstep(0.,.05,v));
  co=mix(co,co*mix(vec3(1),calor,.6)*.8,tu*de0*.8);
  float a=exp(-pow((v-.004)/.0065,2.)), b=exp(-pow(max(v-.004,0.)/.05,2.))*step(.004,v)+exp(-pow(min(v-.004,0.)/.018,2.))*step(v,.004), viv=mix(.5,1.,de0);
  co+=(vec3(1.,.9,.72)*a*.85+calor*b*.42)*viv*mix(1.,.7,claro);
  sal=vec4(co,1);
}`;

/** @param {Escena} e @returns {Animacion} */
function calor({ m, coral }) {
  const f = m.lleno(F_REVELA), carta = m.lleno(F_CARTA);
  tabla(m);
  return { ms: 2150, pinta: (t) => (t < T0 ? carta() : f({ frente: -0.12 + ((t - T0) / 1.75) * 1.5, calor: coral })) };
}

// ---------- Zambullida: la cámara entra en una letra y al otro lado está la lista ----------

const F_ZAMBULLE = `${FRAG}
uniform vec2 cen, mira;
uniform float zoom, vel, llena, fin;
void main(){
  vec2 p=px();
  vec3 s=vec3(0);
  float w=0.;
  float ru=azar(p+t);
  for(int i=0;i<14;i++){
    float j=(float(i)+ru)/14.;
    float z=zoom*(1.+vel*(j-.5));
    vec2 o=mira+(p-cen)/z;
    float d=caja(o,P,10.)*z;
    vec3 v=vieja(cen+(p-cen)/(1.+(z-1.)*.35));
    v*=1.-.45*exp(-pow(max(d,0.)/26.,2.));
    s+=mix(v,foto(clamp(o,P.xy+1.,P.xy+P.zw-1.)),cubre(d));
    w+=1.;
  }
  s/=w;
  vec3 co;
  float ne=claro>.5?lum(s):1.-lum(s);
  co=mix(s,B,smoothstep(0.,1.,llena*1.7-.7+ne*.55*step(.001,llena)));
  vec4 h=Hj;
  h.y=mix(-60.,Hj.y,fin);
  h.w+=100.;
  co=mix(nueva(p),co,cubre(caja(p,h,26.)));
  sal=vec4(co,1);
}`;

/** Se entra por la tinta más gorda si la app está en oscuro, o por el papel si está en claro: así el color ya es el de la pantalla. */
function porDonde({ W, P, A, L, B }) {
  let mejor = -1, mira = [A.ex, A.ey];
  for (const [x, y] of A.tintas(A.deB(L[0]) - 6, A.deB(L.at(-1)) + 40, 1)) {
    if (Math.abs(x - W / 2) > P.w * 0.3) continue;
    const a = (x - A.ex) * A.co + (y - A.ey) * A.si, b = -(x - A.ex) * A.si + (y - A.ey) * A.co;
    let s = -Math.abs(x - W / 2) * 3;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const v = A.en(a + i * 0.5, b + j * 0.5); s += v >= 0 ? 255 - v : 0; }
    if (s > mejor) { mejor = s; mira = [x, y]; }
  }
  return luzDe(B) < 0.5 ? mira : [mira[0], mira[1] - A.alto * 0.5];
}

/** @param {Escena} e @returns {Animacion} */
function zambullida(e) {
  const { m, W, H, M } = e, cen = [W / 2, H * 0.46], mira = porDonde(e), n = M.veo.length, D = [], fin = M.veo[n - 1].y1;
  const por = (y0, y1, i, k) => D.push(...trozo(franja(e, y0, y1), 0.86 + i * 0.05, 1.05, { modo: 3, esc: k }));
  M.veo.forEach((f, i) => { const lejos = Math.abs(i - (n - 1) / 2); por(f.y, min(f.y1, M.corte), lejos * 0.7, 1.7 + lejos * 0.1); });
  por(M.hoja.y, M.veo[0].y, n * 0.5, 2.1);
  if (M.pie.y - fin > 30) por(fin, M.corte, n * 0.5, 2.1);
  por(M.pie.y - 1, H, n * 0.6, 2.3);
  const f = m.lleno(F_ZAMBULLE), carta = m.lleno(F_CARTA), otros = m.trozos(V_TROZO, F_TROZO, TROZO, D, [1, 1]);
  tabla(m);
  return {
    ms: 2250,
    pinta(t) {
      if (t < T0) return carta();
      const x = tope((t - T0) / 0.95, 0, 1), k = x * x * (1.7 - 0.7 * x), a = io((t - T0) / 0.55);
      f({ cen: [mezcla(mira[0], cen[0], a), mezcla(mira[1], cen[1], a)], mira, zoom: Math.exp(4.7 * k), vel: min(0.42, 0.5 * x * (1 - x * 0.4)), llena: tope((t - T0 - 0.4) / 0.46, 0, 1), fin: io((t - 1.15) / 0.75) });
      return otros({ foco: cen });
    },
  };
}

/** @type {Record<string, (e: Escena) => Animacion>} */
export const FLUIDAS = { tinta, letras, cuerdas, cintas, gotas, acordeon, rollo, calor, zambullida };

/** Los programas de cada una, para tenerlos listos antes del toque. */
export const PROGRAMAS = {
  tinta: [[V_TINTA, F_TINTA]],
  letras: [[V_LETRA, F_LETRA], [V_TROZO, F_TROZO]],
  cuerdas: [[V_CUERDA, F_CUERDA], [V_APLASTA, F_APLASTA], [V_TROZO, F_TROZO]],
  cintas: [[V_CINTA, F_CINTA], [VLLENA, F_ATRAS]],
  gotas: [[VLLENA, F_GOTAS]],
  acordeon: [[V_PLIEGUE, F_PLIEGUE], [VLLENA, F_ATRAS]],
  rollo: [[VLLENA, F_ROLLO]],
  calor: [[VLLENA, F_REVELA]],
  zambullida: [[VLLENA, F_ZAMBULLE], [V_TROZO, F_TROZO]],
};

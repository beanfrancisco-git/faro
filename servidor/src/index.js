// Faro · servidor de avisos (Cloudflare Worker).
// - Cada minuto: mira si toca un aviso al azar o una repregunta, y la manda.
// - /registrar: el celular se anota solo (suscripción, zona horaria y horarios).
// - /seguir: el celular cuenta qué respondió («lo elegí», «una peli», «corto»).
// - /probar: manda un aviso ya, para probar.
// Nada de esto guarda qué se respondió más allá de lo necesario para la próxima pregunta.
import T from "../../textos.js";
import { mandar } from "./push.js";

const ORIGEN = "https://beanfrancisco-git.github.io";
const CONTACTO = "https://github.com/beanfrancisco-git/faro";
const CFG0 = { trabDesde: 10, trabHasta: 18, avDesde: 18, avHasta: 24, avMin: 1, avMax: 3 };
const MIN = 60000;
const TOLERANCIA = 20;          // minutos: si el servidor se atrasa, el aviso todavía sale
const MAX_CELULARES = 20;

/* ---------- plan del día (igual que antes, en la zona horaria del celular) ---------- */
export function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export function enZona(date, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23"
  }).formatToParts(date).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, dow: p.weekday };
}
// De lunes a viernes, nada después de las 22:40. La mitad de los avisos (para arriba) cae de 21 en adelante.
const FIN_LABORABLE = 22 * 60 + 40, PICO = 21 * 60;
export const laborable = dia => !["Sat", "Sun"].includes(dia.dow);
export function franja(dia, c) {
  let a = c.avDesde * 60, b = c.avHasta * 60;
  if (laborable(dia) && a < c.trabHasta * 60 && b > c.trabDesde * 60) a = Math.max(a, c.trabHasta * 60);
  if (laborable(dia)) b = Math.min(b, FIN_LABORABLE);
  return [a, b];
}
export function plan(dia, c, clave, sal) {
  const r = seeded(sal + dia.fecha + clave);
  const [a, b] = franja(dia, c);
  if (b - a < 30) return [];
  const n = c.avMin + Math.floor(r() * (c.avMax - c.avMin + 1));
  const reparto = (desde, hasta, k) => {
    const seg = (hasta - desde) / k, out = [];
    for (let i = 0; i < k; i++) out.push(Math.round(desde + seg * i + seg * (0.2 + 0.6 * r())));
    return out;
  };
  if (a < PICO - 30 && b > PICO + 30 && n > 0) {
    const tarde = Math.ceil(n / 2);
    return [...reparto(a, PICO, n - tarde), ...reparto(PICO, b, tarde)];
  }
  return n > 0 ? reparto(a, b, n) : [];
}

/* ---------- repreguntas ---------- */
// Cada vez que seguís eligiendo, la próxima pregunta llega un poco antes (minutos, al azar dentro del rango).
export const RANGOS = [[10, 30], [10, 25], [9, 20], [8, 16], [7, 13]];
export const PELI = [100, 130];        // con una peli, no se pregunta hasta que más o menos termine
export function espera(modo, racha, r = Math.random) {
  const [a, b] = modo === "peli" ? PELI : RANGOS[Math.min(racha, RANGOS.length) - 1];
  return Math.round((a + (b - a) * r()) * MIN);
}
const tarde = (dia) => dia.min >= FIN_LABORABLE || dia.min < 6 * 60;

/* ---------- almacenamiento (KV) ---------- */
const leer = async (env, k) => { const v = await env.FARO.get(k); return v ? JSON.parse(v) : null; };
const guardar = (env, k, v) => env.FARO.put(k, JSON.stringify(v));

const pick = (lista, evitar) => {
  const l = lista.filter(x => x !== evitar);
  return l[Math.floor(Math.random() * l.length)] || lista[0];
};
const conf = env => ({ publica: env.VAPID_PUBLIC, privada: env.VAPID_PRIVATE, contacto: CONTACTO, fetcher: env.fetcher || fetch });
async function avisar(env, d, body, ruta) {
  return mandar(d.sub, { title: "Faro", body, url: "./?m=" + encodeURIComponent(body) + "#" + ruta }, conf(env));
}

/* ---------- cada minuto ---------- */
export async function cadaMinuto(env, ahoraMs = Date.now()) {
  const ids = (await leer(env, "ids")) || [];
  const ahora = new Date(ahoraMs);
  let enviados = 0, quedan = [...ids];
  for (const id of ids) {
    const d = await leer(env, "d:" + id);
    if (!d) { quedan = quedan.filter(x => x !== id); continue; }
    d.hechos = d.hechos || [];
    let s = await leer(env, "s:" + id), cambioD = false, cambioS = false;
    const tz = d.tz || "America/Argentina/Buenos_Aires", c = Object.assign({}, CFG0, d.cfg || {});
    const hoy = enZona(ahora, tz), ayer = enZona(new Date(ahoraMs - 864e5), tz);

    // Avisos al azar que tocan ahora.
    const debidos = [];
    for (const [dia, extra] of [[hoy, 0], [ayer, 1440]]) {
      for (const t of plan(dia, c, id, env.FARO_SAL || "")) {
        const atraso = hoy.min + extra - t, aid = dia.fecha + "@" + t;
        const pasado = hoy.min + extra > franja(dia, c)[1] + 10;
        if (atraso >= 0 && atraso <= TOLERANCIA && !pasado && !d.hechos.includes(aid)) debidos.push(aid);
      }
    }

    // Repregunta pendiente. Si nadie respondió la última en 90 min, la cadena se corta sola.
    if (s && s.enviado && ahoraMs - s.enviado > 90 * MIN) { s = null; cambioS = true; }
    const toca = s && !s.enviado && s.prox <= ahoraMs && ahoraMs - s.prox < 60 * MIN;
    const activa = s && !s.enviado && s.prox > ahoraMs;   // estás mirando algo que elegiste: no hay avisos al azar

    let r = null;
    if (toca) {
      const lista = s.modo === "peli" ? T.repregunta.peli : (tarde(hoy) ? T.repregunta.tarde : T.repregunta.sigue);
      const body = pick(lista, d.ultimo);
      r = await avisar(env, d, body, "seguir");
      if (r === 201) { s.enviado = ahoraMs; cambioS = true; d.ultimo = body; cambioD = true; enviados++; }
    } else if (debidos.length && !activa) {
      const body = pick(T.aviso[hoy.min >= PICO || hoy.min < 6 * 60 ? "noche" : "tarde"], d.ultimo);
      r = await avisar(env, d, body, "aviso");
      if (r === 201) { d.ultimo = body; enviados++; }
    }
    if (debidos.length && (r === 201 || activa || toca)) { d.hechos = [...d.hechos, ...debidos].slice(-30); cambioD = true; }

    if (r === 404 || r === 410) {           // la suscripción venció: se borra el celular
      quedan = quedan.filter(x => x !== id);
      await env.FARO.delete("d:" + id); await env.FARO.delete("s:" + id);
      continue;
    }
    if (cambioD) await guardar(env, "d:" + id, d);
    if (cambioS) s ? await guardar(env, "s:" + id, s) : await env.FARO.delete("s:" + id);
  }
  if (quedan.length !== ids.length) await guardar(env, "ids", quedan);
  return { celulares: quedan.length, enviados };
}

/* ---------- pedidos del celular ---------- */
const cors = { "Access-Control-Allow-Origin": ORIGEN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" };
const resp = (estado, cuerpo) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cors, "Content-Type": "application/json" } });
const valido = o => o && /^[a-z0-9-]{8,64}$/.test(o.id || "") && typeof o.secreto === "string" && o.secreto.length >= 16 && o.secreto.length <= 128;

async function autorizado(env, o) {
  if (!valido(o)) return null;
  const d = await leer(env, "d:" + o.id);
  return d && d.secreto === o.secreto ? d : null;
}

export async function pedido(req, env, ahoraMs = Date.now()) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const ruta = new URL(req.url).pathname;
  if (req.method === "GET" && ruta === "/") return new Response("Faro", { headers: cors });
  if (req.method !== "POST") return resp(405, { error: "método" });
  let o; try { o = await req.json(); } catch { return resp(400, { error: "json" }); }

  if (ruta === "/registrar") {
    if (!valido(o) || !o.sub || !/^https:\/\//.test(o.sub.endpoint || "") || !o.sub.keys || !o.sub.keys.p256dh || !o.sub.keys.auth) return resp(400, { error: "datos" });
    const previo = await leer(env, "d:" + o.id);
    if (previo && previo.secreto !== o.secreto) return resp(403, { error: "secreto" });
    const ids = (await leer(env, "ids")) || [];
    if (!ids.includes(o.id)) {
      if (ids.length >= MAX_CELULARES) return resp(409, { error: "lleno" });
      ids.push(o.id); await guardar(env, "ids", ids);
    }
    const cfg = {};
    for (const k of Object.keys(CFG0)) if (o.cfg && Number.isFinite(+o.cfg[k])) cfg[k] = +o.cfg[k];
    await guardar(env, "d:" + o.id, {
      secreto: o.secreto, sub: { endpoint: o.sub.endpoint, keys: { p256dh: o.sub.keys.p256dh, auth: o.sub.keys.auth } },
      tz: typeof o.tz === "string" ? o.tz.slice(0, 64) : "America/Argentina/Buenos_Aires", cfg,
      hechos: previo ? previo.hechos : [], ultimo: previo ? previo.ultimo : null
    });
    return resp(200, { ok: true });
  }

  const d = await autorizado(env, o);
  if (!d) return resp(403, { error: "secreto" });

  if (ruta === "/seguir") {
    if (o.modo === "corte") { await env.FARO.delete("s:" + o.id); return resp(200, { ok: true }); }
    if (o.modo !== "elegido" && o.modo !== "peli") return resp(400, { error: "modo" });
    const s = await leer(env, "s:" + o.id);
    const sigue = o.modo === "elegido" && s && s.modo === "elegido" && ahoraMs - (s.enviado || s.desde) < 120 * MIN;
    const racha = o.modo === "peli" ? 0 : (sigue ? s.racha + 1 : 1);
    const nuevo = { modo: o.modo, racha, desde: ahoraMs, prox: ahoraMs + espera(o.modo, racha), enviado: null };
    await guardar(env, "s:" + o.id, nuevo);
    return resp(200, { ok: true, minutos: Math.round((nuevo.prox - ahoraMs) / MIN) });
  }

  if (ruta === "/probar") {
    const body = pick(T.aviso.tarde, d.ultimo);
    const r = await avisar(env, d, body, "aviso");
    return resp(r === 201 ? 200 : 502, { ok: r === 201, estado: r });
  }
  return resp(404, { error: "ruta" });
}

export default {
  fetch: (req, env) => pedido(req, env),
  scheduled: (ev, env, ctx) => ctx.waitUntil(cadaMinuto(env, ev.scheduledTime))
};

// Faro: decide si toca mandar un aviso y lo manda.
// Corre en GitHub Actions cada 15 minutos (.github/workflows/avisos.yml).
// Cada día arma su propio plan al azar: entre avMin y avMax avisos dentro de la franja elegida,
// fuera del horario de trabajo. Nada de esto se escribe en los registros públicos.
import webpush from "web-push";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const T = new Function(fs.readFileSync(path.join(raiz, "textos.js"), "utf8").replace("export default", "return"))();
const ESTADO = path.join(raiz, "estado", "estado.json");
const PRUEBA = process.env.FARO_PRUEBA === "true";
const TOLERANCIA = 90; // minutos: GitHub a veces corre tarde

const { VAPID_PUBLIC, VAPID_PRIVATE, FARO_SUBS = "", FARO_SAL = "" } = process.env;
if (!VAPID_PUBLIC || !VAPID_PRIVATE) { console.log("Faltan las claves de los avisos."); process.exit(0); }
webpush.setVapidDetails("https://github.com/beanfrancisco-git/faro", VAPID_PUBLIC, VAPID_PRIVATE);

const codigos = FARO_SUBS.split(/\s+/).filter(x => x.startsWith("FARO:"));
let estado = {};
try { estado = JSON.parse(fs.readFileSync(ESTADO, "utf8")); } catch { estado = {}; }

function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

// Fecha, minuto del día y día de la semana en la zona horaria del celular.
function enZona(date, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23"
  }).formatToParts(date).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, dow: p.weekday };
}

// Plan del día: minutos (desde las 00:00) en que cae cada aviso.
// De lunes a viernes no hay avisos después de las 22:40 (a esa hora ya no sirve proponer cosas).
// Las ganas aparecen después de las 21: la mitad de los avisos (redondeando para arriba) cae de 21 en adelante.
const FIN_LABORABLE = 22 * 60 + 40, PICO = 21 * 60;
function franja(dia, c) {
  const laborable = !["Sat", "Sun"].includes(dia.dow);
  let a = c.avDesde * 60, b = c.avHasta * 60;
  if (laborable && a < c.trabHasta * 60 && b > c.trabDesde * 60) a = Math.max(a, c.trabHasta * 60);
  if (laborable) b = Math.min(b, FIN_LABORABLE);
  return [a, b];
}
function plan(dia, c, clave) {
  const r = seeded(FARO_SAL + dia.fecha + clave);
  const [a, b] = franja(dia, c);
  if (b - a < 30) return [];
  const n = c.avMin + Math.floor(r() * (c.avMax - c.avMin + 1));
  const reparto = (desde, hasta, k) => {
    const seg = (hasta - desde) / k, out = [];
    for (let i = 0; i < k; i++) out.push(Math.round(desde + seg * i + seg * (0.2 + 0.6 * r())));
    return out;
  };
  // Si la franja cruza las 21 y hay lugar antes y después, se parte en dos.
  if (a < PICO - 30 && b > PICO + 30 && n > 0) {
    const tarde = Math.ceil(n / 2);
    return [...reparto(a, PICO, n - tarde), ...reparto(PICO, b, tarde)];
  }
  return n > 0 ? reparto(a, b, n) : [];
}

const ahora = new Date();
let enviados = 0, vencidos = 0;
const siguen = [];

for (const cod of codigos) {
  let o;
  try { o = JSON.parse(Buffer.from(cod.slice(5), "base64").toString("utf8")); } catch { continue; }
  if (!o.s || !o.s.endpoint) continue;
  const clave = String(seeded(o.s.endpoint)()).slice(2, 12);
  const tz = o.tz || "America/Argentina/Buenos_Aires";
  const c = Object.assign({ trabDesde: 10, trabHasta: 18, avDesde: 18, avHasta: 24, avMin: 1, avMax: 3 }, o.c || {});
  const e = estado[clave] || { hechos: [] };

  // Hoy y ayer (por si el último aviso de la noche cae justo antes de las 00).
  const hoy = enZona(ahora, tz), ayer = enZona(new Date(ahora - 864e5), tz);
  const debidos = [];
  for (const [dia, extra] of [[hoy, 0], [ayer, 1440]]) {
    for (const t of plan(dia, c, clave)) {
      const atraso = hoy.min + extra - t, id = dia.fecha + "@" + t;
      const pasado = hoy.min + extra > franja(dia, c)[1] + 10;
      if (atraso >= 0 && atraso <= TOLERANCIA && !pasado && !e.hechos.includes(id)) debidos.push(id);
    }
  }
  if (PRUEBA) debidos.push("prueba@" + ahora.getTime());

  if (debidos.length) {
    const noche = hoy.min >= 21 * 60 || hoy.min < 6 * 60;
    const lista = T.aviso[noche ? "noche" : "tarde"].filter(x => x !== e.ultimo);
    const body = lista[Math.floor(Math.random() * lista.length)];
    try {
      await webpush.sendNotification(o.s, JSON.stringify({ title: "Faro", body, url: "./?m=" + encodeURIComponent(body) + "#aviso" }), { TTL: 1800, urgency: "normal" });
      enviados++;
      e.ultimo = body;
      e.hechos.push(...debidos.filter(x => !x.startsWith("prueba")));
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) vencidos++;
      else console.log("No se pudo mandar un aviso:", err.statusCode || err.message);
    }
  }
  e.hechos = e.hechos.slice(-40);
  estado[clave] = e;
  siguen.push(clave);
}

for (const k of Object.keys(estado)) if (!siguen.includes(k)) delete estado[k];
fs.mkdirSync(path.dirname(ESTADO), { recursive: true });
fs.writeFileSync(ESTADO, JSON.stringify(estado));
console.log(`Celulares: ${codigos.length}. Avisos mandados: ${enviados}.${vencidos ? ` Códigos vencidos: ${vencidos} (hay que activar los avisos de nuevo).` : ""}`);

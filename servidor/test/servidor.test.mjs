// Prueba del servidor con un almacenamiento y un servicio de avisos simulados.
import { pedido, cadaMinuto, espera, RANGOS, plan, enZona } from "../src/index.js";
let fallas = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fallas++; };
const MIN = 60000;

function entorno() {
  const kv = new Map(), salen = [];
  return {
    kv, salen,
    env: {
      FARO: { get: async k => kv.get(k) ?? null, put: async (k, v) => kv.set(k, v), delete: async k => kv.delete(k) },
      VAPID_PUBLIC: "BFJifRViI_H9gO6wAq-92gXlE7Xuc7Mh5Kjeo1xUxmaAP1KtPsU02t80De85YrqwZHgOYaq3IXLqWx617hrxIOs",
      VAPID_PRIVATE: "Xq0n2v2k0pR3vSx7bE1mYw4c5d6e7f8g9h0i1j2k3lM", FARO_SAL: "sal",
      fetcher: async (u, o) => { salen.push({ u, t: Date.now() }); return { status: entorno.estado || 201 }; }
    }
  };
}
// Una clave privada VAPID válida para firmar en la prueba.
import crypto from "node:crypto";
const ec = crypto.createECDH("prime256v1"); ec.generateKeys();
const b64u = b => Buffer.from(b).toString("base64url");
const VP = b64u(ec.getPublicKey()), VK = b64u(ec.getPrivateKey());
const ua = crypto.createECDH("prime256v1"); ua.generateKeys();
const sub = { endpoint: "https://web.push.apple.com/x", keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(crypto.randomBytes(16)) } };
const yo = { id: "celu-de-prueba-1", secreto: "un-secreto-largo-de-prueba" };
const post = (env, ruta, cuerpo, t) => pedido(new Request("https://faro.x" + ruta, { method: "POST", body: JSON.stringify(cuerpo) }), env, t);

const { env, kv, salen } = entorno(); env.VAPID_PUBLIC = VP; env.VAPID_PRIVATE = VK;
const tz = "America/Argentina/Cordoba";
// Martes 22/12/2026, 15:00 en Córdoba (18:00 UTC).
const base = Date.UTC(2026, 11, 22, 18, 0);

let r = await post(env, "/registrar", { ...yo, sub, tz, cfg: { avMin: 1, avMax: 3 } }, base);
ok(r.status === 200 && JSON.parse(kv.get("ids")).includes(yo.id), "el celular se anota");
r = await post(env, "/registrar", { ...yo, secreto: "otro-secreto-distinto-xx", sub, tz }, base);
ok(r.status === 403, "otro no puede pisar su anotación");
r = await post(env, "/seguir", { id: yo.id, secreto: "mal-secreto-de-prueba-x", modo: "elegido" }, base);
ok(r.status === 403, "sin el secreto no se puede pedir repregunta");
r = await pedido(new Request("https://faro.x/registrar", { method: "OPTIONS" }), env);
ok(r.status === 204 && r.headers.get("Access-Control-Allow-Origin") === "https://beanfrancisco-git.github.io", "CORS solo para Faro");

// Rangos: se achican con la racha.
const anchos = RANGOS.map(([a, b]) => b - a);
ok(RANGOS[0][0] === 10 && RANGOS[0][1] === 30 && anchos.every((w, i) => i === 0 || w <= anchos[i - 1]), "rangos 10–30 y cada vez más cortos");
const muestras = n => Array.from({ length: 300 }, () => espera("elegido", n) / MIN);
ok(muestras(1).every(m => m >= 10 && m <= 30), "primera repregunta entre 10 y 30 min");
ok(muestras(5).every(m => m >= 7 && m <= 13), "con racha larga, entre 7 y 13 min");
ok(Array.from({ length: 200 }, () => espera("peli", 0) / MIN).every(m => m >= 100 && m <= 130), "con una peli, entre 100 y 130 min");

// Simulación de una noche: digo «lo elegí», respondo cada repregunta, y veo cuándo llegan.
async function noche(modo, respuestas, inicio) {
  const tiempos = []; let t = inicio;
  salen.length = 0;
  let j = await (await post(env, "/seguir", { ...yo, modo }, t)).json();
  for (let min = 0; min < 300 && tiempos.length < respuestas.length + 1; min++) {
    t += MIN; const antes = salen.length;
    await cadaMinuto(env, t);
    if (salen.length > antes) {
      tiempos.push(Math.round((t - inicio) / MIN));
      const sig = respuestas[tiempos.length - 1];
      if (!sig) break;
      t += 2 * MIN; await post(env, "/seguir", { ...yo, modo: sig }, t);
    }
  }
  return tiempos;
}
const ini = Date.UTC(2026, 11, 22, 23, 0); // 20:00 en Córdoba
let ts = await noche("elegido", ["elegido", "elegido", "elegido"], ini);
const gaps = ts.map((x, i) => x - (i ? ts[i - 1] + 2 : 0));
console.log("     repreguntas a los minutos:", ts.join(", "), "· esperas:", gaps.join(", "));
ok(ts.length === 4 && gaps[0] >= 10 && gaps[0] <= 31 && gaps[3] <= 21, "la cadena sigue mientras respondés «lo elegí»");
const s = JSON.parse(kv.get("s:" + yo.id));
ok(s.racha === 4 && s.enviado, "la racha va subiendo");
await post(env, "/seguir", { ...yo, modo: "corte" }, ini + 200 * MIN);
ok(!kv.has("s:" + yo.id), "«piloto automático» corta la cadena");

ts = await noche("peli", [], Date.UTC(2026, 11, 23, 0, 0));
ok(ts.length === 1 && ts[0] >= 100 && ts[0] <= 131, "con una peli, la pregunta llega después de " + ts[0] + " min");

// Sin respuesta: no insiste. (Sin avisos al azar ese día, para contar solo la repregunta.)
await post(env, "/registrar", { ...yo, sub, tz, cfg: { avMin: 0, avMax: 0 } }, base);
salen.length = 0; kv.delete("s:" + yo.id);
await post(env, "/seguir", { ...yo, modo: "elegido" }, Date.UTC(2026, 11, 24, 23, 0));
for (let m = 1; m <= 200; m++) await cadaMinuto(env, Date.UTC(2026, 11, 24, 23, 0) + m * MIN);
ok(salen.length === 1 && !kv.has("s:" + yo.id), "si no respondés, pregunta una sola vez y se corta");

await post(env, "/registrar", { ...yo, sub, tz, cfg: { avMin: 1, avMax: 3 } }, base);
// Avisos al azar de un día: salen todos, a horario, y nunca dos veces.
kv.delete("s:" + yo.id); salen.length = 0;
const d0 = Date.UTC(2026, 11, 28, 3, 0); // lunes 28, 00:00 en Córdoba
const esperado = plan(enZona(new Date(d0 + 20 * 60 * MIN), tz), { trabDesde: 10, trabHasta: 18, avDesde: 18, avHasta: 24, avMin: 1, avMax: 3 }, yo.id, "sal");
const horas = [];
for (let m = 0; m < 1440; m++) { const a = salen.length; await cadaMinuto(env, d0 + m * MIN); if (salen.length > a) horas.push(m); }
console.log("     plan:", esperado.join(", "), "· salieron:", horas.join(", "));
ok(horas.length === esperado.length && horas.every((h, i) => h === esperado[i]), "los avisos al azar salen justo a su hora");
ok(horas.every(h => h <= 22 * 60 + 40 && h >= 18 * 60), "lunes: entre las 18 y las 22:40");

// Mientras mirás algo que elegiste, no llegan avisos al azar.
salen.length = 0; kv.delete("s:" + yo.id);
const d1 = Date.UTC(2026, 11, 29, 3, 0);
const p1 = plan(enZona(new Date(d1 + 20 * 60 * MIN), tz), { trabDesde: 10, trabHasta: 18, avDesde: 18, avHasta: 24, avMin: 1, avMax: 3 }, yo.id, "sal");
await post(env, "/seguir", { ...yo, modo: "peli" }, d1 + (p1[0] - 5) * MIN);
for (let m = p1[0] - 4; m <= p1[0] + 25; m++) await cadaMinuto(env, d1 + m * MIN);
ok(salen.length === 0, "durante la peli no llega el aviso al azar de las " + Math.floor(p1[0] / 60) + ":" + String(p1[0] % 60).padStart(2, "0"));

// Suscripción vencida: se borra.
entorno.estado = 410; await post(env, "/seguir", { ...yo, modo: "elegido" }, d1 + 300 * MIN);
for (let m = 301; m <= 340; m++) await cadaMinuto(env, d1 + m * MIN);
ok(!kv.has("d:" + yo.id) && JSON.parse(kv.get("ids")).length === 0, "un celular que ya no existe se borra");
process.exit(fallas ? 1 : 0);

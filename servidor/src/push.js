// Envío de avisos Web Push con WebCrypto (funciona en Cloudflare Workers y en Node).
// RFC 8291 (cifrado aes128gcm) y RFC 8292 (VAPID).

const enc = new TextEncoder();

export function b64u(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function desdeB64u(s) {
  const p = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(p), c => c.charCodeAt(0));
}
const unir = (...partes) => {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};
async function hmac(clave, datos) {
  const k = await crypto.subtle.importKey("raw", clave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, datos));
}

// Cifra el contenido para una suscripción ({ p256dh, auth } en base64url).
export async function cifrar(texto, p256dh, auth, { sal, claves } = {}) {
  const uaPublica = desdeB64u(p256dh), secreto = desdeB64u(auth);
  claves = claves || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublica = new Uint8Array(await crypto.subtle.exportKey("raw", claves.publicKey));
  const uaClave = await crypto.subtle.importKey("raw", uaPublica, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaClave }, claves.privateKey, 256));

  const prkClave = await hmac(secreto, compartido);
  const ikm = await hmac(prkClave, unir(enc.encode("WebPush: info\0"), uaPublica, asPublica, new Uint8Array([1])));
  sal = sal || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(sal, ikm);
  const cek = (await hmac(prk, unir(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, unir(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);

  const clave = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plano = unir(enc.encode(texto), new Uint8Array([2])); // 2 = último registro
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, clave, plano));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return unir(sal, rs, new Uint8Array([asPublica.length]), asPublica, cifrado);
}

// Firma VAPID (JWT ES256) para el servicio de avisos del endpoint.
export async function vapid(endpoint, publica, privada, contacto) {
  const pub = desdeB64u(publica);
  const jwk = { kty: "EC", crv: "P-256", d: privada, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true };
  const clave = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const cab = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contacto })));
  const firma = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, clave, enc.encode(cab + "." + cuerpo));
  return `vapid t=${cab}.${cuerpo}.${b64u(firma)}, k=${publica}`;
}

// Manda un aviso. Devuelve el código HTTP (201 = ok; 404/410 = suscripción vencida).
export async function mandar(sub, datos, { publica, privada, contacto, ttl = 1800, fetcher = fetch }) {
  const cuerpo = await cifrar(JSON.stringify(datos), sub.keys.p256dh, sub.keys.auth);
  const r = await fetcher(sub.endpoint, {
    method: "POST",
    headers: {
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(ttl),
      Urgency: "normal",
      Authorization: await vapid(sub.endpoint, publica, privada, contacto)
    },
    body: cuerpo
  });
  return r.status;
}

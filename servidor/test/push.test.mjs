// Prueba del cifrado y la firma: descifra con http_ece (la librería que usa web-push) y verifica la firma con Node.
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { cifrar, vapid, mandar, b64u, desdeB64u } from "../src/push.js";
const require = createRequire(new URL("../../avisos/package.json", import.meta.url));
const ece = require("http_ece"), webpush = require("web-push");
let fallas = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fallas++; };

// Un «celular» de prueba.
const ua = crypto.createECDH("prime256v1"); ua.generateKeys();
const auth = crypto.randomBytes(16);
const sub = { endpoint: "https://web.push.apple.com/abc123", keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(auth) } };
const texto = JSON.stringify({ title: "Faro", body: "¿Lo seguís eligiendo? Ñandú ☀", url: "./?m=x#seguir" });

const cuerpo = await cifrar(texto, sub.keys.p256dh, sub.keys.auth);
const plano = ece.decrypt(Buffer.from(cuerpo), { version: "aes128gcm", privateKey: ua, authSecret: b64u(auth) });
ok(plano.toString("utf8") === texto, "el celular descifra el aviso (http_ece)");
ok(cuerpo.length < 4096, "entra en un solo registro");

const v = webpush.generateVAPIDKeys();
const a = await vapid(sub.endpoint, v.publicKey, v.privateKey, "https://github.com/beanfrancisco-git/faro");
const [, jwt, k] = a.match(/^vapid t=([^,]+), k=(.+)$/);
const [h, p, f] = jwt.split(".");
const carga = JSON.parse(Buffer.from(desdeB64u(p)).toString());
ok(k === v.publicKey, "la clave pública va en el encabezado");
ok(carga.aud === "https://web.push.apple.com" && carga.exp > Date.now() / 1000 && carga.sub.startsWith("https://"), "JWT con aud, exp y sub");
const pubKey = crypto.createPublicKey({ key: { kty: "EC", crv: "P-256", x: b64u(desdeB64u(v.publicKey).slice(1, 33)), y: b64u(desdeB64u(v.publicKey).slice(33)) }, format: "jwk" });
ok(crypto.verify("sha256", Buffer.from(h + "." + p), { key: pubKey, dsaEncoding: "ieee-p1363" }, Buffer.from(desdeB64u(f))), "la firma VAPID es válida");

// mandar(): encabezados correctos, con un fetch simulado.
let pedido;
const estado = await mandar(sub, { body: "hola" }, { publica: v.publicKey, privada: v.privateKey, contacto: "https://x", fetcher: async (u, o) => { pedido = { u, o }; return { status: 201 }; } });
ok(estado === 201 && pedido.u === sub.endpoint && pedido.o.headers["Content-Encoding"] === "aes128gcm" && pedido.o.headers.TTL === "1800", "mandar arma bien el pedido");
const p2 = ece.decrypt(Buffer.from(pedido.o.body), { version: "aes128gcm", privateKey: ua, authSecret: b64u(auth) });
ok(JSON.parse(p2).body === "hola", "y el cuerpo se descifra");
process.exit(fallas ? 1 : 0);

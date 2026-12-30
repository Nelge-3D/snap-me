import test from "node:test";
import assert from "node:assert/strict";
import { Limiteur, adresseClient, reponseRefus } from "./limite.ts";
import { creerJeton, jetonValide, lireJson, photoValide } from "./validation.ts";

const T0 = Date.UTC(2026, 11, 31, 12, 0, 0);
const REGLES = { parMinute: 2, parJour: 3, totalParMinute: 3 };

test("bloque une adresse après sa limite par minute, puis la libère", () => {
  const l = new Limiteur(REGLES);
  assert.equal(l.demander("a", T0).ok, true);
  assert.equal(l.demander("a", T0).ok, true);
  assert.deepEqual(l.demander("a", T0 + 15_000), { ok: false, raison: "adresse", attendreSecondes: 45 });
  assert.equal(l.demander("b", T0).ok, true);
  assert.equal(l.demander("a", T0 + 60_000).ok, true);
});

test("bloque une adresse pour la journée, jusqu'au lendemain", () => {
  const l = new Limiteur(REGLES);
  for (let i = 0; i < 3; i++) assert.equal(l.demander("a", T0 + i * 60_000).ok, true);
  const refus = l.demander("a", T0 + 3 * 60_000);
  assert.equal(refus.ok, false);
  assert.ok(refus.attendreSecondes > 3600);
  assert.equal(l.demander("a", T0 + 86_400_000).ok, true);
});

test("limite l'ensemble des visiteurs, même avec des adresses différentes", () => {
  const l = new Limiteur(REGLES);
  for (const ip of ["a", "b", "c"]) assert.equal(l.demander(ip, T0).ok, true);
  assert.equal(l.demander("d", T0).raison, "total");
});

test("une demande refusée n'est pas comptée", () => {
  const l = new Limiteur(REGLES);
  l.demander("a", T0);
  l.demander("a", T0);
  for (let i = 0; i < 20; i++) l.demander("a", T0);
  assert.equal(l.demander("b", T0).ok, true);
  assert.equal(l.demander("a", T0 + 60_000).ok, true);
});

test("la réponse de refus dit quand réessayer", async () => {
  const r = reponseRefus({ ok: false, raison: "adresse", attendreSecondes: 45 });
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("retry-after"), "45");
  assert.match((await r.json()).error, /minute/);
});

test("lit l'adresse du visiteur", () => {
  assert.equal(adresseClient(new Headers({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" })), "1.1.1.1");
  assert.equal(adresseClient(new Headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })), "2.2.2.2");
  assert.equal(adresseClient(new Headers()), "inconnue");
});

test("refuse les photos invalides ou trop lourdes", () => {
  assert.equal(photoValide("AAAA", "image/jpeg"), true);
  assert.equal(photoValide("AAAA", "application/pdf"), false);
  assert.equal(photoValide("pas du base64 !", "image/jpeg"), false);
  assert.equal(photoValide("", "image/jpeg"), false);
  assert.equal(photoValide({}, "image/jpeg"), false);
  assert.equal(photoValide("A".repeat(700_004), "image/jpeg"), false);
});

const requete = (body, headers) => new Request("http://x", { method: "POST", body, headers });

test("lit un JSON, refuse ce qui est trop gros ou illisible", async () => {
  assert.deepEqual(await lireJson(requete('{"a":"é"}'), 50), { a: "é" });
  assert.equal(await lireJson(requete('{"a":"' + "x".repeat(100) + '"}'), 50), null);
  assert.equal(await lireJson(requete("pas du json"), 50), null);
  assert.equal(await lireJson(requete("[1]"), 50), null);
});

test("le jeton n'ouvre que le mot identifié, pendant une heure", () => {
  const jeton = creerJeton("cup", "tasse", "secret", T0);
  assert.equal(jetonValide(jeton, "cup", "tasse", "secret", T0 + 1000), true);
  assert.equal(jetonValide(jeton, "write me an essay", "tasse", "secret", T0), false);
  assert.equal(jetonValide(jeton, "cup", "tasse", "autre", T0), false);
  assert.equal(jetonValide(jeton, "cup", "tasse", "secret", T0 + 3_600_001), false);
  const [, signature] = jeton.split(".");
  assert.equal(jetonValide(`${T0 + 9e9}.${signature}`, "cup", "tasse", "secret", T0), false);
  for (const faux of [undefined, "", "abc", "1.2.3"]) assert.equal(jetonValide(faux, "cup", "tasse", "secret", T0), false);
});

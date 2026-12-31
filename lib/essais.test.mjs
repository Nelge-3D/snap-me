import test from "node:test";
import assert from "node:assert/strict";
import { avecSecours, vautUnAutreEssai } from "./essais.ts";

const erreur = (status) => Object.assign(new Error("x"), { status });
const ETAPES = [
  { modele: "gemma", pauseAvantMs: 0 },
  { modele: "secours", pauseAvantMs: 0 },
  { modele: "gemma", pauseAvantMs: 1000 },
];

/** Échoue avec les erreurs données, dans l'ordre, puis réussit. */
function scenario(erreurs) {
  const appels = [];
  const pauses = [];
  const promesse = avecSecours(
    ETAPES,
    async (modele) => {
      const e = erreurs[appels.length];
      appels.push(modele);
      if (e) throw e;
      return "ok";
    },
    async (ms) => void pauses.push(ms)
  );
  return { promesse, appels, pauses };
}

test("Gemma répond : le secours n'est pas appelé", async () => {
  const s = scenario([]);
  assert.deepEqual(await s.promesse, { resultat: "ok", modele: "gemma" });
  assert.deepEqual(s.appels, ["gemma"]);
});

test("Gemma en panne ou sans quota : le secours prend le relais sans attendre", async () => {
  for (const code of [503, 429]) {
    const s = scenario([erreur(code)]);
    assert.equal((await s.promesse).modele, "secours");
    assert.deepEqual(s.pauses, []);
  }
});

test("les deux échouent : un dernier essai avec Gemma, après une pause", async () => {
  const s = scenario([erreur(503), erreur(429)]);
  assert.equal((await s.promesse).modele, "gemma");
  assert.ok(s.pauses.length === 1 && s.pauses[0] >= 1000 && s.pauses[0] <= 1300);
});

test("tout échoue : trois appels, pas un de plus", async () => {
  const s = scenario([erreur(503), erreur(503), erreur(503), null]);
  await assert.rejects(s.promesse, { status: 503 });
  assert.equal(s.appels.length, 3);
});

test("clé ou demande refusée : on n'insiste pas", async () => {
  for (const code of [400, 401, 403]) {
    const s = scenario([erreur(code)]);
    await assert.rejects(s.promesse, { status: code });
    assert.equal(s.appels.length, 1);
  }
});

test("reconnaît les erreurs qui valent un autre essai", () => {
  assert.equal(vautUnAutreEssai(new Error('{"error":{"code":503}}')), true);
  assert.equal(vautUnAutreEssai(new Error('{"error":{"code":403}}')), false);
  assert.equal(vautUnAutreEssai(new DOMException("t", "TimeoutError")), true);
  assert.equal(vautUnAutreEssai(new SyntaxError("JSON")), true);
});

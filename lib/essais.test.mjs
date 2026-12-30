import test from "node:test";
import assert from "node:assert/strict";
import { avecEssais, estPassagere } from "./essais.ts";

const erreur = (status) => Object.assign(new Error("x"), { status });

/** Échoue avec les erreurs données, puis réussit. */
function scenario(erreurs) {
  const pauses = [];
  let appels = 0;
  const promesse = avecEssais(
    async () => {
      const e = erreurs[appels++];
      if (e) throw e;
      return "ok";
    },
    [1000, 3000],
    async (ms) => void pauses.push(ms)
  );
  return { promesse, pauses, appels: () => appels };
}

test("réessaie après une surcharge, avec des pauses qui s'allongent", async () => {
  const s = scenario([erreur(503), erreur(503)]);
  assert.equal(await s.promesse, "ok");
  assert.equal(s.appels(), 3);
  assert.ok(s.pauses[0] >= 1000 && s.pauses[0] <= 1300);
  assert.ok(s.pauses[1] >= 3000 && s.pauses[1] <= 3900);
});

test("abandonne après trois essais", async () => {
  const s = scenario([erreur(503), erreur(503), erreur(503), null]);
  await assert.rejects(s.promesse, { status: 503 });
  assert.equal(s.appels(), 3);
});

test("n'insiste pas si le quota est épuisé ou la demande invalide", async () => {
  for (const code of [429, 400, 403]) {
    const s = scenario([erreur(code)]);
    await assert.rejects(s.promesse, { status: code });
    assert.equal(s.appels(), 1);
  }
});

test("reconnaît les erreurs passagères", () => {
  assert.equal(estPassagere(new Error('{"error":{"code":503}}')), true);
  assert.equal(estPassagere(new Error('{"error":{"code":429}}')), false);
  assert.equal(estPassagere(new DOMException("t", "TimeoutError")), true);
  assert.equal(estPassagere(new TypeError("fetch failed")), true);
});

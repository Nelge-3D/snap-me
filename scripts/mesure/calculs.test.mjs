import test from "node:test";
import assert from "node:assert/strict";
import { estCorrect, intervalle95, lireAcceptes, lireCsv, mediane, normaliser, resumer } from "./calculs.mjs";
import { parseDetails, parseIdentify } from "../../lib/gemma.ts";

test("normalise casse, accents, tirets et article", () => {
  assert.equal(normaliser(" A Water-Bottle! "), "water bottle");
  assert.equal(normaliser("Café"), "cafe");
  assert.equal(normaliser(undefined), "");
});

test("accepte le mot attendu et ses synonymes, rien d'autre", () => {
  assert.equal(estCorrect("Mug", "cup", ["mug"]), true);
  assert.equal(estCorrect("card", "car"), false);
  assert.equal(estCorrect("unknown", "cup", ["mug"]), false);
  assert.equal(estCorrect("", "cup"), false);
});

test("médiane et pire cas", () => {
  assert.equal(mediane([9, 1, 5]), 5);
  assert.equal(mediane([4, 1, 3, 2]), 2.5);
  assert.deepEqual(resumer([3, 1, NaN, 2]), { n: 3, mediane: 2, min: 1, pire: 3 });
  assert.equal(resumer([]).mediane, null);
});

test("intervalle de Wilson, valeurs de référence pour 40 sur 50", () => {
  const [bas, haut] = intervalle95(40, 50);
  assert.ok(Math.abs(bas - 0.6696) < 0.001);
  assert.ok(Math.abs(haut - 0.8876) < 0.001);
  assert.equal(intervalle95(0, 0), null);
});

test("lit un CSV enregistré sous Windows", () => {
  assert.deepEqual(lireCsv("\uFEFFid;attendu;acceptes\r\npen;pen;ballpoint pen, biro\r\n"), [
    { id: "pen", attendu: "pen", acceptes: "ballpoint pen, biro" },
  ]);
  assert.deepEqual(lireAcceptes("ballpoint pen, biro"), ["ballpoint pen", "biro"]);
  assert.deepEqual(lireAcceptes(""), []);
});

test("réponse de Gemma : blocs de code et phonétique nettoyés", () => {
  assert.deepEqual(parseIdentify('```json\n{"objectEn":"cup","objectFr":"tasse","ipa":"[kʌp]"}\n```'), {
    objectEn: "cup",
    objectFr: "tasse",
    ipa: "/kʌp/",
  });
});

test("réponse de Gemma : sans JSON c'est une erreur, sans mot c'est « unknown »", () => {
  assert.throws(() => parseIdentify("I see a cup."));
  assert.equal(parseIdentify("{}").objectEn, "unknown");
});

test("réponse de Gemma : un exercice sans sa bonne réponse dans les choix est retiré", () => {
  const r = parseDetails(
    JSON.stringify({
      sentences: [{ en: "I have a cup.", fr: "J'ai une tasse." }, { fr: "vide" }],
      exercises: [
        { prompt: "I ____ tea.", answer: "drink", options: ["drink", "eat", "run"] },
        { prompt: "I ____ tea.", answer: "drink", options: ["eat", "run"] },
      ],
    })
  );
  assert.equal(r.sentences.length, 1);
  assert.equal(r.exercises.length, 1);
});

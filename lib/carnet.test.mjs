import test from "node:test";
import assert from "node:assert/strict";
import { chercher, tirerRevision } from "./carnet.ts";

const ex = (prompt) => ({ prompt, answer: "a", options: ["a", "b"] });
const snaps = [
  { objectEn: "chair", objectFr: "chaise", favori: true, exercises: [ex("1"), ex("2")] },
  { objectEn: "television", objectFr: "télévision", exercises: [ex("2"), ex("3")] },
];

test("cherche en anglais et en français, sans accents", () => {
  assert.equal(chercher(snaps, "").length, 2);
  assert.equal(chercher(snaps, "CHAISE")[0].objectEn, "chair");
  assert.equal(chercher(snaps, "télé")[0].objectEn, "television");
  assert.equal(chercher(snaps, "tele").length, 1);
  assert.equal(chercher(snaps, "zzz").length, 0);
});

test("filtre les favoris", () => {
  assert.deepEqual(chercher(snaps, "", true).map((s) => s.objectEn), ["chair"]);
});

test("tire des exercices sans doublon, dans la limite demandée", () => {
  assert.deepEqual(tirerRevision(snaps, 10).map((r) => r.exercice.prompt).sort(), ["1", "2", "3"]);
  assert.equal(tirerRevision(snaps, 2).length, 2);
  assert.deepEqual(tirerRevision([], 5), []);
});

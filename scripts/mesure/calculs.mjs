// Calculs purs de l'outil de mesure (testés dans calculs.test.mjs).

/** "A Water-Bottle!" -> "water bottle" */
export function normaliser(mot) {
  return String(mot ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(a|an|the) /, "");
}

/** Comparaison exacte après nettoyage : « car » ne valide pas « card ». */
export function estCorrect(reponse, attendu, acceptes = []) {
  const r = normaliser(reponse);
  return r !== "" && [attendu, ...acceptes].some((m) => normaliser(m) === r);
}

export function mediane(valeurs) {
  if (valeurs.length === 0) return null;
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export function resumer(valeurs) {
  const v = valeurs.filter((x) => Number.isFinite(x));
  return { n: v.length, mediane: mediane(v), min: v.length ? Math.min(...v) : null, pire: v.length ? Math.max(...v) : null };
}

/** Intervalle de Wilson à 95 % : l'incertitude due au petit nombre de photos. */
export function intervalle95(reussites, total) {
  if (total === 0) return null;
  const z = 1.96;
  const p = reussites / total;
  const d = 1 + (z * z) / total;
  const centre = (p + (z * z) / (2 * total)) / d;
  const marge = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / d;
  return [Math.max(0, centre - marge), Math.min(1, centre + marge)];
}

/** CSV simple à points-virgules, avec une ligne d'en-têtes. */
export function lireCsv(texte) {
  const [entete, ...lignes] = texte
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  const cles = entete.split(";").map((c) => c.trim());
  return lignes.map((l) => {
    const cases = l.split(";");
    return Object.fromEntries(cles.map((c, i) => [c, (cases[i] ?? "").trim()]));
  });
}

export function lireAcceptes(texte) {
  return (texte ?? "").split(",").map((m) => m.trim()).filter(Boolean);
}

const test = require('node:test');
const assert = require('node:assert');
const { normalize, similarity, fingerprint } = require('../src/utils/similarity');
const { buildFilter, buildSort, buildPagination } = require('../src/utils/query');

test('normalize retire accents et ponctuation', () => {
  assert.strictEqual(normalize('  Développeur  Web !! '), 'developpeur web');
});

test('offres identiques => score 1', () => {
  const a = { titre: 'Stage Développeur Node.js', description: 'API REST avec Express et MongoDB' };
  assert.strictEqual(similarity(a, { ...a }), 1);
});

test('offres différentes => score faible', () => {
  const a = { titre: 'Stage Développeur Node.js', description: 'API REST avec Express et MongoDB' };
  const b = { titre: 'Stage Marketing digital', description: 'Gérer les réseaux sociaux et le SEO' };
  assert.ok(similarity(a, b) < 0.3);
});

test('quasi-doublon (casse / accents) dépasse le seuil 0.8', () => {
  const a = { titre: 'Stage Développeur Node.js', description: 'API REST avec Express et MongoDB pour la plateforme' };
  const b = { titre: 'STAGE developpeur node.js', description: 'API REST avec Express et MongoDB pour la plateforme.' };
  assert.ok(similarity(a, b) >= 0.8);
});

test('fingerprint stable et insensible à la casse', () => {
  const x = fingerprint({ titre: 'Stage Web', ville: 'Tunis', entrepriseId: '1' });
  const y = fingerprint({ titre: 'STAGE  web', ville: 'tunis', entrepriseId: '1' });
  assert.strictEqual(x, y);
});

test('buildFilter : défaut ouverte + filtres', () => {
  const f = buildFilter({ ville: 'Tunis', dureeMin: '2', dureeMax: '6', typeStage: 'pfe,pfa', competences: 'Node,React' });
  assert.strictEqual(f.statut, 'ouverte');
  assert.deepStrictEqual(f.dureeMois, { $gte: 2, $lte: 6 });
  assert.deepStrictEqual(f.typeStage, { $in: ['PFE', 'PFA'] });
  assert.deepStrictEqual(f.competences, { $in: ['node', 'react'] });
  assert.ok(f.ville.test('tunis'));
});

test('buildSort : liste blanche et pagination bornée', () => {
  assert.deepStrictEqual(buildSort({ sort: '-dateLimite,password' }), { dateLimite: -1 });
  assert.deepStrictEqual(buildSort({}), { createdAt: -1 });
  assert.deepStrictEqual(buildPagination({ page: '3', limit: '999' }), { page: 3, limit: 50, skip: 100 });
});

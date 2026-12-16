const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const recipes = require('../backend/data');
const Recipe = require('../backend/models/Recipe');
assert.ok(recipes.length >= 10, 'Phase 2 requires at least ten recipe documents');
const images = new Set();
const names = new Set();
for (const item of recipes) {
  const error = new Recipe(item).validateSync();
  if (error) throw error;
  assert.ok(!names.has(item.name), 'Duplicate recipe: ' + item.name);
  assert.ok(!images.has(item.image), 'Repeated photo: ' + item.image);
  const file = path.join(__dirname, '../frontend', item.image);
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.toString('ascii',8,12), 'WEBP', file);
  names.add(item.name);
  images.add(item.image);
}
for (const page of ['index','recipes','details','manage','planner','community','discover']) {
  for (const theme of ['light','dark']) {
    const file = path.join(__dirname, '../screenshots', page + '-' + theme + '.jpg');
    assert.ok(fs.statSync(file).size > 0, file);
  }
}
console.log(names.size + ' valid recipes, ' + images.size + ' distinct photos and 14 screenshots.');

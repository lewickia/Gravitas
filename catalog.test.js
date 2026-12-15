const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {scoreGuess} = require('./scoring');

const scripts = ['catalog','gear','decor','devices','whole-foods','common-animals','questions',
  'illustrations','pictures','item-art'].map(file => readFileSync(join(__dirname,file+'.js'),'utf8'));
const {questions,pictureFor,itemDrawing} = runInNewContext([...scripts,
  ';({questions,pictureFor,itemDrawing})'].join('\n'));

test('every item has a local picture or an illustration', () => {
  for (const q of questions) {
    const photo = pictureFor(q);
    if (!photo) {
      assert.match(itemDrawing(q), /<svg/, q.name);
      continue;
    }
    const [file,url,credit] = photo;
    assert.ok(credit && url.startsWith('https://'), q.name);
    const data = readFileSync(join(__dirname,file));
    assert.ok(data.length > 100 && (data[0] === 255 || data[0] === 137),file);
  }
});

test('all 1,000 questions have unique prompts and scoreable sourced weights', () => {
  assert.equal(questions.length,1000);
  assert.equal(questions.filter(q=>q.source==='AnAge').length,20);
  assert.equal(questions.find(q=>q.name==='one medium strawberry').kg,.012);
  assert.equal(new Set(questions.map(q=>q.name.toLowerCase())).size,1000);
  for (const q of questions) {
    assert.doesNotMatch(q.name,/\b(car|truck|vehicle|Tesla|motorcycle|bicycle|SUV)\b/i);
    if(q.source==='USDA SR28') assert.match(q.name,/^one /);
    if(q.source==='AnAge') assert.match(q.name,/^an adult /);
    assert.ok(q.name && q.icon && q.source && q.note);
    assert.equal(new URL(q.url).protocol,'https:');
    assert.equal(scoreGuess(q.kg,q.kg).score,100);
  }
});

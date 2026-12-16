// Run only against a running development database: node scripts/smoke-test.js
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://localhost:5000';
async function request(path, method='GET', body, status=200) {
  const res = await fetch(base + '/api' + path, {method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  assert.equal(res.status,status,`${method} ${path}`); return res.json();
}
(async()=>{
  const recipes=await request('/recipes'); assert.ok(recipes.length>=10);
  const filtered=await request('/recipes?category='+encodeURIComponent(recipes[0].category)); assert.ok(filtered.every(r=>r.category.toLowerCase()===recipes[0].category.toLowerCase()));
  await request('/recipes/bad','GET',undefined,400);
  await request('/recipes/000000000000000000000000','GET',undefined,404);
  await request('/recipes','POST',{},400);
  const {name,category,area,ingredients,instructions,image,cookingTime}=recipes[0];
  const item=await request('/recipes','POST',{name:name+' smoke '+Date.now(),category,area,ingredients,instructions,image,cookingTime},201);
  try {await request('/recipes/'+item._id); const edited=await request('/recipes/'+item._id,'PUT',{cookingTime:42});assert.equal(edited.cookingTime,42);await request('/mealplans');await request('/mealplans','POST',{},400);}
  finally {await request('/recipes/'+item._id,'DELETE');}
  await request('/recipes/'+item._id,'GET',undefined,404);console.log('Smoke checks passed. Test recipe removed.');
})().catch(e=>{console.error(e);process.exitCode=1});

const fs = require("fs"),
  assert = require("assert/strict");
eval(
  fs.readFileSync("dist/engine.js", "utf8") +
    `
const check=(x,y)=>assert.ok(Math.abs(x-y)<1e-9)
let rows=[1,2,3,4,11].map((y,x)=>({x,y}))
let a=analyze(rows,3,1,4,4)
assert.equal(a.oot,1);assert.equal(a.oos,1);check(a.mu,2.5)
check(analyze(rows.slice(0,4),1,null,null,4).slope,1)
a=analyze(rows,2,null,null,4)
check(a.upper,2.5+3/1.128);assert.ok(a.results[4].move&&a.results[4].spc)
check(analyze([{a:100,b:90,y:90,x:1},{a:200,b:180,y:90,x:2}],4,null,null,2).overall,90)
demoY.forEach((d,i)=>{let a=analyze(demo(i),i,...limits[i],Math.min(d.length,20));console.log(keys[i],a.count,a.oot,a.oos,a.mean)})
`,
);
const jStat = require("./dist/jstat.min.js"),
  t = (en, vi) => en;
const source = (f) => fs.readFileSync("dist/" + f + ".js", "utf8");
eval(
  [
    source("engine"),
    source("stats"),
    source("import").split("function demos(")[0],
  ].join("\n") +
    `
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y)
let desc=describe([1,2,3,4,5]);near(desc.sd,Math.sqrt(2.5));near(desc.margin,1.96324316)
assert.deepEqual(desc.box,[1,2,3,4,5]);near(capability(10,1,7,13)[1],1)
near(compareGroups([{v:[1,2,3]},{v:[4,5,6]}]).p,.02131164)
near(compareGroups([{v:[1,2,3]},{v:[4,5,6]},{v:[7,8,9]}]).score,27)
near(attributes([1,3,2],'p',100).center,.02)
near(subgroup([1,2,3,4],2,'xr').high,3.267)
near(subgroup([1,2,3,4],2,'xs').s,Math.SQRT1_2)
const reg=twoFactors([1,2,3,4,5].map(x=>({x,z:x*x,y:2+3*x+5*x*x})))
near(reg.b0,2);near(reg.b1,3);near(reg.b2,5);near(reg.r2,1)
let balanced=[1,2,3,4,5,6,7,8].map((y,i)=>({y,label:Math.floor(i/4),group:Math.floor(i/2)%2}))
near(crossed(balanced).repeat,Math.SQRT1_2);assert.equal(crossed(balanced.slice(1)),null)
for(let i=0;i<cases.length;i++){
let s=sample(i),a=investigate(s);assert.equal(a.d.n,s.rows.length);assert.ok(Number.isFinite(a.d.sd));if(i===5){assert.equal(a.totals.oos,0);assert.ok(a.test.p<1e-6)}
if(i===22)assert.ok(crossed(s.rows).pct>0);if(i===23)assert.ok(twoFactors(s.rows).r2>.9)
}
console.log(cases.length+' synthetic studies and reference checks passed.')
`,
);

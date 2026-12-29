// Only run against a disposable local database. Creates two test stores.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
if (process.env.LOCALSHOP_TEST_DB !== "disposable") throw Error("Set LOCALSHOP_TEST_DB=disposable for a local test instance");
const base = "http://127.0.0.1:3287/api/";
async function post(path, body, cookie="") {
  const res=await fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json","X-Pilot":"1",cookie},body:JSON.stringify(body)});
  const data=await res.json();
  return {status:res.status,data,cookie:res.headers.get("set-cookie")?.split(";")[0]};
}
async function store() {
  const slug="test-"+randomUUID();
  const result=await post("auth/signup",{slug,storeName:slug,ownerName:"Retail Test",email:slug+"@example.org",password:randomUUID()});
  assert.equal(result.status,200);
  assert.ok(result.cookie);
  const product=await post("catalog",{name:"Curtain",category:"linen",description:"Blue",price:50,inventory:4},result.cookie);
  assert.equal(product.status,201);
  return {cookie:result.cookie,id:product.data.product.id};
}
assert.equal((await fetch(base+"health")).status,200);
const a=await store(), b=await store();
const line={id:a.id,units:3,cost:1000};
const bill={op:"save",kind:"invoice",party:"Mill",number:"ref-01",total:3000,lines:[line]};
const duplicate=await Promise.all(Array.from({length:8},()=>post("pilot",bill,a.cookie)));
assert.equal(duplicate.filter(r=>r.status===200).length,1);
assert.equal(duplicate.filter(r=>r.status===409).length,7);
const invalid={...bill,number:"ref-02",total:6000,lines:[line,{...line,id:b.id}]};
assert.equal((await post("pilot",invalid,a.cookie)).status,400);
for (const [actor,expected] of [[a,7],[b,4]]) {
  const {data}=await post("pilot",{op:"view"},actor.cookie);
  assert.equal(data.stock.find(p=>p.id===actor.id).inventory,expected);
  assert.equal(data.documents.length,actor===a?1:0);
}
assert.equal((await post("pilot",{op:"view"})).status,403);
console.log("PASS: readiness, two owners, product creation, eight concurrent retries, cross-store rollback, ledger isolation and anonymous denial.");

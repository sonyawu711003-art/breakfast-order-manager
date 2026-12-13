const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const capture=read('cloud-capture.html').split('<script>\nlet api=')[1].split('</script>')[0];
function setup(){
 const nodes={};let focus;
 const get=id=>nodes[id]??={value:'',classList:{add(){}},querySelector:()=>null,querySelectorAll:()=>[],
  removeAttribute(){},setAttribute(){},before(){},focus(){},scrollIntoView(){focus=id},replaceChildren(){}};
 const ctx={document:{getElementById:get,querySelectorAll:()=>[],createElement:()=>({})},URL,console,atob};
 ctx.window=ctx;
 const run=code=>vm.runInContext(code,ctx);
 vm.createContext(ctx);
 run('let api='+capture.replace('init();',''));
 run(read('order-grid.js'));
 const a=get('date'),b=get('second'),item=get('item'),note=get('note'),q=get('qty'),q2=get('qty2');
 a.value='2026-12-15';b.value='2026-12-16';q.value='2';item.value='吐司';
 get('gridCells').querySelectorAll=sel=>sel==='th input'?[a,b]:[{querySelectorAll:()=>[item,note,q,q2]}];
 get('gridCustomer').value='甲';
 run("gridFile={arrayBuffer(){throw Error('unavailable')}}");
 return {run,get,focus:()=>focus,build:()=>ctx.createGridCandidates(),ctx};
}
test('repeat generation replaces draft, shows results, needs no file read and never submits',()=>{
 const {run,get,focus,build}=setup();
 build();assert.equal(focus(),'gridSummary');
 assert.equal(run('proposals.length'),1);
 get('gridCustomer').value='乙';get('qty').value='5';get('note').value='不烤';
 build();build();
 assert.equal(run('proposals.length'),1);
 assert.equal(run('proposals[0].customer'),'乙');
 assert.equal(run('proposals[0].notes'),'不烤');
 assert.equal(run('proposals[0].qty'),5);
 assert.equal(run('proposals[0].check'),false);
 assert.match(get('gridSummary').textContent,/乙.*共 5 件/);
 assert.match(get('candidates').innerHTML,/乙/);
});
test('invalid second attempt points to field, blocks stale submission, allows retry',async()=>{
 const {run,get,focus,build,ctx}=setup();build();
 for(const [id,bad,good] of [['second','2026-12-15','2026-12-16'],['gridCustomer','','甲'],['qty','?','3'],['note','?','不烤'],['item','?','吐司']]){
  get(id).value=bad;build();assert.equal(focus(),id);assert.equal(run('gridDirty'),true);
  await ctx.sendToCloud();assert.equal(focus(),'gridResult');
  get(id).value=good;build();assert.equal(focus(),'gridSummary');assert.equal(run('gridDirty'),false);
 }
 get('qty').value='';build();assert.match(get('gridResult').textContent,/數量/);
 get('qty2').value='1';build();assert.equal(run('proposals[0].date'),'2026-12-16');
});
module.exports={setup};
test('submission hashes the photo once, then a fresh draft can be generated',async()=>{
 const {run,get,build,ctx}=setup();
 ctx.crypto=require('node:crypto').webcrypto;
 let uploaded=0;const records=[];
 ctx.mock={storage:{from:()=>({upload:async()=>{uploaded++;return {}}})},from:()=>({insert:async rec=>{records.push(rec);return {}}})};
 ctx.location={assign(){}};
 run("api=mock;user={id:'test'};let reads=0;gridFile={type:'image/jpeg',arrayBuffer(){reads++;return new Uint8Array([1,2,3]).buffer}}");
 build();run("proposals[0].check=true;proposals[0].catalogStatus='matched'");
 await ctx.sendToCloud();
 assert.equal(records.length,1);assert.match(records[0].source_hash,/^[a-f0-9]{64}:0$/);
 assert.equal(uploaded,1);assert.equal(run('reads'),1);
 get('qty').value='4';build();
 assert.equal(run('proposals[0].qty'),4);assert.equal(run('reads'),1);
 assert.equal(records.length,1);
});

const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const menu=[{name:'任一雞肉沙拉',price:'150.00'},{name:'沙拉',price:100},{name:'花草檸檬雞沙拉',price:130}];
const message='12/15~12/18 舒肥雞沙拉(不用沙拉醬)';
const days=[15,16,17,18].map(d=>'2026-12-'+d);
function setup(){
 const fields={};
 const get=id=>fields[id]??={value:'',querySelectorAll:()=>[]};
 const ctx={Date:class extends Date{constructor(...args){super(...(args.length?args:['2026-12-14T08:00:00Z']))}},document:{getElementById:get},console};
 ctx.window=ctx;
 vm.createContext(ctx);
 const run=code=>vm.runInContext(code,ctx);
 for(const file of ['line-parser-v2.js','line-txt-v3.js'])run(read(file));
 run('let api='+read('cloud-capture.html').split('<script>\nlet api=')[1].split('</script>')[0].replace('init();',''));
 run('menu='+JSON.stringify(menu));
 const review=read('cloud-extras.js');
 run('let menuRows=menu;'+review.slice(review.indexOf('function possibleMissingItems'),review.indexOf('function drawProposals')));
 return {get,ctx,run,parse:s=>ctx.BreakfastLineParser.parse('測試客人\n'+s,{year:2026,menu:menu.map(m=>m.name)})};
}
for(const source of ['txt','image'])test(source+' generates one chicken salad per day including both ends and passes review',()=>{
 const {get,ctx,run}=setup();
 get('txtFrom').value=get('txtTo').value='2026-12-14';
 get('rawText').value=source==='txt'?'一, 12/14/2026\n下午04:15\t測試客人\t'+message:'測試客人\n'+message;
 run('currentSource="'+source+'"');
 ctx.extractCandidates();
 const rows=JSON.parse(run('JSON.stringify(proposals)'));
 assert.deepEqual(rows.map(p=>p.date),days);
 assert.equal(new Set(rows.map(p=>p.line)).size,4);
 for(const p of rows){
  assert.equal(p.customer,'測試客人');assert.equal(p.qty,1);assert.equal(p.item,'任一雞肉沙拉');
  assert.equal(p.notes,message);assert.equal(p.mode,'add');assert.equal(p.check,false);
  assert.equal(Number(p.price),150);assert.equal(ctx.candidateIssues(p).length,0);
  assert.equal(ctx.possibleMissingItems([{...p,pickup_date:p.date}]),0);
 }
});
test('range variants, wrapped salad and dressing, explicit quantities and other menu items',()=>{
 const {parse}=setup();
 for(const s of ['12/15～12/18 舒肥雞沙拉（不要沙拉醬）','12/15到12/18都要訂舒肥雞沙拉，且他不要沙拉醬','12/15-18 舒肥雞沙拉','12/15至12/18\n舒肥雞沙拉\n不用沙拉醬','12/15~12/18 舒\n肥雞沙拉(不用沙拉醬)','12/15~12/18 舒肥雞沙拉各2份','12/15~12/18 每天兩份舒肥雞沙拉']){
  const rows=parse(s);
  assert.deepEqual(Array.from(rows,p=>p.date),days,s);
  assert.ok(rows.every(p=>p.item==='舒肥雞沙拉'&&p.qty===(/2份|兩份/.test(s)?2:1)),s);
  if(s.includes('醬'))assert.ok(rows.every(p=>p.notes.includes('沙拉醬')));
 }
 assert.equal(parse('12/15~12/18 任一雞肉沙拉×1').length,4);
 assert.equal(parse('12/15~12/18 紅茶').length,4);
 assert.equal(parse('12/15、12/18 舒肥雞沙拉不用沙拉醬').length,2);
});
test('choice of day, cancellation or combined total cannot create four new orders',()=>{
 const {parse}=setup();
 for(const s of ['12/15~12/18 其中一天舒肥雞沙拉','12/15到12/18 任一天舒肥雞沙拉','取消12/15~12/18 舒肥雞沙拉','12/15~12/18 舒肥雞沙拉總共2份']){
  assert.ok(parse(s).filter(p=>p.mode==='add').length<4,s);
 }
});
test('load an exported TXT through file input, preserve notes and show all days after each import',async()=>{
 const {get,ctx,run}=setup();
 get('txtFrom').value=get('txtTo').value='2026-12-14';
 for(const body of [message,message+'\u200b',message+'🙏',message.replace('舒肥','舒\n肥'),message.replace('醬)','醬\n)'),message.replace('~','∼'),message.replace('18','18\u200e'),message.replace('沙拉醬','沙\n拉醬')]){
  const raw='\uFEFF一, 12/14/2026\r\n下午04:15\t測試客人\t"'+body+'"\r\n下午04:16\tSonya\t收到，謝謝';
  get('chatTxt').files=[{name:'sample.txt',size:raw.length,text:async()=>raw}];
  await ctx.importChatTxt();ctx.extractCandidates();
  const rows=JSON.parse(run('JSON.stringify(proposals)'));
  assert.deepEqual(rows.map(p=>p.date),days,body);
  assert.ok(rows.every(p=>p.notes===body&&p.item==='任一雞肉沙拉'&&p.qty===1&&!p.check));
  assert.equal(rows.reduce((n,p)=>n+p.qty*p.price,0),600);
  assert.match(get('txtReport').textContent,/12\/15、12\/16、12\/17、12\/18/);
  assert.equal((get('candidates').innerHTML.match(/class="candidate order-group"/g)||[]).length,4);
 }
});
test('TXT attaches a nearby change conversation to the sender, without changing other orders',()=>{
 const {ctx,get,run}=setup();
 get('txtFrom').value=get('txtTo').value='2026-12-14';
 get('rawText').value=['一, 12/14/2026','下午02:10\t甲\t12/15～12/18 舒肥雞沙拉（不用沙拉醬）','下午02:10\t乙\t12/15-12/16 生菜沙拉各一','下午02:11\t老公\t舒肥雞還沒到貨，是否可改檸檬雞呢😅','下午02:12\t甲\t沒問題 沒問題~~~','下午03:37\t丙\t"12/17 南瓜1','12/18 藍莓1"'].join('\r\n');
 run("currentSource='txt';menu.push({name:'絲絨藍莓乳酪貝果'},{name:'巧克力藍莓乳酪貝果'})");
 const button={dataset:{menu:'花草檸檬雞沙拉'}};
 get('rangeControls').querySelectorAll=sel=>sel==='[data-range]'?[button]:[];
 ctx.extractCandidates();
 const ps=run('proposals');
 assert.equal(ps.length,8);
 assert.equal(ps.filter(p=>p.followUp).length,4);
 assert.equal(ps.filter(p=>p.item==='沙拉'&&p.customer==='乙').length,2);
 assert.equal(ps[7].item,'藍莓');assert.equal(ps[7].catalogStatus,'ambiguous');
 assert.match(get('txtReport').textContent,/沒問題/);
 button.dataset.range=ps[0].rangeKey;
 ctx.confirm=()=>true;button.onclick();
 assert.equal(ps.filter(p=>p.item==='花草檸檬雞沙拉'&&p.price===130&&p.notes.includes('不用沙拉醬')&&!p.check).length,4);
 assert.equal(ps[4].item,'沙拉');
 get('txtToTime').value='14:11';ctx.extractCandidates();
 assert.equal(run('proposals.some(p=>p.followUp)'),false);
});

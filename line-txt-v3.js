/* LINE exported TXT: preserve message author, sent date and multiline content. */
(function(){
'use strict';
const dateHeader=/^[一二三四五六日],\s*(\d{2})\/(\d{2})\/(\d{4})\s*$/;
const clock=/^(上午|下午)?\s*\d{1,2}:\d{2}$/;
const orderSignal=/預[訂定]|幫我留|請幫我|我要|想要|再加|追加|改成|改為|更改|修改|取消|不要了|\d{1,2}\s*[\/／]\s*\d{1,2}|×\s*\d|\+\s*\d/;
const changeSignal=/改|換|取消|退訂|不要了|共(?:計|總)|原訂|修正|不需要|不用了/;
const canon=s=>String(s||'').normalize('NFKC').replace(/[／]/g,'/').trim();
function iso(y,m,d){const v=new Date(y,m-1,d);return v.getFullYear()===y&&v.getMonth()===m-1&&v.getDate()===d?y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):''}
function plus(date,days){const d=new Date(date+'T12:00:00');if(Number.isNaN(d.getTime()))return '';d.setDate(d.getDate()+days);return iso(d.getFullYear(),d.getMonth()+1,d.getDate())}
function messageTime24(raw){
 const m=String(raw||'').trim().match(/^(上午|下午)?\s*(\d{1,2}):(\d{2})$/);
 if(!m)return null;
 let hour=Number(m[2]),minute=Number(m[3]);
 if(minute>59||hour>(m[1]?12:23)||hour<(m[1]?1:0))return null;
 if(m[1]==='上午')hour=hour%12;
 else if(m[1]==='下午')hour=hour%12+12;
 return String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
}
function parseMessages(text){
 let day='',current=null;const messages=[];
 function flush(){if(current){current.body=current.parts.join('\n').replace(/^"|"$/g,'').trim();delete current.parts;if(current.body)messages.push(current);current=null}}
 const lines=String(text).replace(/^\uFEFF/,'').split(/\r\n?|\n/);
 for(let i=0;i<lines.length;i++){
  const l=lines[i],match=canon(l).match(dateHeader);
  if(match){flush();day=iso(+match[3],+match[1],+match[2]);continue}
  const cells=l.split('\t');
  if(cells.length>=3&&clock.test(cells[0].trim())){
   flush();const sender=cells[1].trim();if(!sender)continue;
   current={sender,posted:day,time:cells[0].trim(),line:i+1,parts:[cells.slice(2).join('\t')]};continue
  }
  if(current&&l.trim())current.parts.push(l);
 }
 flush();return messages
}
function orderLines(lines,year){
 const result=[];
 const dateOnly=/^\d{1,2}[/.月]\d{1,2}(?:日)?\s*(?:\([一二三四五六日]\)|星期[一二三四五六日])?$/;
 for(let i=0;i<lines.length;i++){
  let end=i;
  while(end<lines.length&&dateOnly.test(lines[end]))end++;
  if(end>i+1&&/各\s*[一1]/.test(lines[end]||'')){
   for(let j=i;j<end;j++)result.push(lines[j]+' '+lines[end]);
   i=end;continue;
  }
  const header=lines[i].match(/^(.*?)(小漢堡|貝果)\s*[-－]\s*$/);
  const next=lines[i+1];
  if(header&&next&&window.BreakfastLineParser.dates(header[1],year).length===1&&
     !window.BreakfastLineParser.dates(next,year).length){
   result.push(header[1]+(header[2]==='小漢堡'?'小漢堡-':'')+next);
   i++;continue;
  }
  result.push(lines[i]);
 }
 return result;
}
function candidates(text,opts){
 opts=opts||{};
 const from=opts.from||'',to=opts.to||'',fromDateTime=opts.fromDateTime||'',toDateTime=opts.toDateTime||'',names=opts.menu||[];
 const messages=parseMessages(text),results=[],unresolved=[];
 const staff=new Set((opts.staff||['Sonya','老公']).map(canon));
 for(const [messageIndex,msg] of messages.entries()){
  if(!msg.posted||(from&&msg.posted<from)||(to&&msg.posted>to))continue;
  const sentTime=messageTime24(msg.time),sentAt=sentTime?msg.posted+'T'+sentTime:null;
  // A time-window must never silently include messages whose times are unreadable.
  if(fromDateTime||toDateTime){
   if(!sentAt){unresolved.push({sender:msg.sender,posted:msg.posted,time:msg.time,line:msg.line,body:msg.body,reason:'訊息時間無法判讀，未列入時段篩選'});continue}
   if(fromDateTime&&sentAt<fromDateTime||toDateTime&&sentAt>toDateTime)continue;
  }
  if(staff.has(canon(msg.sender)))continue;
  const raw=canon(msg.body);
  if(!raw||/^\s*\[(?:貼圖|照片|記事本|影片|檔案)\]/.test(raw))continue;
  if(/(?:可以|能不能|可否).*(?:一起喊|一起訂|一起下單)/.test(raw)&&!/(?:[+×x*]\s*\d|\d\s*[份個盒組顆])/.test(raw))continue;
  const quantityOnly=/^(?:加|[+×])\s*\d+\s*(?:個|份|組|盒)?$/.test(raw);
  if(!quantityOnly&&!orderSignal.test(raw)&&!names.some(n=>raw.includes(n)))continue;
  if(/^(?:謝謝|感謝|好|有|沒事)/.test(raw)&&!names.some(n=>raw.includes(n)))continue;
  const range=window.BreakfastLineParser.wrappedRange?.(raw,{customer:msg.sender,year:+msg.posted.slice(0,4),menu:names});
  const lines=range?[raw]:orderLines(raw.split(/\n/).map(canon).filter(Boolean),+msg.posted.slice(0,4));
  // A date-only range and its product are often on consecutive LINE lines.
  // Keep them together so a message sent on 11/20 for 11/24–11/26
  // cannot silently become an 11/20 pickup order.
  const pickupRangeOnly=/^(?:(?:20\d{2})[\/.-])?\d{1,2}\s*[\/.月-]\s*\d{1,2}\s*(?:日)?\s*[-~～〜–—至到]\s*(?:(?:20\d{2})[\/.-])?(?:\d{1,2}\s*[\/.月-]\s*)?\d{1,2}\s*(?:日)?$/;
  const prepared=[];
  for(let i=0;i<lines.length;i++){
   if(pickupRangeOnly.test(lines[i])&&i+1<lines.length){
    prepared.push(lines[i]+' '+lines[++i]);
   }else prepared.push(lines[i]);
  }
  const joined=window.BreakfastLineParser.joinWrappedItemLists(prepared,+msg.posted.slice(0,4));
  let current=msg.posted,extracted=[];
  for(let j=0;j<joined.length;j++){
   const line=joined[j],yy=+msg.posted.slice(0,4);
   if(/明天|明早|明日/.test(line)&&!/\d{1,2}\s*\/\s*\d{1,2}/.test(line))current=plus(msg.posted,1);
   else if(/後天/.test(line)&&!/\d{1,2}\s*\/\s*\d{1,2}/.test(line))current=plus(msg.posted,2);
   else if(/今天|今早|今日/.test(line)&&!/\d{1,2}\s*\/\s*\d{1,2}/.test(line))current=msg.posted;
   const ds=window.BreakfastLineParser.dates(line,yy);
   if(ds.length===1)current=ds[0].date;
   let found=range||window.BreakfastLineParser.parseLine(line,{customer:msg.sender,year:yy,menu:names,defaultDate:current,sourceIndex:0,lineNo:msg.line*100+j});
   const burger=line.match(/(小漢堡-[^\s，,+×*]+)$/);
   if(burger&&ds.length===1){
    found=[{customer:msg.sender,date:ds[0].date,item:burger[1],qty:1,mode:'add',sourceIndex:0,reviewRequired:true,reason:'分行小漢堡口味，請核對正式品名'}];
   }
   for(let k=0;k<found.length;k++){
    const x=found[k];
    x.notes=x.item==='田園沙拉'&&/任一|任選|任何一款/.test(raw)&&/雞肉沙拉/.test(raw)?'每份田園沙拉加購任一款雞肉（雞肉口味與加購價待確認）；原始訊息：'+raw:raw;x.messageDate=msg.posted;x.messageTime=msg.time;x.sourceLine=msg.line;
    x.line=msg.line*100000+j*1000+k;
    x.reviewRequired=Boolean(x.reviewRequired)||changeSignal.test(raw)||ds.length>1;
    x.reason=x.reviewRequired?(changeSignal.test(raw)?'包含改單／取消／追加語意，需對照既有訂單':x.reason||'日期或數量需要核對'):'';
    extracted.push(x);
   }
  }
  // Surface a nearby substitution conversation without assigning an unspoken date.
  if(extracted.some(p=>p.rangeDays&&p.item==='舒肥雞沙拉')){
   const minute=m=>{const t=messageTime24(m.time);return t?Number(t.slice(0,2))*60+Number(t.slice(3)):NaN};
   let offer;
   for(const next of messages.slice(messageIndex+1,messageIndex+9)){
    const gap=minute(next)-minute(msg);
    if(next.posted!==msg.posted||!Number.isFinite(gap)||gap<0||gap>10)break;
    if(toDateTime&&next.posted+'T'+messageTime24(next.time)>toDateTime)break;
    if(staff.has(canon(next.sender))&&/舒肥雞.*(?:改|換).*檸檬雞/.test(next.body))offer=next;
    if(offer&&next.sender===msg.sender){
     if(/^(?:沒問題|好[的喔哦啊]?|可以|OK)/i.test(canon(next.body))){
      for(const row of extracted.filter(p=>p.rangeDays&&p.item==='舒肥雞沙拉')){
       row.followUp=offer.time+' 店家：'+offer.body+'\n'+next.time+' 客人：'+next.body;
       row.reason='後續提到改檸檬雞，請確認適用日期。';
      }
     }
     break;
    }
   }
  }
  if(extracted.length)results.push(...extracted);
  else if(quantityOnly||orderSignal.test(raw)||changeSignal.test(raw)){
   unresolved.push({sender:msg.sender,posted:msg.posted,time:msg.time,line:msg.line,body:raw,reason:'無法可靠判讀，需人工核對原始對話'});
  }
 }
 return {messagesRead:messages.length,candidates:results,unresolved}
}
window.BreakfastLineTxt={parseMessages,candidates,messageTime24,version:'TXT 12.14 C'};
})();


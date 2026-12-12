// Read ruled order sheets by cell position. Never infer a date from a blank cell.
'use strict';
function gridRules(gray,w,h,vertical){
 const length=vertical?w:h,span=vertical?h:w,stride=vertical?1:w;
 const lines=[0];let peak=-1,best=0;
 for(let i=1;i<length-1;i++){
  let edges=0;
  for(let j=0;j<span;j++){
   const k=vertical?j*w+i:i*w+j;
   if(Math.abs(gray[k]-(gray[k-stride]+gray[k+stride])/2)>14)edges++;
  }
  if(edges/span>.56){if(edges>best){peak=i;best=edges}}
  else if(best){if(peak-lines.at(-1)>5)lines.push(peak);peak=-1;best=0}
 }
 if(length-1-lines.at(-1)>5)lines.push(length-1);else lines[lines.length-1]=length-1;
 return lines;
}
function gridInk(gray,w,x0,y0,x1,y1,header){
 const hist=new Uint32Array(256);
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)hist[gray[y*w+x]]++;
 let sum=0,bg=255;
 for(let i=0;i<256;i++){sum+=hist[i];if(sum>=(x1-x0)*(y1-y0)*.72){bg=i;break}}
 const threshold=bg-55;let left=x1,right=x0,top=y1,bottom=y0;
 let gap=0;
 for(let y=y0;y<y1;y++){
  let ink=0;for(let x=x0;x<x1;x++)if(gray[y*w+x]<threshold){
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=y;ink++;
  }
  if(header&&bottom>top&&!ink&&++gap>=2)break;
  if(ink)gap=0;
 }
 if(right<left||bottom<top)return null;
 return {left,right,top,bottom,threshold};
}
async function readOrderGrid(file,year,progress){
 const bmp=await createImageBitmap(file);
 let w=bmp.width,h=bmp.height;
 if(w*h>12000000){bmp.close();throw Error('圖片太大，請裁切至表格外框。')}
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close();
 const rgba=ctx.getImageData(0,0,w,h).data;
 const gray=Uint8Array.from({length:w*h},(_,i)=>(rgba[4*i]+rgba[4*i+1]+rgba[4*i+2])/3);
 const xs=gridRules(gray,w,h,true),ys=gridRules(gray,w,h,false);
 if(xs.length<4||xs.length>12||ys.length<3||ys.length>90)throw Error('無法定位表格，請將圖片裁切至外框，保留品項、備註及日期欄的格線。');
 await loadOcr();const worker=await Tesseract.createWorker(['chi_tra','eng'],1);
 try{
  let previous='';
  async function cell(r,col,kind){
   const ink=gridInk(gray,w,xs[col]+2,ys[r]+2,xs[col+1]-2,ys[r+1]-2,kind==='date');
   if(!ink)return '';
   const {left,right,top,bottom,threshold}=ink;
   const tile=document.createElement('canvas');const scale=3;
   tile.width=(right-left+1)*scale+24;tile.height=(bottom-top+1)*scale+24;
   const t=tile.getContext('2d');t.fillStyle='white';t.fillRect(0,0,tile.width,tile.height);
   t.fillStyle='black';
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(gray[y*w+x]<threshold)t.fillRect(12+(x-left)*scale,12+(y-top)*scale,scale,scale);
   if(kind!==previous){
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:kind==='qty'?'0123456789':kind==='date'?'0123456789/.-':''});previous=kind;
   }
   let value=(await worker.recognize(tile)).data.text.normalize('NFKC').replace(/\s+/g,'');
   if(kind==='qty'&&!value){
    await worker.setParameters({tessedit_pageseg_mode:'8'});
    value=(await worker.recognize(tile)).data.text.trim();
    previous='';
   }
   return value||'?';
  }
  const dates=[];
  for(let j=2;j<xs.length-1;j++){
   const raw=await cell(0,j,'date'),m=raw.match(/^(\d{1,2})[/.\-](\d{1,2})$/);
   const iso=m?year+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'):'';
   dates.push(iso&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso)?iso:'');
  }
  const rows=[];
  for(let r=1;r<ys.length-1;r++){
   progress('正在辨識第 '+r+'／'+(ys.length-2)+' 列');
   const item=await cell(r,0,'text'),note=await cell(r,1,'text'),qty=[];
   for(let j=2;j<xs.length-1;j++)qty.push(await cell(r,j,'qty'));
   rows.push({item,note,qty});
  }
  return {dates,rows};
 }finally{await worker.terminate()}
}
let gridFile=null,gridPreviewUrl='';
async function scanOrderGrid(){
 const file=$('gridImage').files[0];if(!file){alert('請先選擇一張表格截圖');return}
 const status=$('gridStatus'),editor=$('gridEditor');$('gridScan').disabled=true;
 editor.hidden=true;gridFile=null;status.textContent='正在讀取格線…';
 try{
  const {dates,rows}=await readOrderGrid(file,new Date().getFullYear(),msg=>status.textContent=msg);
  if(gridPreviewUrl)URL.revokeObjectURL(gridPreviewUrl);
  gridPreviewUrl=URL.createObjectURL(file);$('gridPreview').src=gridPreviewUrl;
  $('gridCells').innerHTML='<thead><tr><th>品項</th><th>備註</th>'+dates.map(d=>'<th><input type="date" aria-label="取餐日期" value="'+esc(d)+'"></th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+[row.item,row.note,...row.qty].map((v,i)=>'<td><input aria-label="'+(i===0?'品項':i===1?'備註':'數量')+'" '+(i>1?'inputmode="numeric"':'')+' value="'+esc(v)+'"></td>').join('')+'</tr>').join('')+'</tbody>';
  gridFile=file;editor.hidden=false;status.textContent='請對照原圖核對日期、品名、數字與備註，再產生候選單。';
 }catch(e){status.textContent='表格辨識失敗：'+e.message}
 finally{$('gridScan').disabled=false}
}
async function createGridCandidates(){
 if(!gridFile)return;
 try{
  const customer=$('gridCustomer').value.trim();if(!customer)throw Error('請填寫這張表的客人名稱。');
  const dates=Array.from($('gridCells').querySelectorAll('th input'),e=>e.value);
  if(dates.some(d=>!d)||new Set(dates).size!==dates.length)throw Error('請核對每個日期欄，日期不可空白或重複。');
  const draft=[],totals=dates.map(()=>0);
  for(const [r,tr] of Array.from($('gridCells').querySelectorAll('tbody tr')).entries()){
   const [item,notes,...values]=Array.from(tr.querySelectorAll('input'),e=>e.value.trim());
   for(const [col,v] of values.entries()){
    if(!v||v==='0')continue;
    if(!item||item.includes('?')||notes.includes('?')||!/^\d{1,3}$/.test(v)||Number(v)<1)throw Error('請核對第 '+(r+1)+' 列的品名、備註與數量。');
    const p=newCandidate({customer,date:dates[col],item,qty:Number(v),notes,sourceIndex:0,line:r*20+col,baseFlag:true,flag:true,reason:'日期表格，請核對原圖'});
    normalizeCandidateItem(p);draft.push(p);totals[col]+=Number(v);
   }
  }
  if(!draft.length)throw Error('表格沒有可匯入的數量。');
  const hash=await sha256(gridFile);
  selectedFiles=[gridFile];fileHashes=[hash];fileTexts=[];currentSource='grid';
  $('rawText').value=draft.map(p=>p.date+' '+p.item+' ×'+p.qty+' '+p.notes).join('\n');
  proposals=draft;drawCandidates();$('gridStatus').textContent='已產生 '+draft.length+' 筆候選。'+dates.map((d,i)=>d.slice(5)+'：'+totals[i]).join('、');
  $('sendMsg').textContent='表格已讀取，請勾選實際需送審的品項。';
 }catch(e){$('gridStatus').textContent=e.message}
}

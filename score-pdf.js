(()=>{
const W=1654,H=2339,M=90,CW=W-2*M;
const header=document.querySelector('header');
const tools=document.createElement('div');
tools.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:16px';
tools.innerHTML='<button type="button" class="play" id="pdf-preview">PDF 확인</button><button type="button" class="play" id="pdf-save">PDF 저장</button><span role="status" style="font-size:14px"></span>';
header.append(tools);
const status=tools.querySelector('span');
const d=document.createElement('dialog');
d.style.cssText='width:min(95vw,850px);max-height:90vh;background:#eee;color:#111;border:1px solid #aaa;border-radius:12px;padding:12px';
d.innerHTML='<div style="position:sticky;top:0;background:#eee;padding:10px;display:flex;flex-wrap:wrap;gap:16px;align-items:center"><a download style="color:#8a2432;font-weight:bold">PDF 저장</a><button type="button" style="padding:10px">닫기</button></div><div class="pdf-pages"></div>';
document.body.append(d);d.querySelector('button').onclick=()=>d.close();
let url,busy=false;
const title=()=>header.querySelector('h1').textContent.trim();
function page(){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,W,H);x.fillStyle='#111';return {c,x};}
function label(x,t,y,s=32){x.fillStyle='#111';x.font=s+'px "Noto Sans KR",Arial,sans-serif';x.fillText(t,M,y);}
async function image(svg){
const copy=svg.cloneNode(true),v=svg.viewBox.baseVal,b=svg.getBoundingClientRect(),w=v.width||parseFloat(svg.getAttribute('width'))||b.width,h=v.height||parseFloat(svg.getAttribute('height'))||b.height;
if(!(w>0&&h>0))throw Error('악보 크기 오류');
copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width',w);copy.setAttribute('height',h);if(!copy.hasAttribute('viewBox'))copy.setAttribute('viewBox','0 0 '+w+' '+h);
copy.style.cssText='color:#111;fill:#111';copy.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));
const u=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('악보 이미지 변환 실패'));i.src=u});return {img,w,h};}finally{URL.revokeObjectURL(u)}
}
async function pages(){
if(document.fonts?.ready)await document.fonts.ready;
const results=[];let p,y;
function next(t){p=page();results.push(p);label(p.x,title(),M+50,56);label(p.x,t,M+105,32);y=M+150;}
const imported=document.getElementById('ghost-section');
const sections=imported&&!imported.hidden?[['불러온 악보','#ghost-score']]:[['바이올린','#score'],['기타 · 오선보 / TAB','#gscore']];
for(const [name,sel] of sections){
const host=document.createElement('div');
host.style.cssText='position:fixed;left:-10000px;top:0;width:1000px;background:white;color:#111;pointer-events:none';
document.body.append(host);
let svgs;
try{
const detail={part:sel,target:host,rendered:false};
document.dispatchEvent(new CustomEvent('score-pdf-render',{detail}));
svgs=[...(detail.rendered?host.querySelectorAll('svg'):document.querySelectorAll(sel+' svg'))].filter(s=>!s.parentElement.closest('svg'));
}finally{host.remove();}

if(!svgs.length)throw Error('현재 표시된 악보가 없습니다.');
next(name);
for(const svg of svgs){
const s=await image(svg),scale=Math.min(CW/s.w,2.5),hh=s.h*scale;
const source=document.createElement('canvas');source.width=Math.ceil(s.w*scale);source.height=Math.ceil(hh);const cx=source.getContext('2d');cx.fillStyle='white';cx.fillRect(0,0,source.width,source.height);cx.drawImage(s.img,0,0,source.width,source.height);
let top=0;
while(top<source.height){
let room=H-110-y;
if(source.height-top>room&&y>M+150){next(name);room=H-110-y;}
let take=Math.min(room,source.height-top);
if(top+take<source.height){
const min=Math.max(1,take-300),pixels=cx.getImageData(0,top+min,source.width,take-min).data;
for(let a=take-min-1;a>=0;a--){let dark=0;for(let k=0;k<source.width;k+=2){const j=(a*source.width+k)*4;if(pixels[j]<225||pixels[j+1]<225||pixels[j+2]<225)dark++;}if(dark===0){take=min+a+1;break;}}
}
p.x.drawImage(source,0,top,source.width,take,M,y,source.width,take);y+=take+16;top+=take;if(top<source.height)next(name);
}
}
}
if(!(imported&&!imported.hidden)){
const fs=[...document.querySelectorAll('#dia figure')];if(fs.length){next('기타 코드 운지표');for(let i=0;i<fs.length;i++){const f=fs[i],s=await image(f.querySelector('svg')),col=i%4,row=Math.floor(i/4),xx=M+col*CW/4,yy=M+160+row*365;p.x.fillStyle='#111';p.x.font='32px Arial';p.x.fillText(f.querySelector('figcaption').firstChild.textContent.trim(),xx+28,yy+35);p.x.drawImage(s.img,xx+28,yy+55,230,230*s.h/s.w);}}
}
results.forEach((p,i)=>{p.x.font='28px Arial';p.x.fillStyle='#333';p.x.fillText((i+1)+' / '+results.length,W-M-110,H-45)});
return results.map(p=>p.c);
}
async function pdf(cs){
const enc=new TextEncoder(),chunks=[],off=[0];let len=0;
function add(s){const b=typeof s==='string'?enc.encode(s):s;chunks.push(b);len+=b.length}
function obj(n,s){off[n]=len;add(n+' 0 obj\n'+s+'\nendobj\n')}
function stream(n,s,b){off[n]=len;add(n+' 0 obj\n<< '+s+' /Length '+b.length+' >>\nstream\n');add(b);add('\nendstream\nendobj\n')}
add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+cs.length+' /Kids ['+cs.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
for(let i=0;i<cs.length;i++){const c=cs[i],n=3+i*3,b=await new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(Error('PDF 변환 실패')),'image/jpeg',.94));obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');stream(n+1,'/Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',new Uint8Array(await b.arrayBuffer()));stream(n+2,'',enc.encode('q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n'));}
const start=len;add('xref\n0 '+off.length+'\n0000000000 65535 f \n');for(let i=1;i<off.length;i++)add(String(off[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+off.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
}
async function run(save){
if(busy)return;busy=true;tools.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='PDF 생성 중…';
try{const cs=await pages(),blob=await pdf(cs);if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);const a=d.querySelector('a');a.href=url;a.download=title()+'-합주악보.pdf';const box=d.querySelector('.pdf-pages');box.replaceChildren();cs.forEach((c,i)=>{c.style.cssText='display:block;width:100%;height:auto;margin:12px 0;background:white';c.setAttribute('aria-label',(i+1)+'쪽');box.append(c)});if(!d.open)d.showModal();if(save)a.click();status.textContent=cs.length+'쪽 PDF 생성 완료';}catch(e){status.textContent=e.message||'PDF 생성 실패';}finally{busy=false;tools.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
tools.querySelector('#pdf-preview').onclick=()=>run(false);tools.querySelector('#pdf-save').onclick=()=>run(true);
})();
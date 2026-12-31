// Удаление фона у фото товара. Работает прямо в браузере владельца, фото никуда не отправляется.
// Подгружается из index.html, только когда владелец выбирает фото.
//   1) у фото уже прозрачный фон — берём его прозрачность;
//   2) нейросеть U²-Netp (Apache-2.0, vendor/u2netp.onnx) через onnxruntime-web находит товар;
//   3) «другой способ»: однотонный фон убираем заливкой от краёв. Он же запасной, если нейросеть не загрузилась.
//      Белый товар на белом фоне заливка портит, поэтому она не основная.
(function(){
const WORK=900,OUT=600,PAD=.06,ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const clamp=x=>x<0?0:x>1?1:x;

function read(im){
 const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height; // фото или canvas
 const k=Math.min(1,WORK/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
 const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);
 return{w,h,c,d:g.getImageData(0,0,w,h).data};
}
function ownAlpha({w,h,d}){
 let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<20)n++;
 if(n<w*h*.02)return null;
 const a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]/255;return a;
}
// цвет фона, если края фото почти одного цвета
function plainBg({w,h,d}){
 const px=[];for(let x=0;x<w;x++)px.push(x,(h-1)*w+x);for(let y=0;y<h;y++)px.push(y*w,y*w+w-1);
 const med=[0,1,2].map(k=>px.map(i=>d[i*4+k]).sort((a,b)=>a-b)[px.length>>1]);
 const ok=px.filter(i=>dist(d,i*4,med)<26).length/px.length;
 return ok>.8?med:null;
}
const dist=(d,o,b)=>Math.max(Math.abs(d[o]-b[0]),Math.abs(d[o+1]-b[1]),Math.abs(d[o+2]-b[2]));
function flood({w,h,d},bg){
 const T=26,N=w*h,out=new Uint8Array(N),q=new Int32Array(N);let t=0,e=0;
 const add=i=>{if(!out[i]&&dist(d,i*4,bg)<T){out[i]=1;q[e++]=i}};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(t<e){const i=q[t++],x=i%w;if(x)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i<N-w)add(i+w)}
 // край товара на 2 точки мягкий: чем ближе цвет к фону, тем прозрачнее
 const a=new Float32Array(N);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(out[i])continue;let near=false;
  for(let v=-2;v<=2&&!near;v++)for(let u=-2;u<=2;u++){const X=x+u,Y=y+v;if(X>=0&&Y>=0&&X<w&&Y<h&&out[Y*w+X]){near=true;break}}
  a[i]=near?clamp((dist(d,i*4,bg)-T/2)/80):1}
 return a;
}
let sess;
function model(){
 return sess=sess||(async()=>{
  if(!window.ort)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=ORT+'ort.wasm.min.js';s.onload=ok;s.onerror=()=>no(new Error('ort'));document.head.append(s)});
  ort.env.wasm.wasmPaths=ORT;ort.env.wasm.numThreads=1;
  return ort.InferenceSession.create(new URL('vendor/u2netp.onnx',document.baseURI).href,{executionProviders:['wasm']});
 })().catch(e=>{sess=null;throw e});
}
async function neural(p){
 const s=await model(),S=320,c=canvas(S,S),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(p.c,0,0,S,S);
 const d=g.getImageData(0,0,S,S).data,x=new Float32Array(3*S*S);let mx=1;for(let i=0;i<d.length;i++)if(i%4<3&&d[i]>mx)mx=d[i];
 const M=[.485,.456,.406],D=[.229,.224,.225];for(let i=0;i<S*S;i++)for(let k=0;k<3;k++)x[k*S*S+i]=(d[i*4+k]/mx-M[k])/D[k];
 const r=(await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,S,S])}))[s.outputNames[0]].data;
 let lo=1e9,hi=-1e9;for(let i=0;i<S*S;i++){lo=Math.min(lo,r[i]);hi=Math.max(hi,r[i])}
 const m=g.createImageData(S,S);for(let i=0;i<S*S;i++){m.data[i*4]=255*(r[i]-lo)/(hi-lo||1);m.data[i*4+3]=255}g.putImageData(m,0,0);
 const b=canvas(p.w,p.h),q=b.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(c,0,0,p.w,p.h);
 const big=q.getImageData(0,0,p.w,p.h).data,a=new Float32Array(p.w*p.h);for(let i=0;i<a.length;i++)a[i]=big[i*4]/255;
 const f=guided(p,a,Math.max(4,Math.round(Math.max(p.w,p.h)/110)));for(let i=0;i<f.length;i++)f[i]=clamp((f[i]-.3)/.4);return f;
}
// уточняет размытую маску нейросети по границам самого фото (guided filter)
function guided({w,h,d},P,r){
 const N=w*h,I=new Float32Array(N);for(let i=0;i<N;i++)I[i]=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;
 const box=s=>{const t=new Float64Array((w+1)*(h+1)),o=new Float32Array(N);
  for(let y=0;y<h;y++){let z=0;for(let x=0;x<w;x++){z+=s[y*w+x];t[(y+1)*(w+1)+x+1]=t[y*(w+1)+x+1]+z}}
  for(let y=0;y<h;y++){const y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1);
   o[y*w+x]=(t[y1*(w+1)+x1]-t[y0*(w+1)+x1]-t[y1*(w+1)+x0]+t[y0*(w+1)+x0])/((x1-x0)*(y1-y0))}}return o};
 const mul=(a,b)=>a.map((v,i)=>v*b[i]),mI=box(I),mP=box(P),II=box(mul(I,I)),IP=box(mul(I,P)),A=new Float32Array(N),B=new Float32Array(N);
 for(let i=0;i<N;i++){A[i]=(IP[i]-mI[i]*mP[i])/(II[i]-mI[i]*mI[i]+1e-3);B[i]=mP[i]-A[i]*mI[i]}
 const mA=box(A),mB=box(B);return I.map((v,i)=>mA[i]*v+mB[i]);
}
// товар по центру квадрата, целиком, на подложке магазина
function compose({w,h,d},a,bg,under){
 let x0=w,y0=h,x1=-1,y1=-1,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[y*w+x]>.5){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(n<w*h*.01||n>w*h*.985)return null;
 const c=canvas(w,h),g=c.getContext('2d'),m=g.createImageData(w,h),o=m.data;
 for(let i=0;i<a.length;i++){const v=a[i],j=i*4;for(let k=0;k<3;k++)o[j+k]=bg&&v>.05&&v<1?Math.max(0,Math.min(255,(d[j+k]-(1-v)*bg[k])/v)):d[j+k];o[j+3]=v*255}
 g.putImageData(m,0,0);
 const W=x1-x0+1,H=y1-y0+1,s=canvas(OUT,OUT),q=s.getContext('2d'),z=OUT*(1-2*PAD)/Math.max(W,H);
 q.fillStyle=under;q.fillRect(0,0,OUT,OUT);q.imageSmoothingQuality='high';q.drawImage(c,x0,y0,W,H,(OUT-W*z)/2,(OUT-H*z)/2,W*z,H*z);
 return s.toDataURL('image/jpeg',.86).replace('image/jpeg;','image/jpeg;cut=1;');
}
// До 31.12.2026 подложка была бежевой и сохранялась внутри фото. whitePhoto меняет её на белую и не трогает сам товар:
// заливает бежевое от краёв и в просветах (между ручкой и кастрюлей), а у мягкого края товара вычитает бежевый оттенок.
// Вернёт новый data: или null, если бежевой подложки у фото нет.
const OLD=[234,220,203];
window.whitePhoto=function(im,cut){
 const w=im.naturalWidth,h=im.naturalHeight,N=w*h,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
 const m=g.getImageData(0,0,w,h),d=m.data;let n=0,ok=0;
 const edge=i=>{n++;if(dist(d,i*4,OLD)<8)ok++};for(let x=0;x<w;x++){edge(x);edge((h-1)*w+x)}for(let y=0;y<h;y++){edge(y*w);edge(y*w+w-1)}
 if(ok/n<.9)return null;
 const out=new Uint8Array(N),seen=new Uint8Array(N),q=new Int32Array(N);
 for(let s=0;s<N;s++){if(seen[s]||dist(d,s*4,OLD)>=7)continue;
  let t=0,e=0,side=false,dev=0;seen[s]=1;q[e++]=s;const add=i=>{if(!seen[i]&&dist(d,i*4,OLD)<7){seen[i]=1;q[e++]=i}};
  while(t<e){const i=q[t++],x=i%w;dev+=dist(d,i*4,OLD);if(x)add(i-1);else side=true;if(x<w-1)add(i+1);else side=true;if(i>=w)add(i-w);else side=true;if(i<N-w)add(i+w);else side=true}
  // просвет внутри товара почти идеально ровный; похожая по цвету часть самого товара — нет
  if(side||(e>40&&dev/e<2.5))for(let k=0;k<e;k++)out[q[k]]=1}
 const src=new Uint8ClampedArray(d);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;if(out[i]){d[j]=d[j+1]=d[j+2]=255;continue}
  let near=0,mx=0;for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>=w||Y>=h)continue;const k=Y*w+X;if(out[k])near++;else mx=Math.max(mx,dist(src,k*4,OLD))}
  if(near>40&&dist(src,j,OLD)<30){d[j]=d[j+1]=d[j+2]=255;continue} // одиночные точки от сжатия JPEG
  if(near){const a=clamp(dist(src,j,OLD)/(mx||1));for(let k=0;k<3;k++)d[j+k]=src[j+k]+(1-a)*(255-OLD[k])}}
 g.putImageData(m,0,0);const u=c.toDataURL('image/jpeg',.9);return cut?u.replace('image/jpeg;','image/jpeg;cut=1;'):u;
};
// mode: 'auto' или 'plain' (заливка). Вернёт {url, plain}: plain — есть ли смысл предлагать другой способ. null — товар не отделился.
window.cutPhoto=async function(im,under,mode){
 const p=read(im),own=ownAlpha(p),bg=own?null:plainBg(p),done=(a,b)=>{const url=compose(p,a,b,under);return url&&{url,plain:!!bg}};
 if(own)return done(own,null);
 if(mode==='plain')return bg&&done(flood(p,bg),bg);
 let a;try{a=await neural(p)}catch(e){if(!bg)throw e;return done(flood(p,bg),bg)}
 return done(a,null);
};
})();

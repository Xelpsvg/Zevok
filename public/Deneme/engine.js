// Ortak motor: nokta bulutu -> karakter ızgarası (z-buffer) çizici
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1e-9;return[v[0]/l,v[1]/l,v[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function matYXZ(ay,ax,az){const[cy,sy,cx,sx,cz,sz]=[Math.cos(ay),Math.sin(ay),Math.cos(ax),Math.sin(ax),Math.cos(az),Math.sin(az)];
 const Y=[cy,0,sy,0,1,0,-sy,0,cy],X=[1,0,0,0,cx,-sx,0,sx,cx],Z=[cz,-sz,0,sz,cz,0,0,0,1];
 const m=(A,B)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]);return o};return m(m(X,Z),Y)}
class Cloud{constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.f=[];this.e=[]}
 add(p,n,c,m=0,f=0,e=0){this.p.push(p);this.n.push(n);this.c.push(c);this.m.push(m);this.f.push(f);this.e.push(e)}
 fin(){const k=this.p.length;this.k=k;this.P=new Float32Array(k*3);this.N=new Float32Array(k*3);for(let i=0;i<k;i++)for(let j=0;j<3;j++){this.P[i*3+j]=this.p[i][j];this.N[i*3+j]=this.n[i][j]}return this}}
function Stage(cv,o){
 const ctx=cv.getContext('2d');let W,H,cw,ch,cols,rows,zb,win,base,RP=new Float32Array(0),RN=new Float32Array(0);
 const fit=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.width=Math.round(cv.clientWidth*d);H=cv.height=Math.round(cv.clientHeight*d);
  base=Math.min(W,H*.5625);cw=Math.max(4,Math.round(base/o.cols));ch=Math.round(cw*1.6);cols=Math.ceil(W/cw);rows=Math.ceil(H/ch);
  zb=new Float32Array(cols*rows);win=new Int32Array(cols*rows);ctx.font=`bold ${Math.round(ch*.95)}px Consolas,"DejaVu Sans Mono",monospace`;ctx.textBaseline='middle';ctx.textAlign='center'};
 addEventListener('resize',fit);fit();
 const S={ctx,get W(){return W},get H(){return H},get base(){return base},
 draw(C,R,shade,tokens,bg){
  if(RP.length<C.k*3){RP=new Float32Array(C.k*3);RN=new Float32Array(C.k*3)}
  const sc=o.frac*base/o.span,foc=sc*o.cam,cx=W/2,cy=H*o.cy,P=C.P,N=C.N;zb.fill(1e9);win.fill(-1);
  for(let i=0;i<C.k;i++){const j=i*3,px=P[j],py=P[j+1],pz=P[j+2];
   const x=R[0]*px+R[1]*py+R[2]*pz,y=R[3]*px+R[4]*py+R[5]*pz,z=R[6]*px+R[7]*py+R[8]*pz,d=o.cam-z;
   const nx=R[0]*N[j]+R[1]*N[j+1]+R[2]*N[j+2],ny=R[3]*N[j]+R[4]*N[j+1]+R[5]*N[j+2],nz=R[6]*N[j]+R[7]*N[j+1]+R[8]*N[j+2];
   if(o.cull&&nz*d-nx*x-ny*y<=1e-4)continue;if(d<=.3)continue;
   const col=Math.floor((cx+foc/d*x)/cw),row=Math.floor((cy-foc/d*y)/ch);if(col<0||col>=cols||row<0||row>=rows)continue;
   const c=row*cols+col;if(d<zb[c]){zb[c]=d;win[c]=i;RP[j]=x;RP[j+1]=y;RP[j+2]=z;RN[j]=nx;RN[j+1]=ny;RN[j+2]=nz}}
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);let cnt=0;const out=[0,0,0,0,0];
  for(let c=0;c<win.length;c++){const i=win[c];if(i<0)continue;const j=i*3;
   if(!shade(i,[RP[j],RP[j+1],RP[j+2]],[RN[j],RN[j+1],RN[j+2]],out))continue;
   const col=c%cols,row=(c/cols)|0,tk=tokens[out[4]],lv=out[3],tier=Math.min(tk.length-1,(lv*tk.length)|0),s=tk[tier];
   ctx.fillStyle=`rgb(${out[0]|0},${out[1]|0},${out[2]|0})`;ctx.fillText(s[(col+5*row)%s.length],col*cw+cw/2,row*ch+ch/2);cnt++}
  return cnt},
 hud(lines,user){const m=56*base/1080,f=Math.max(11,25*base/1080)|0;ctx.save();ctx.font=`${f}px Consolas,monospace`;ctx.textAlign='left';ctx.textBaseline='alphabetic';
  lines=[user,...lines];lines.forEach((s,i)=>{ctx.fillStyle=i?'#828282':'#bebebe';ctx.fillText(s,m,H-m-(lines.length-1-i)*f*1.25)});ctx.restore()}};
 return S}
function loop(step){let t0=performance.now(),paused=false,off=0;const api={t:0};
 addEventListener('keydown',e=>{if(e.code==='Space'){paused=!paused;if(!paused)t0=performance.now()-off*1000}if(e.key==='r'||e.key==='R'){t0=performance.now();off=0}});
 const f=now=>{if(!paused){off=(now-t0)/1000}step(off);requestAnimationFrame(f)};requestAnimationFrame(f)}

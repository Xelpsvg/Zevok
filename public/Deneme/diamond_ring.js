(()=>{const USERNAME='halilcolak.dev'; // HUD yazısı: istersen değiştir ya da '' yap
const RB=1,RT=.085,TAPER=.25,LIFT=.025,GR=.48,TR=.56,CR=.33,PR=.86,GT=.05,CG=.02,PRONG_R=.035;
const CULET=RB+RT+CG,GIRDLE=CULET+PR*GR,TABLE=GIRDLE+CR*GR,CEN=.5*(TABLE-RB-RT);
const AMB=.16,LD=[[-.45,.8,.62],[.85,.15,.55],[.3,.55,-.8]].map(nrm),LDIF=[.5,.2,.12],LSPEC=[1,.6,.5],IOR=2.42;
const TOK=[[';',';=;+','=+()*','cos()=sin()+','tau*cos[]sin{}','def{}np[]tau01','np0{def}10[]1*']];
const gray=l=>{const k=[0,.26,.34,.74,.9],v=[51,102,170,224,255];for(let i=1;i<5;i++)if(l<=k[i])return v[i-1]+(v[i]-v[i-1])*(l-k[i-1])/(k[i]-k[i-1]);return 255};
const cv=document.getElementById('c'),st=Stage(cv,{cols:130,frac:.64,span:2.17,cam:14,cy:.5,cull:1});
const sp=.0174*.85;
const C=new Cloud();
function tube(cf,rf,t0,t1,len,gir,side){const nt=Math.max(8,Math.ceil(len/sp)),nv=Math.max(8,Math.ceil(gir/sp)),h=1e-4;
 for(let a=0;a<nt;a++){const t=t0+(t1-t0)*a/(nt-1),c=cf(t),tg=nrm(cf(t+h).map((x,i)=>x-cf(t-h)[i])),out=nrm(cross(tg,side)),r=rf(t);
  for(let b=0;b<nv;b++){const v=TAU*b/nv,n=[out[0]*Math.cos(v)+side[0]*Math.sin(v),out[1]*Math.cos(v)+side[1]*Math.sin(v),out[2]*Math.cos(v)+side[2]*Math.sin(v)];
   C.add([c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r],n,[0,0,0],-1)}}}
// bant
{const ft=t=>((t+Math.PI)%TAU+TAU)%TAU-Math.PI,lift=t=>LIFT*Math.exp(-1*(((Math.abs(ft(t))-16*Math.PI/180)/(11*Math.PI/180))**2));
 const nt=Math.ceil(TAU*(RB+RT)*1.05/sp),nv=Math.ceil(TAU*RT*1.15/sp);
 for(let a=0;a<nt;a++){const t=TAU*a/nt,r=RB+lift(t),rad=RT*(1-TAPER*Math.exp(-1*((ft(t)/(30*Math.PI/180))**2))),o=[Math.sin(t),Math.cos(t),0];
  for(let b=0;b<nv;b++){const v=TAU*b/nv,n=[o[0]*Math.cos(v),o[1]*Math.cos(v),Math.sin(v)];
   C.add([o[0]*r+n[0]*rad,o[1]*r+n[1]*rad,n[2]*rad*1.15],n,[0,0,0],-1)}}}
// çatal (prong)
for(let i=0;i<4;i++){const a=TAU*(i+.5)/4,rad=[Math.cos(a),0,Math.sin(a)],side=[-Math.sin(a),0,Math.cos(a)],topY=GIRDLE+.42*CR*GR;
 const B=[[.05,RB+.4*RT],[.62*GR,CULET+.12*GR],[1.16*GR,GIRDLE-.1*GR],[.86*GR,topY]];
 const cf=t=>{const w=[(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3];let r=0,y=0;w.forEach((x,k)=>{r+=x*B[k][0];y+=x*B[k][1]});return[r*rad[0],y,r*rad[2]]};
 tube(cf,t=>PRONG_R*(1.15-.25*t)*Math.sqrt(clamp(1-(clamp((t-.93)/.07,0,.995))**2)),0,1,1.5*GR+.25,TAU*PRONG_R*1.15,side)}
// taş
const planes=[];{const half=.5*GT*GR,topY=GIRDLE+half,lowY=GIRDLE-half,tr=TR*GR,ch=Math.cos(TAU/16);
 const at=(r,y,s)=>{const a=TAU*s/16;return[r*Math.cos(a),y,r*Math.sin(a)]};
 const sr=.5*(tr+GR)*1.03,sy=TABLE+(sr*ch-tr)*(topY-TABLE)/(GR-tr),lr=.24*GR,ly=CULET+lr*ch*(lowY-CULET)/GR;
 const T=[],Sx=[],L=[],gt=[],gl=[];for(let k=0;k<8;k++){T.push(at(tr,TABLE,2*k));Sx.push(at(sr,sy,2*k+1));L.push(at(lr,ly,2*k+1))}
 for(let j=0;j<16;j++){gt.push(at(GR,topY,j));gl.push(at(GR,lowY,j))}
 const cu=[0,CULET,0],cm=[0,TABLE,0],polys=[];
 for(let k=0;k<8;k++){const n=(k+1)%8,p=(k+7)%8,g0=2*k,g1=2*k+1,g2=(2*k+2)%16;
  polys.push([T[k],T[n],Sx[k]],[T[k],Sx[p],gt[g0],Sx[k]],[Sx[k],gt[g0],gt[g1]],[Sx[k],gt[g1],gt[g2]],[gt[g0],gt[g1],gl[g1],gl[g0]],[gt[g1],gt[g2],gl[g2],gl[g1]],[cu,L[p],gl[g0],L[k]],[L[k],gl[g0],gl[g1]],[L[k],gl[g1],gl[g2]])}
 const ins=[0,GIRDLE,0],sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const tri=(p0,p1,p2,n,fid)=>{const L0=Math.max(...[[p0,p1],[p1,p2],[p2,p0]].map(([a,b])=>Math.hypot(...sub(a,b)))),m=Math.max(2,Math.ceil(L0/sp));
  for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const k=m-i-j,w=[i/m,j/m,k/m],p=[0,1,2].map(d=>w[0]*p0[d]+w[1]*p1[d]+w[2]*p2[d]);
   C.add(p,n,[0,0,0],fid+1,fid,clamp(1-Math.min(w[0],w[1],w[2])*L0/(1.9*sp),0,1)*.9)}};
 polys.forEach((po,fid)=>{let n=nrm(cross(sub(po[1],po[0]),sub(po[2],po[0])));if(dot(n,sub(po[0],ins))<0)n=n.map(x=>-x);planes.push([n,dot(n,po[0])]);
  tri(po[0],po[1],po[2],n,fid);if(po.length==4)tri(po[0],po[2],po[3],n,fid)});
 const fid=polys.length;planes.push([[0,1,0],TABLE]);for(let k=0;k<8;k++)tri(cm,T[k],T[(k+1)%8],[0,1,0],fid)}
C.p.forEach(p=>p[1]-=CEN);planes.forEach(pl=>pl[1]-=pl[0][1]*CEN);C.fin();
const ymin=Math.min(...C.p.map(p=>p[1])),ymax=Math.max(...C.p.map(p=>p[1])),arr=C.p.map(p=>.9*(p[1]-ymin)/(ymax-ymin));
const studio=d=>{const ov=sstep(.45,.75,d[1])*.55;let s=sstep(.55,.95,Math.cos(5*Math.atan2(d[0],d[2])))*.45*sstep(-.55,.15,d[1]);let l=0;LD.forEach((q,i)=>l+=Math.max(dot(d,q),0)**24*LSPEC[i]);return .03+ov+s+l};
function inner(pos,n,v,pl){const eta=1/IOR,ci=dot(n,v),ct=Math.sqrt(1-eta*eta*(1-ci*ci));let r=v.map((x,i)=>-eta*x+(eta*ci-ct)*n[i]),o=pos.slice();
 for(let b=0;b<5;b++){let best=1e9,hi=-1;for(let k=0;k<pl.length;k++){const sp_=dot(r,pl[k][0]);if(sp_>1e-6){const d=Math.max(pl[k][1]-dot(o,pl[k][0]),0)/sp_;if(d<best){best=d;hi=k}}}
  if(hi<0)return .1;const pn=pl[hi][0],c=dot(r,pn);o=o.map((x,i)=>x+r[i]*best);const kk=1-IOR*IOR*(1-c*c);
  if(kk>0){const q=Math.sqrt(kk);return studio(r.map((x,i)=>IOR*x+(q-IOR*c)*pn[i]))}r=r.map((x,i)=>x-2*c*pn[i])}return .1}
const mean=new Float32Array(planes.length);let R;
const sh=(t,age)=>(i,p,n,out)=>{if(age(i,t)<0)return 0;const v=nrm([-p[0],-p[1],14-p[2]]),m=C.m[i];let lv;
 const mir=n.map((x,k)=>2*dot(n,v)*x-v[k]);
 if(m<0){let df=0,sp2=0;for(let k=0;k<3;k++){const nl=Math.max(dot(n,LD[k]),0);df+=nl*LDIF[k];if(nl>0){const h=nrm(LD[k].map((x,q)=>x+v[q]));sp2+=Math.max(dot(n,h),0)**42*LSPEC[k]}}
  lv=AMB+.85*df+.6*sp2+.5*studio(mir)}
 else{let df=0,sp2=0;for(let k=0;k<3;k++){const nl=Math.max(dot(n,LD[k]),0);df+=nl*LDIF[k];if(nl>0){const h=nrm(LD[k].map((x,q)=>x+v[q]));sp2+=Math.max(dot(n,h),0)**90*LSPEC[k]}}
  const pl=planes.map(([pn,pd])=>[[R[0]*pn[0]+R[3]*pn[1]+R[6]*pn[2],R[1]*pn[0]+R[4]*pn[1]+R[7]*pn[2],R[2]*pn[0]+R[5]*pn[1]+R[8]*pn[2]],pd]);
  const raw=inner(p,n,v,pl),fr=.17+.83*(1-dot(n,v))**5,face=.18*df+fr*studio(mir)+(1-fr)*.85*raw;
  lv=.04+1.15*Math.min(face,1)**1.5+sp2+.6*C.e[i];if(Math.max(sp2,(1-fr)*raw)>.55)lv=1}
 lv=clamp(lv);const a=age(i,t);if(a<3)lv=Math.max(lv,Math.exp(-a/.22));const g=gray(lv);out[0]=out[1]=out[2]=g;out[3]=lv;out[4]=0;return lv>.02};
const INTRO=6,age=(i,t)=>t<INTRO?t-arr[i]*INTRO:99;
loop(t=>{const ang=(8+40*(t-INTRO))*Math.PI/180;R=matYXZ(ang,16*Math.PI/180,-6*Math.PI/180);
 const n=st.draw(C,R,sh(t,age),TOK,'#050505');st.hud([`rotation ${(((ang*180/Math.PI)%360)+360)%360|0}°`,`letters ${n.toLocaleString()}`],USERNAME)})})();

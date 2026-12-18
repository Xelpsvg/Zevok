(()=>{const USERNAME='halilcolak.dev'; // HUD yazısı: değiştir ya da '' yap
const INTRO=4,LOOP=11,CAM=17,DOME=[0,-.45,0],SP=.055,rnd=rng(4);
const cv=document.getElementById('c'),st=Stage(cv,{cols:120,frac:1,span:6.7,cam:CAM,cy:.42,cull:0});
const TOK=[[':;','wrap=','paper[]='],[ '=-','bow()','ribbon[]'],[';,','leaf;','leaf()'],['~;','lily()','bloom{}lily()'],['i;','ij','01'],['\\/','fly()','morpho{}'],['\\/','fly()','morpho{}']];
const COL={paperL:[246,164,184],paperD:[150,62,92],ribL:[255,236,226],ribD:[176,120,124],leafL:[104,158,74],leafD:[16,46,26],white:[255,242,248],pink:[250,98,168],deep:[214,14,100],spot:[122,0,44],throat:[190,216,84],fil:[224,226,172],anth:[164,60,16],mL:[120,222,255],mB:[26,120,246],mE:[22,34,84]};
const KEY=nrm([-.5,.68,.54]),RIM=nrm([.8,.35,.1]),C=new Cloud(),AMB=[.6,.58,.38,.5,.54,.66,.66],SHINE=[.1,.38,.12,.13,.25,.3,.3];
const dir=(po,az)=>[Math.sin(po)*Math.sin(az),Math.cos(po),Math.sin(po)*Math.cos(az)];
const grid=(g,colf,m)=>{const R=g.length,Cc=g[0].length;for(let i=0;i<R;i++)for(let j=0;j<Cc;j++){const a=g[Math.min(i+1,R-1)][j],b=g[Math.max(i-1,0)][j],c=g[i][Math.min(j+1,Cc-1)],d=g[i][Math.max(j-1,0)];
 const n=nrm(cross(a.map((x,k)=>x-b[k]),c.map((x,k)=>x-d[k])));C.add(g[i][j],n,colf(i/(R-1),j/(Cc-1)),m)}};
const interp=(x,xs,ys)=>{if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[ys.length-1]};
// kâğıt sargı (iki kat)
[[5,.2,0],[6,.75,.09]].forEach(([cn,turn,gap],L)=>{const stops=[0,.1,.16,.5,.78,1,1.2],rad=[.95,.42,.36,1.34,2.16,2.76,3.18],hh=[-5.15,-4.42,-4.1,-2.1,-.8,.02,.52],na=Math.ceil(TAU*2.5/(SP*1.6)),ns=Math.ceil(6.4/(SP*1.6)),g=[];
 for(let i=0;i<ns;i++){const s=i/(ns-1),row=[];for(let j=0;j<na;j++){const a=TAU*j/na,w=Math.abs(((a/TAU*cn+turn)%1)*2-1),q=s*(.84+(.25-.05*L)*w**1.2),fold=Math.sin(a*cn*3+1.4*L)+.5*Math.sin(a*cn*5+2),
  r=(interp(q,stops,rad)+gap*sstep(.2,.8,q))*(1+.04*fold*sstep(.02,.35,q)*(1-.45*q)),y=interp(q,stops,hh)-.1*L*sstep(.3,.9,q);row.push([r*Math.sin(a),y,r*Math.cos(a)])}g.push(row)}
 grid(g,(s,u)=>{const tone=clamp(.62+.1*Math.sin(u*TAU*cn*3)+.22*sstep(.35,1,s));return mixc(COL.paperD,COL.paperL,tone)},0)});
// kurdele
{const g=[];for(let i=0;i<8;i++){const h=-1+i/3.5,row=[];for(let j=0;j<40;j++){const a=TAU*j/40,r=.44+.03*Math.cos(h*2.5);row.push([r*Math.sin(a),-4.22+.17*h,r*Math.cos(a)])}g.push(row)}grid(g,(s)=>mixc(COL.ribD,COL.ribL,.8),1);
 for(const sg of[-1,1]){const g2=[];for(let i=0;i<30;i++){const t=i/29,x=sg*1.4*Math.sin(Math.PI*t)*.8,y=-4.2+.8*Math.sin(Math.PI*t)*.5-.25*t,row=[];for(let j=0;j<5;j++){const v=j/2-1,w=.17*(.35+.65*sstep(0,.3,t))*Math.min(1,(1-t)*4);row.push([x+v*w*.7,y+v*w*.7,.5+.2*Math.sin(Math.PI*t)])}g2.push(row)}grid(g2,()=>COL.ribL,1)}}
// yapraklar (kubbe)
{const n=Math.ceil(TAU*2*1.56**2/(1.3*SP)**2);for(let i=0;i<n;i++){const h=1-2*(i+.5)/n,turn=Math.PI*(3-Math.sqrt(5))*i,r=Math.sqrt(1-h*h);if(h<=-.37)continue;const d=[r*Math.sin(turn),h,r*Math.cos(turn)],po=Math.acos(h);
 const tone=.28+.22*Math.sin(9*turn+14*po)*Math.sin(17*po-4*turn);C.add(DOME.map((x,k)=>x+d[k]*1.56),d,mixc(COL.leafD,COL.leafL,tone).map(x=>x*.6),2)}}
// zambaklar
const axes=[];[[3,27,30],[6,70,0]].forEach(([n,po,tn])=>{for(let k=0;k<n;k++)axes.push(dir((po+(rnd()-.5)*6)*Math.PI/180,TAU*k/n+(tn+(rnd()-.5)*8)*Math.PI/180))});
const frames=axes.map(a=>{const ref=Math.abs(a[1])>.9?[0,0,1]:[0,1,0],side=nrm(cross(ref,a));return[side,a,cross(side,a)]}),origins=axes.map(a=>DOME.map((x,k)=>x+a[k]*1.8)),offs=axes.map(()=>rnd()*TAU);
const NS=18,NV=9,startDyn=C.p.length;
const petalCol=(s,v)=>{let c=mixc(COL.white,COL.pink,clamp((.8-Math.abs(v))*1.3)*(.25+.75*sstep(1.04,.62,s)));c=mixc(c,COL.deep,.8*Math.exp(-1*(v/(.46-.22*s))**2)*sstep(1.02,.5,s));c=mixc(c,COL.throat,Math.exp(-1*(v/.3)**2)*sstep(.3,.12,s));return Math.sin(s*61+v*37)>.985?mixc(c,COL.spot,.9):c};
for(let f=0;f<axes.length;f++)for(let k=0;k<6;k++)for(let i=0;i<NS;i++)for(let j=0;j<NV;j++){const s=(i+.3)/(NS-.7),v=-1+2*j/(NV-1);C.add([0,0,0],[0,1,0],petalCol(s,v),3,f*6+k,0);C.e[C.e.length-1]=[s,v]}
const endDyn=C.p.length,stam=[];
for(let f=0;f<axes.length;f++)for(let k=0;k<7;k++){const a=TAU*(k+.5)/6,pis=k==6,out=[Math.cos(a),0,Math.sin(a)],reach=pis?.9:.72,spread=pis?.14:.46;
 for(let i=0;i<14;i++){const t=i/13,p=[out[0]*spread*t*t,.05+reach*t,out[2]*spread*t*t];C.add([0,0,0],[0,1,0],COL.fil,4,f);stam.push(p)}
 if(!pis)for(let i=0;i<6;i++){const p=[out[0]*spread+(i-2.5)*.03*-out[2],.05+reach,out[2]*spread+(i-2.5)*.03*out[0]];C.add([0,0,0],[0,1,0],COL.anth,4,f);stam.push(p)}else{C.add([0,0,0],[0,1,0],[150,70,110],4,f);stam.push([out[0]*spread,.05+reach,out[2]*spread])}}
const endSt=C.p.length;
// kelebek
const WING=[];{const half=.675;for(let x=.02;x<1.1;x+=SP*.8/half)for(let z=-1.1;z<1.1;z+=SP*.8/half){const r=Math.hypot(x,z),a=Math.atan2(z,x)*180/Math.PI,fore=interp(a,[-12,2,22,42,58,72],[.4,.74,.96,1.08,.8,0]),hind=interp(a,[-84,-70,-48,-28,-8,6],[0,.55,.8,.8,.66,0]),lim=Math.max(fore,hind);if(r<lim){const q=r/lim;let c=mixc(COL.mL,COL.mB,sstep(.1,.62,q));c=mixc(c,COL.mE,sstep(.8,.88,q));WING.push([x*half,z*half,c])}}}
const wingStart=C.p.length;WING.forEach(w=>C.add([0,0,0],[0,1,0],w[2],5));WING.forEach(w=>C.add([0,0,0],[0,1,0],w[2],5));
const BODY=[];for(let i=0;i<20;i++)for(let j=0;j<6;j++){const t=i/19,a=TAU*j/6,r=.07*Math.sin(Math.PI*t)**.5*.675;BODY.push([r*Math.cos(a),r*Math.sin(a)+.02,(-.52+.98*t)*.675]);C.add([0,0,0],[0,1,0],[92,70,62],6)}
C.fin();const K=C.k,arr=new Float32Array(K);for(let i=0;i<K;i++){const y=i<startDyn?C.P[i*3+1]:2;arr[i]=clamp((y+5.2)/7)*.8*INTRO}
const path=s=>{const ph=TAU*s/LOOP,e=Math.max(0,-s/INTRO),o=ph-TAU*1.3*e**1.6;return[2.3*Math.sin(o)-5*e**7,2.15+.28*Math.sin(2*ph+.6)+.1*Math.sin(5*ph)-6.6*e**1.4,(1.9+.5*e)*Math.cos(o)]};
let yawNow=0;
function dyn(t,sec){const bloom=axes.map((_,f)=>{const ord=.3*(1-f/(axes.length-1)),o=sstep(0,1,(t-.52)/.48*1.3-ord);return o*(1-.05*(.5+.5*Math.sin(2*TAU*((sec)/LOOP)+offs[f])))});
 const kn=[0,.2,.4,.6,.8,1],cl=[24,14,4,-4,-10,-15],o1=[22,38,56,76,108,158],o2=[26,43,64,88,124,176];let idx=startDyn;
 for(let f=0;f<axes.length;f++){const b=bloom[f],r=[],h=[];let rr=.05,hh0=0;for(let i=0;i<=NS;i++){const s=i/NS,sc=f%2?o2:o1,th=(interp(s,kn,cl)+(interp(s,kn,sc)-interp(s,kn,cl))*b)*Math.PI/180;rr=Math.max(rr+Math.sin(th)*1.22/NS,.01);hh0+=Math.cos(th)*1.22/NS;r.push(rr);h.push(hh0)}
  const[F0,F1,F2]=frames[f],O=origins[f],sz=.95+.11*((f*7)%5)/5;
  for(let k=0;k<6;k++){const ph=TAU*k/6,cp=Math.cos(ph),sp=Math.sin(ph),wd=k%2?.22:.33;
   for(let i=0;i<NS;i++){const s=(i+.3)/(NS-.7),si=Math.min(NS,Math.round(s*NS)),shape=Math.max(Math.sin(Math.PI*(.07+.93*s)**.95),0)**.8;
    for(let j=0;j<NV;j++){const v=-1+2*j/(NV-1),lift=(.17*v*v-.055*Math.exp(-1*(v/.16)**2))*shape*wd/.29,ac=v*shape*wd*(.55+.45*b),rad=r[si]-lift*Math.cos(Math.asin(clamp((r[Math.min(NS,si+1)]-r[Math.max(0,si-1)])/(1.22*2/NS)*1,-1,1))),hh=h[si];
     const lx=(rad*cp-ac*sp)*sz,ly=(hh+lift*.5)*sz,lz=(rad*sp+ac*cp)*sz;
     C.P[idx*3]=O[0]+lx*F0[0]+ly*F1[0]+lz*F2[0];C.P[idx*3+1]=O[1]+lx*F0[1]+ly*F1[1]+lz*F2[1];C.P[idx*3+2]=O[2]+lx*F0[2]+ly*F1[2]+lz*F2[2];
     const tv=-(.8*v),
      sl=r[Math.min(NS,si+1)]-r[Math.max(0,si-1)],hl=h[Math.min(NS,si+1)]-h[Math.max(0,si-1)],nl=nrm([hl,-sl,0]),ln=[(nl[0]*cp-tv*sp)*1,nl[1],(nl[0]*sp+tv*cp)*1],nn=nrm(ln);
     C.N[idx*3]=nn[0]*F0[0]+nn[1]*F1[0]+nn[2]*F2[0];C.N[idx*3+1]=nn[0]*F0[1]+nn[1]*F1[1]+nn[2]*F2[1];C.N[idx*3+2]=nn[0]*F0[2]+nn[1]*F1[2]+nn[2]*F2[2];idx++}}}}
 let si=0;for(let f=0;f<axes.length;f++){const[F0,F1,F2]=frames[f],O=origins[f],g=.35+.65*bloom[f];for(let q=0;q<stam.length/axes.length;q++,si++){const p=stam[si],lx=p[0]*g*g*.95,ly=p[1]*g*.95,lz=p[2]*g*g*.95,j=(startDyn+(endDyn-startDyn)+si)*3;
  C.P[j]=O[0]+lx*F0[0]+ly*F1[0]+lz*F2[0];C.P[j+1]=O[1]+lx*F0[1]+ly*F1[1]+lz*F2[1];C.P[j+2]=O[2]+lx*F0[2]+ly*F1[2]+lz*F2[2];C.N[j]=0;C.N[j+1]=1;C.N[j+2]=0}}
 // kelebek
 const ph=TAU*sec/LOOP,beat=Math.sin(30*ph),fl=(24+40*beat)*Math.PI/180,c=Math.cos(fl),s=Math.sin(fl),a0=path(sec+.04),a1=path(sec-.04),ah=nrm([(a0[0]-a1[0]),(a0[1]-a1[1])*.6,a0[2]-a1[2]]),sd=nrm(cross([-.15,1,.75],ah)),up=cross(ah,sd),w=path(sec),
  cy=Math.cos(-yawNow),sy=Math.sin(-yawNow),put=(j,x,y,z,nx,ny,nz)=>{const X=x*sd[0]+y*up[0]+z*ah[0]+w[0],Y=x*sd[1]+y*up[1]+z*ah[1]+w[1]-.05*beat,Z=x*sd[2]+y*up[2]+z*ah[2]+w[2];
   C.P[j*3]=X*cy+Z*sy;C.P[j*3+1]=Y;C.P[j*3+2]=-X*sy+Z*cy;const NX=nx*sd[0]+ny*up[0]+nz*ah[0],NY=nx*sd[1]+ny*up[1]+nz*ah[1],NZ=nx*sd[2]+ny*up[2]+nz*ah[2];C.N[j*3]=NX*cy+NZ*sy;C.N[j*3+1]=NY;C.N[j*3+2]=-NX*sy+NZ*cy};
 let j=wingStart;for(const[x,z]of WING)put(j++,x*c,x*s,z,-s,c,0);for(const[x,z]of WING)put(j++,-x*c,x*s,z,s,c,0);for(const b of BODY)put(j++,b[0],b[1],b[2],b[0],b[1],0);
 return bloom}
const shade=(t,sec)=>(i,p,n,o)=>{const age=t<1?t*INTRO-arr[i]:99;if(age<0)return 0;const v=nrm([-p[0],-p[1],CAM-p[2]]),fc=dot(n,v);if(fc<0)n=n.map(x=>-x);
 const m=C.m[i],dif=Math.max((dot(n,KEY)+.35)/1.35,0),rim=Math.max(dot(n,RIM),0)*(1-Math.abs(fc))**2,mir=Math.max(dot(n,nrm(KEY.map((x,k)=>x+v[k]))),0),amb=AMB[m],li=amb+(1.1-amb)*dif+.3*rim,sp=255*SHINE[m]*mir**24;
 let c=C.c[i].map(x=>x*li*1.22+sp);if(age<.14*INTRO)c=mixc(c,[255,244,248],.7*Math.exp(-age/.14));const lum=(.3*c[0]+.59*c[1]+.11*c[2]);if(lum<6)return 0;
 o[0]=clamp(c[0],0,255);o[1]=clamp(c[1],0,255);o[2]=clamp(c[2],0,255);o[3]=clamp(lum/200)*.999;o[4]=m;return 1};
loop(sec=>{const t=sec/INTRO,ph=TAU*(((sec-INTRO)/LOOP%1)+1)%TAU,yaw=ph+.62*Math.sin(ph)+30*Math.PI/180;yawNow=yaw;
 const R=matYXZ(yaw,30*Math.PI/180,0),bl=dyn(Math.min(t,1),sec-INTRO);const n=st.draw(C,R,shade(Math.min(t,1)<1?t:1.5,sec),TOK,'#050505');
 st.hud([`rotation ${((yaw*180/Math.PI)%360+360)%360|0}°   bloom ${Math.round(bl.reduce((a,b)=>a+b,0)/bl.length*100)}%`,`letters ${n.toLocaleString()}`],USERNAME)})})();

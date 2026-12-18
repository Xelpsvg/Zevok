(()=>{const USERNAME='diamondart.dev'; // HUD yazısı: değiştir ya da '' yap
const cv=document.getElementById('c'),ctx=cv.getContext('2d');let W,H,B;
const fit=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.width=Math.round(cv.clientWidth*d);H=cv.height=Math.round(cv.clientHeight*d);B=Math.min(W,H*.5625)};addEventListener('resize',fit);fit();
const glowC=document.createElement('canvas'),gx=glowC.getContext('2d');
const PH=["I love you","Te amo","Je t'aime","Ti amo","Ich liebe dich","Eu te amo","Amo te","Σ' αγαπώ","Я тебя люблю","愛してる","사랑해요","我爱你","أحبك","אני אוהב אותך","मैं तुमसे प्यार करता हूँ","ฉันรักคุณ","Ik hou van jou","Jag älskar dig","Kocham cię","Səni sevirəm","Nakupenda","Rakastan sinua","Te iubesc","Szeretlek","Ég elska þig","Is breá liom thú","Я тебе кохаю","Anh yêu em","Seni seviyorum"];
const FONT='"Segoe UI","Noto Sans","Arial",sans-serif',CAM=4.5,THICK=.24,SOFT=.16,HW=.98,CY=.46,GATHER=.66,FLIGHT=.4,INTRO=3,LOOP=12;
const rand=rng(14);
// kontur
const N0=1200,out=[];{let X=[],Y=[];for(let i=0;i<N0;i++){const t=TAU*i/N0;X.push(Math.sin(t)**3);Y.push((13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16)}
 const mx=Math.max(...X.map(Math.abs)),my=(Math.max(...Y)+Math.min(...Y))/2;for(let i=0;i<N0;i++)out.push([X[i]/mx,(Y[i]-my)/mx])}
const oc=out.filter((_,i)=>i%4==0);
const edge=(x,y)=>{let m=1e9;for(const p of oc){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<m)m=d}return Math.sqrt(m)};
const depth=(x,y)=>THICK*Math.sqrt(clamp(edge(x,y)/.55));
const normal=(x,y,s)=>{const e=.02,dx=(depth(x+e,y)-depth(x-e,y))/(2*e),dy=(depth(x,y+e)-depth(x,y-e))/(2*e);return nrm([-s*dx,-s*dy,s])};
const segs=y=>{const xs=[];for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length];if((a[1]-y)*(b[1]-y)<0)xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);const r=[];for(let k=0;k+1<xs.length;k+=2)if(xs[k+1]+.02>xs[k]-.02)r.push([xs[k]+.02,xs[k+1]-.02]);return r};
ctx.font=`100px ${FONT}`;const widths=PH.map(t=>ctx.measureText(t).width/100);
const SIZE=30/(HW*1080/2);
function layout(off){const items=[],top=Math.max(...out.map(p=>p[1])),bot=Math.min(...out.map(p=>p[1]));let y=top-SIZE*.72*(.75+off);
 while(y>bot+SIZE*.72*.5){const sw=CAM/(CAM-depth(0,y)),rs=SIZE*sw,gap=-.18*rs;
  for(const[lo,hi]of segs(y)){const ch=[];let used=0,prev=-1;
   for(;;){const room=hi-lo-used-gap*(ch.length+1),ok=[];widths.forEach((w,i)=>{if(w*rs<=room&&i!=prev)ok.push(i)});if(!ok.length)break;const p=ok[(rand()*ok.length)|0];ch.push(p);used+=widths[p]*rs;prev=p}
   if(!ch.length)continue;const spare=(hi-lo-used)/(ch.length+1);let x=lo+spare;for(const p of ch){const w=widths[p]*rs;items.push([x+w/2,y,p]);x+=w+spare}}
  y-=SIZE*.72*sw}return items}
// noktalar: [x,y,z,nx,ny,nz,phrase,sizeMul,light,start]
const pts=[];
for(let layer=0;layer<2;layer++)for(const[x,y,p]of layout(layer/2)){const d=depth(x,y)*(.98-.05*layer),L=.42**layer;
 pts.push([x,y,d,...normal(x,y,1),p,1,L,rand()*(GATHER-FLIGHT)],[-x,y,-d,...normal(-x,y,-1),p,1,L,rand()*(GATHER-FLIGHT)])}
{let acc=0,last=out[0];const nrmls=out.map((p,i)=>{const a=out[(i+1)%out.length],b=out[(i+out.length-1)%out.length];let n=[a[1]-b[1],-(a[0]-b[0])];const l=Math.hypot(...n);n=[n[0]/l,n[1]/l];if(n[0]*p[0]+n[1]*p[1]<0)n=[-n[0],-n[1]];return n});
 for(let i=0;i<out.length;i++){acc+=Math.hypot(out[i][0]-last[0],out[i][1]-last[1]);last=out[i];if(acc>=.075&&out[i][0]>.04){acc=0;const n=nrmls[i],x=out[i][0]-n[0]*.02,y=out[i][1]-n[1]*.02,p=(rand()*PH.length)|0,s=rand()*(GATHER-FLIGHT);
  pts.push([x,y,0,n[0],n[1],0,p,.8,.9,s],[-x,y,0,-n[0],n[1],0,p,.8,.9,s])}}}
pts.forEach(q=>{const ang=Math.atan2(q[2],q[0]);q.cyl=[Math.hypot(q[0],q[2]),ang,q[1]];q.sc=[1.9+rand()*.8,ang+1.7+(rand()-.5)*1.2,q[1]*1.5+(rand()-.5)*2.2]});
const stars=[];for(let i=0;i<60;i++){const o=out[(rand()*out.length)|0],s=1.06+rand()*.26,z=(rand()-.5)*1.4;stars.push([o[0]*s,o[1]*s,z,1+((rand()*4)|0),rand(),.6+rand()*.4],[-o[0]*s,o[1]*s,-z,1+((rand()*4)|0),rand(),.6+rand()*.4])}
const KEY=nrm([-.45,.55,.7]),PINK=[255,170,225];let words=0;
function frame(sec){const t=sec/INTRO,phase=TAU*(((sec-INTRO)/LOOP%1)+1)%TAU,yaw=(phase-.25*Math.sin(phase))/2,c=Math.cos(yaw),s=Math.sin(yaw);
 const done=sstep(0,GATHER,t),bright=1.25*(.55+.45*done),glow=.8*(.35+.65*done),focal=HW*B/2*CAM,cx=W/2,cy=CY*H;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';
 const L=[];
 for(const q of pts){let x=q[0],y=q[2]*0+q[1],z=q[2],grow=1;
  if(t<1){grow=1-(1-clamp((t-q[9])/FLIGHT))**3;const r=q.sc[0]+(q.cyl[0]-q.sc[0])*grow,a=q.sc[1]+(q.cyl[1]-q.sc[1])*grow;y=q.sc[2]+(q.cyl[2]-q.sc[2])*grow;x=r*Math.cos(a);z=r*Math.sin(a)}
  const X=x*c+z*s,Z=-x*s+z*c,d=Math.max(CAM-Z,.6),zoom=focal/d;
  const facing=-q[3]*s+q[5]*c,tn=[q[3]*c+q[5]*s,q[4],facing];
  const front=clamp((Z+1)/2),sh=(.8+.2*front**1.3)*(.72+.28*Math.max(dot(tn,KEY),0));
  const back=.06+.94*sstep(-.35,.2,facing),shade=sh*(1+(back-1)*grow);
  const seen=t<1?sstep(q[9]-.12,q[9],t):1,lv=clamp(shade*q[8]*bright*(.3+.7*grow)*seen*(.85+.15*c*c));
  if(lv<.04)continue;L.push([Z,cx+X*zoom,cy-y*zoom,q,lv,CAM/d,grow,10+0*Math.abs(facing),1+(.55+.45*Math.abs(facing)-1)*grow])}
 L.sort((a,b)=>a[0]-b[0]);words=L.length;
 for(const[,sx,sy,q,lv,zm,grow,,fold]of L){const px=Math.max(6,30*(B/1080)*q[7]*zm*(.6+.4*grow));ctx.font=`${px.toFixed(1)}px ${FONT}`;
  ctx.setTransform(fold,0,0,1,sx,sy);const k=lv;ctx.fillStyle=`rgb(${PINK[0]*k|0},${PINK[1]*k|0},${PINK[2]*k|0})`;ctx.fillText(PH[q[6]],0,0)}
 ctx.setTransform(1,0,0,1,0,0);
 // parlama (sparkle) yıldızları
 ctx.globalCompositeOperation='lighter';if(t>.45){const lp=(sec-INTRO)/LOOP;for(const q of stars){const x=q[0]*c+q[2]*s,Z=-q[0]*s+q[2]*c,d=Math.max(CAM-Z,.6),zoom=focal/d,l=(.5+.5*Math.sin(TAU*(q[3]*lp+q[4])))**6*q[5]*(.35+.65*clamp((Z+1.3)/2.6));
  if(l>.05){const sx=cx+x*zoom,sy=cy-q[1]*zoom,r=(10+60*l)*B/1080*(CAM/d);ctx.strokeStyle=`rgba(255,236,248,${l})`;ctx.lineWidth=Math.max(1,2*B/1080);ctx.beginPath();ctx.moveTo(sx-r,sy);ctx.lineTo(sx+r,sy);ctx.moveTo(sx,sy-r);ctx.lineTo(sx,sy+r);ctx.stroke()}}}
 // neon parıltı: küçültülmüş kopyayı bulanıklaştırıp ekle
 const gw=Math.max(8,W>>3),gh=Math.max(8,H>>3);glowC.width=gw;glowC.height=gh;gx.drawImage(cv,0,0,gw,gh);
 ctx.filter=`blur(${Math.round(B/60)}px)`;ctx.globalAlpha=Math.min(1,glow*1.6);ctx.drawImage(glowC,0,0,W,H);ctx.filter='none';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // HUD
 const m=56*B/1080,f=Math.max(11,25*B/1080)|0;ctx.font=`${f}px Consolas,monospace`;ctx.textAlign='left';ctx.textBaseline='alphabetic';
 [[USERNAME,'#bebebe'],[`rotation ${(((yaw*180/Math.PI)%360)+360)%360|0}°   glow ${Math.round(glow*100)}%`,'#828282'],[`languages ${PH.length}   words ${words.toLocaleString()}`,'#828282']].forEach(([a,col],i,arr)=>{ctx.fillStyle=col;ctx.fillText(a,m,H-m-(arr.length-1-i)*f*1.25)})}
loop(frame)})();

import ipaddr from 'ipaddr.js';
import {sameOrigin,rateLimit} from '../lib/shared.mjs';
import dns from 'node:dns/promises';
import net from 'node:net';
import https from 'node:https';
import http from 'node:http';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
function isPublic(ip){
 try {
  let addr=ipaddr.parse(ip);
  if(addr.kind()==='ipv6' && addr.isIPv4MappedAddress()) addr=addr.toIPv4Address();
  return addr.range()==='unicast';
 } catch { return false; }
}
function requestPinned(url,ip){return new Promise((resolve,reject)=>{
 const u=new URL(url),lib=u.protocol==='https:'?https:http;let settled=false;
 const req=lib.request({protocol:u.protocol,hostname:u.hostname,port:u.port||undefined,path:u.pathname+u.search,method:'HEAD',servername:u.hostname,timeout:8000,headers:{'User-Agent':'QWEROSY-URLLogger/4.2','Accept':'text/html,application/xhtml+xml,*/*;q=0.8','Connection':'close'},lookup:(hostname,opts,cb)=>{if(typeof opts==='function')cb=opts;cb(null,ip,net.isIP(ip));}},res=>{
 const headers={};for(const [k,v] of Object.entries(res.headers))headers[k.toLowerCase()]=Array.isArray(v)?v.join(', '):String(v??'');
 const cert=res.socket?.getPeerCertificate?.(true)||{};const cipher=res.socket?.getCipher?.()||{};const validFrom=cert.valid_from||'',validTo=cert.valid_to||'';
 const meta={status:res.statusCode||0,headers,authorized:res.socket?.authorized===true,authorizationError:res.socket?.authorizationError||'',subject:cert.subject?JSON.stringify(cert.subject):'',issuer:cert.issuer?JSON.stringify(cert.issuer):'',validFrom,validTo,tlsVersion:res.socket?.getProtocol?.()||'',cipher:cipher.name||''};res.resume();res.on('end',()=>{if(!settled){settled=true;resolve(meta)}});
 });req.on('timeout',()=>req.destroy(new Error('Bağlantı zaman aşımına uğradı.')));req.on('error',e=>{if(!settled){settled=true;reject(e)}});req.end();
 });}
const types=['A','AAAA','NS','MX','TXT'];
async function dnsRecords(host){const out=[];await Promise.all(types.map(async type=>{try{const r=await fetch('https://cloudflare-dns.com/dns-query?name='+encodeURIComponent(host)+'&type='+type,{headers:{accept:'application/dns-json'},signal:AbortSignal.timeout(5000)});if(!r.ok)return;const d=await r.json();for(const a of d.Answer||[])if(out.length<40)out.push({type,name:host,value:String(a.data||'').slice(0,1500),ttl:Number(a.TTL)||0})}catch{}}));return out}
export default async req=>{
 if(req.method!=='POST')return json({error:'POST isteği gerekli.'},405);
 if(!sameOrigin(req))return json({error:'İstek kaynağı doğrulanamadı.'},403);
 if(!await rateLimit(req,'url-analyze',12,60*1000))return json({error:'Çok fazla analiz isteği. Bir dakika sonra tekrar deneyin.'},429);
 try{
  const f=await req.formData(),raw=String(f.get('url')||'').trim();if(!raw||raw.length>2048||/[\x00-\x20\x7f]/.test(raw))return json({error:'Geçerli bir alan adı veya URL girin.'},422);
  let u;try{u=new URL(raw.includes('://')?raw:'https://'+raw)}catch{return json({error:'URL biçimi geçersiz.'},422)}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!u.hostname||u.hostname==='localhost'||net.isIP(u.hostname))return json({error:'Yalnızca genel bir alan adına ait HTTP(S) URL kabul edilir.'},422);
  if((u.protocol==='https:'&&u.port&&u.port!=='443')||(u.protocol==='http:'&&u.port&&u.port!=='80'))return json({error:'Yalnızca HTTPS/443 veya HTTP/80 bağlantıları desteklenir.'},422);
  const host=u.hostname.toLowerCase().replace(/\.$/,''),resolved=await dns.lookup(host,{all:true,verbatim:true});if(!resolved.length||resolved.some(x=>!isPublic(x.address)))return json({error:'Özel, yerel veya güvenli biçimde doğrulanamayan hedef adres engellendi.'},403);
  const ip=resolved[0].address;let result=null,requestError='';try{result=await requestPinned(u.href,ip)}catch(e){requestError=String(e?.message||'HTTP(S) bağlantısı kurulamadı.').slice(0,180)}
  const headers=result?.headers||{},status=result?.status||0,httpsMode=u.protocol==='https:',sslOk=httpsMode&&status>0&&result?.authorized===true;
  const validTo=result?.validTo?new Date(result.validTo):null,validFrom=result?.validFrom?new Date(result.validFrom):null,days=validTo&&!Number.isNaN(validTo.getTime())?Math.ceil((validTo-Date.now())/86400000):null;
  let provider={isp:'Bilgi alınamadı',org:'Bilgi alınamadı',country:'Bilinmiyor',city:'Bilinmiyor',asn:''};try{const gr=await fetch('https://ipwho.is/'+encodeURIComponent(ip),{signal:AbortSignal.timeout(4500),headers:{accept:'application/json'}});const g=await gr.json();if(g.success)provider={isp:g.connection?.isp||'Bilinmiyor',org:g.connection?.org||'Bilinmiyor',country:g.country||'Bilinmiyor',city:g.city||'Bilinmiyor',asn:String(g.connection?.asn||'')}}catch{}
  const dnsRows=await dnsRecords(host),security={};for(const k of ['strict-transport-security','content-security-policy','x-frame-options','x-content-type-options','referrer-policy','permissions-policy','cross-origin-opener-policy','cross-origin-resource-policy'])security[k]=!!headers[k];
  const checks=[['HTTPS yanıtı',httpsMode&&status>0,20],['TLS doğrulaması',sslOk,15],['HSTS',security['strict-transport-security'],15],['Content-Security-Policy',security['content-security-policy'],15],['X-Frame-Options',security['x-frame-options'],8],['X-Content-Type-Options',security['x-content-type-options'],8],['Referrer-Policy',security['referrer-policy'],5],['Permissions-Policy',security['permissions-policy'],5],['Cross-Origin-Opener-Policy',security['cross-origin-opener-policy'],4],['Cross-Origin-Resource-Policy',security['cross-origin-resource-policy'],3],['Sunucu sürümünü gizleme',!headers['x-powered-by']&&!/\b(?:apache|nginx|iis)\/[0-9.]+/i.test(headers.server||''),2]];
  const score=checks.reduce((s,x)=>s+(x[1]?x[2]:0),0),score_breakdown=checks.map(x=>({check:x[0],passed:!!x[1],earned:x[1]?x[2]:0,max:x[2]}));
  const server=headers.server||'Bilinmiyor';let panel='Tespit edilemedi',panel_details='Yanıt başlıkları yönetim panelini belirlemek için yeterli kanıt sunmadı';if(/cloudflare/i.test(server)){panel='Cloudflare / proxy';panel_details='Server başlığında Cloudflare imzası bulundu'}else if(/nginx/i.test(server)){panel='Nginx';panel_details='HTTP Server başlığında Nginx imzası bulundu'}else if(/apache/i.test(server)){panel='Apache';panel_details='HTTP Server başlığında Apache imzası bulundu'}else if(/microsoft-iis/i.test(server)){panel='Microsoft IIS';panel_details='HTTP Server başlığında IIS imzası bulundu'}
  const sslExpired=days===null?null:days<0,sslIssuer=result?.issuer||'Sertifika veren bilgisi alınamadı',sslSubject=result?.subject||'';
  const note='Pasif DNS ve HTTP(S) incelemesi. Yalnızca belirtilen HTTP/HTTPS portuna istek gönderilir; yönlendirmeler otomatik takip edilmez, port taraması yapılmaz. Hedef IP konumu üçüncü taraf IP bilgi servisinden alınır.'+(requestError?' Bağlantı notu: '+requestError:'')+(httpsMode&&!sslOk?' TLS sertifikası doğrulanamadı.':'');
  return json({domain:host,url:u.href,type:host.split('.').length>2?'Alt alan adı':'Ana alan adı',ip,ips:resolved.map(x=>x.address),provider,http_status:status,server,https:httpsMode,ssl_ok:sslOk,ssl_issuer:sslIssuer,ssl_subject:sslSubject,ssl_certificate_available:!!(sslSubject||result?.issuer||result?.validTo),ssl_metadata_unverified:false,ssl_valid_from:validFrom&&!Number.isNaN(validFrom.getTime())?validFrom.toISOString():'',ssl_valid_to:validTo&&!Number.isNaN(validTo.getTime())?validTo.toISOString():'',ssl_expired:sslExpired,ssl_days_remaining:days,tls_version:result?.tlsVersion||'',tls_cipher:result?.cipher||'',panel,panel_details,score,score_breakdown,security,dns:dnsRows,headers,raw_headers:'HTTP status: '+status+'\n'+Object.entries(headers).map(([k,v])=>k+': '+v).join('\n'),ports:{[u.protocol==='https:'?443:80]:status>0},redirect_url:headers.location||'',note});
 }catch(e){return json({error:String(e?.message||'URL analizi tamamlanamadı.').slice(0,220)},502)}
};

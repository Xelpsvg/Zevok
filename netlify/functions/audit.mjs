import {json,body,readSigned,signedCookie,appendEvent,clientIp,secret,rateLimit,sameOrigin} from '../lib/shared.mjs';
import {createHmac} from 'node:crypto';
export default async req=>{
 if(req.method!=='POST')return json({ok:false,error:'POST isteği gerekli.'},405);
 if(!sameOrigin(req))return json({ok:false,error:'İstek kaynağı doğrulanamadı.'},403);
 if(!await rateLimit(req,'audit',120,60*1000))return json({ok:false,error:'Çok fazla istek.'},429);
 let d;try{d=await body(req)}catch{return json({ok:false,error:'Geçersiz JSON.'},400)}
 const action=String(d.action||'');
 if(action==='status'){
   const consent=readSigned(req,'qwerosy_audit');
   return json({consent:consent?!!consent.allow:null});
 }
 if(action==='consent'){
   const allow=!!d.allow;
   return json({ok:true},200,{'set-cookie':signedCookie('qwerosy_audit',{allow,exp:Date.now()+30*24*60*60*1000},null)});
 }
 const consent=readSigned(req,'qwerosy_audit');
 if(!consent?.allow)return json({ok:false,reason:'consent_required'},403);
 const allowed=['page_view','navigation','tool_query','game_action'];
 const type=String(d.event_type||'');
 if(!allowed.includes(type))return json({ok:false,error:'Geçersiz olay türü.'},400);
 const path=String(d.page_path||'/').replace(/[^a-zA-Z0-9_\-/.?=&%]/g,'').slice(0,255);
 const target=String(d.target||'').slice(0,255);
 const query=type==='tool_query'?String(d.query_value||'').slice(0,500):null;
 const ipKey=createHmac('sha256',secret()).update('qwerosy-audit-ip-v1').digest();
 const ipHash=createHmac('sha256',ipKey).update(clientIp(req)).digest('hex');
 await appendEvent({created_at:new Date().toISOString(),ip_hash:ipHash,event_type:type,page_path:path||'/',target:target||null,query_value:query,user_agent:String(req.headers.get('user-agent')||'').slice(0,255)});
 return json({ok:true});
};

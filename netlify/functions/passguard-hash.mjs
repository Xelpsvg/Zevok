import {sameOrigin,rateLimit} from '../lib/shared.mjs';
import bcrypt from 'bcryptjs';
import { argon2id, argon2Verify } from 'hash-wasm';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
export default async(req)=>{
 if(req.method!=='POST')return json({error:'POST isteği gerekli.'},405);
 if(!sameOrigin(req))return json({error:'İstek kaynağı doğrulanamadı.'},403);
 if(!await rateLimit(req,'passguard-hash',15,60*1000))return json({error:'Çok fazla istek. Bir dakika sonra tekrar deneyin.'},429);
 try{
  const f=await req.formData(),action=String(f.get('action')||''),password=String(f.get('password')||'');
  const bytes=new TextEncoder().encode(password);
  if(!password||bytes.length>1024)return json({error:'Metin 1 ile 1024 bayt arasında olmalıdır.'},422);
  if(action==='hash'){
   const algo=String(f.get('algo')||'bcrypt');
   if(algo==='bcrypt'){
    let cost=Number(f.get('cost')||12);if(!Number.isInteger(cost)||cost<8||cost>14)cost=12;
    const hash=await bcrypt.hash(password,cost);
    return json({ok:true,algo:'bcrypt',hash,cost,...(bytes.length>72?{warning:'bcrypt yalnızca ilk 72 baytı dikkate alır; fazlası özete katılmaz.'}:{})});
   }
   if(algo==='argon2id'){
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const hash=await argon2id({password,salt,parallelism:1,iterations:3,memorySize:65536,hashLength:32,outputType:'encoded'});
    return json({ok:true,algo:'argon2id',hash,parameters:{memory:65536,iterations:3,parallelism:1}});
   }
   return json({error:'Desteklenmeyen algoritma.'},422);
  }
  if(action==='verify'){
   const hash=String(f.get('hash')||'').trim();
   if(hash.length>255)return json({error:'Özet çok uzun.'},422);
   if(/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash))return json({ok:true,match:await bcrypt.compare(password,hash),algo:'bcrypt'});
   if(/^\$argon2id\$/.test(hash))return json({ok:true,match:await argon2Verify({password,hash}),algo:'argon2id'});
   return json({error:'Geçerli bir bcrypt veya Argon2id özeti girin.'},422);
  }
  return json({error:'Geçersiz işlem.'},400);
 }catch(e){return json({error:'Hash işlemi tamamlanamadı: '+String(e?.message||'bilinmeyen hata').slice(0,180)},500)}
};

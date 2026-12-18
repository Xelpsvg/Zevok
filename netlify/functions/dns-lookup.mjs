import {rateLimit,sameOrigin} from '../lib/shared.mjs';
const TYPES = ['A','AAAA','MX','NS','TXT','CAA','SOA'];
const json = (body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export default async (req) => {
  if(req.method!=='POST') return json({ok:false,error:'POST isteği gerekli.'},405);
  if(!sameOrigin(req)) return json({ok:false,error:'İstek kaynağı doğrulanamadı.'},403);
  if(!await rateLimit(req,'dns-lookup',12,60*1000)) return json({ok:false,error:'Dakikalık sorgu sınırına ulaşıldı. Bir dakika sonra tekrar deneyin.'},429);
  try {
    const form=await req.formData(); let domain=String(form.get('domain')||'').trim().toLowerCase().replace(/\.$/,'');
    if(!domain || domain.length>253 || domain.includes('/') || domain.includes(':') || /^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) return json({ok:false,error:'Geçerli bir alan adı gir. URL veya IP adresi kabul edilmez.'},422);
    const labels=domain.split('.'); if(labels.length<2 || labels.some(x=>!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)$/i.test(x))) return json({ok:false,error:'Alan adı biçimi geçersiz.'},422);
    const records=[];
    await Promise.all(TYPES.map(async type=>{
      try { const u='https://cloudflare-dns.com/dns-query?name='+encodeURIComponent(domain)+'&type='+type;
        const r=await fetch(u,{headers:{accept:'application/dns-json'},signal:AbortSignal.timeout(7000)}); if(!r.ok)return; const d=await r.json();
        for(const a of d.Answer||[]){ if(records.length>=60)break; records.push({type,name:domain,value:String(a.data||'').slice(0,1500),ttl:Number(a.TTL)||0}); }
      } catch {}
    }));
    records.sort((a,b)=>TYPES.indexOf(a.type)-TYPES.indexOf(b.type));
    return json({ok:true,domain,records,message:records.length?'':'Bu alan adı için istenen kayıt türlerinde sonuç bulunamadı.'});
  } catch { return json({ok:false,error:'DNS sorgusu tamamlanamadı.'},500); }
};

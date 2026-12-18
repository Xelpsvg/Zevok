import {store,sameOrigin,rateLimit} from '../lib/shared.mjs';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export default async(req)=>{
 if(req.method!=='POST')return json({error:'POST isteği gerekli.'},405);
 if(!sameOrigin(req))return json({error:'İstek kaynağı doğrulanamadı.'},403);
 if(!await rateLimit(req,'passguard-cve',20,60*1000))return json({error:'Çok fazla istek. Bir dakika sonra tekrar deneyin.'},429);
 try{const f=await req.formData();let q=String(f.get('q')||'').trim();if(!q||q.length>200)return json({error:'Bir CVE kimliği veya anahtar kelime girin.'},422);
 let mode='search',url;if(/^CVE-\d{4}-\d{4,19}$/i.test(q)){q=q.toUpperCase();mode='detail';url='https://services.nvd.nist.gov/rest/json/cves/2.0?cveId='+encodeURIComponent(q)}else if(q.length>=3&&/^[\p{L}\p{N} ._:+/\-]+$/u.test(q)){url='https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch='+encodeURIComponent(q)+'&resultsPerPage=10'}else return json({error:'Geçersiz sorgu.'},422);
 const cacheKey='cache/cve/'+Buffer.from(url).toString('base64url').slice(0,180);
 const cached=await store.get(cacheKey,{type:'json'});if(cached&&cached.expires>Date.now())return json({...cached.data,cached:true});
 const headers={accept:'application/json'};const apiKey=process.env.NVD_API_KEY||'';if(/^[A-Za-z0-9-]{20,64}$/.test(apiKey))headers.apiKey=apiKey;
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(18000)});if(r.status===429||r.status===403)return json({error:'NVD servisi istek sınırına ulaştı. Biraz sonra tekrar deneyin.'},429);if(!r.ok)return json({error:'NVD servisi HTTP '+r.status+' yanıtı verdi.'},502);const nvd=await r.json();let epss=null;
 if(mode==='detail'&&nvd.vulnerabilities?.length){try{const er=await fetch('https://api.first.org/data/v1/epss?cve='+encodeURIComponent(q),{signal:AbortSignal.timeout(6000)});const ej=await er.json();const row=ej?.data?.[0];if(row)epss={epss:Number(row.epss),percentile:Number(row.percentile),date:row.date}}catch{}}
 const data={ok:true,mode,nvd,epss,cached:false};await store.setJSON(cacheKey,{expires:Date.now()+3600000,data});return json(data);
 }catch{return json({error:'CVE servislerine ulaşılamadı. İnternet bağlantısını kontrol edip tekrar deneyin.'},502)}
};

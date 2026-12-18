import bcrypt from 'bcryptjs';
import {json,store,body,session,csrfValid,sameOrigin,signedCookie,clearCookie,newSession,getAdmin,getCards,listAuditEvents,rateLimit,safeText,readSigned,issuePreAuth,preAuthCsrfValid} from '../lib/shared.mjs';

const categories=['ai','cyber','dev','games','general'];
const slugify=s=>String(s||'').toLowerCase().trim().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50);
export default async req=>{
  if(req.method!=='POST')return json({error:'POST isteği gerekli.'},405);
  if(!sameOrigin(req))return json({error:'İstek kaynağı doğrulanamadı.'},403);
  let d;try{d=await body(req)}catch{return json({error:'İstek gövdesi okunamadı.'},400)}
  const action=safeText(d.action,40);
  try{
    if(action==='status'){
      const s=session(req),admin=await getAdmin();
      if(s)return json({ok:true,configured:!!admin,authenticated:true,csrf:s.csrf});
      const pre=readSigned(req,'qwerosy_pre')||issuePreAuth();
      const headers=readSigned(req,'qwerosy_pre')?{}:{'set-cookie':signedCookie('qwerosy_pre',pre,900)};
      return json({ok:true,configured:!!admin,authenticated:false,csrf:pre.csrf},200,headers);
    }
    if(action==='setup'){
      if(!preAuthCsrfValid(req))return json({error:'CSRF doğrulaması başarısız. Sayfayı yenileyin.'},403);
      if(await getAdmin())return json({error:'Yönetici hesabı zaten oluşturulmuş.'},409);
      const setupKey=process.env.QWEROSY_SETUP_KEY||'';
      if(setupKey.length<24||!d.setup_key||String(d.setup_key)!==setupKey)return json({error:'Kurulum anahtarı geçersiz veya yapılandırılmamış.'},403);
      const password=String(d.password||'');
      if(password.length<12||Buffer.byteLength(password)>128)return json({error:'Şifre en az 12, en fazla 128 karakter olmalıdır.'},422);
      if(password!==String(d.confirm||''))return json({error:'Şifreler eşleşmiyor.'},422);
      const password_hash=await bcrypt.hash(password,12);
      await store.setJSON('admin/account',{password_hash,created_at:new Date().toISOString()});
      const s=newSession();
      return json({ok:true,csrf:s.csrf},200,{'set-cookie':signedCookie('qwerosy_admin',s,28800)});
    }
    if(action==='login'){
      if(!preAuthCsrfValid(req))return json({error:'CSRF doğrulaması başarısız. Sayfayı yenileyin.'},403);
      if(!await rateLimit(req,'admin-login',8,15*60*1000))return json({error:'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.'},429);
      const admin=await getAdmin();
      if(!admin)return json({error:'Yönetici hesabı henüz kurulmamış.'},409);
      const password=String(d.password||'');
      if(password.length>128||!await bcrypt.compare(password,admin.password_hash||'')){
        await new Promise(r=>setTimeout(r,350));
        return json({error:'Şifre yanlış.'},401);
      }
      const s=newSession();
      return json({ok:true,csrf:s.csrf},200,{'set-cookie':signedCookie('qwerosy_admin',s,28800)});
    }
    if(action==='logout'){
      const s=session(req);if(!csrfValid(req,s))return json({error:'CSRF doğrulaması başarısız.'},403);
      return json({ok:true},200,{'set-cookie':clearCookie('qwerosy_admin')});
    }
    if(action==='cards.public')return json({ok:true,cards:await getCards()});
    const s=session(req);
    if(!s)return json({error:'Yönetici oturumu gerekli.'},401);
    if(!csrfValid(req,s))return json({error:'CSRF doğrulaması başarısız.'},403);
    if(action==='cards.list')return json({ok:true,cards:await getCards()});
    if(action==='cards.add'){
      const name=safeText(d.name,80),slug=slugify(d.slug||name),description=safeText(d.description,500);
      const category=categories.includes(d.category)?d.category:'general';
      const url=safeText(d.url,500),logo=safeText(d.logo,500);
      if(!name||!slug||!/^[a-z0-9][a-z0-9-]{0,49}$/.test(slug))return json({error:'Kart adı ve geçerli URL slug gereklidir.'},422);
      if(/minecraft|motd/i.test(name+' '+description+' '+slug))return json({error:'Bu içerik proje kapsamı dışında.'},422);
      if(!/^https:\/\//i.test(url)&&!/^\/[a-z0-9/_-]*$/i.test(url))return json({error:'Kart bağlantısı geçerli bir site yolu veya HTTPS URL olmalıdır.'},422);
      const cards=await getCards();
      if(cards.some(c=>String(c.slug).toLowerCase()===slug)||['admin','api','assets','storage','core','app','urllogger','passguard','dnslookup','cyberencoder','subnetcalc'].includes(slug))return json({error:'Bu slug kullanımda veya ayrılmış.'},409);
      if(logo&&!/^https:\/\//i.test(logo))return json({error:'Logo yalnızca HTTPS adresi olabilir.'},422);
      cards.push({slug,name,description,category,url,logo,created_at:new Date().toISOString()});
      await store.setJSON('site/cards',cards);
      return json({ok:true,cards});
    }
    if(action==='cards.delete'){
      const slug=slugify(d.slug);const cards=await getCards(),next=cards.filter(c=>slugify(c.slug)!==slug);
      if(next.length===cards.length)return json({error:'Kart bulunamadı.'},404);
      await store.setJSON('site/cards',next);return json({ok:true,cards:next});
    }
    if(action==='events.list'){
      const rows=await listAuditEvents();
      return json({ok:true,events:rows.slice(0,500).map(({_key,...event})=>event)});
    }
    return json({error:'Bilinmeyen işlem.'},400);
  }catch(e){return json({error:e.message||'Sunucu işlemi tamamlanamadı.'},500)}
};

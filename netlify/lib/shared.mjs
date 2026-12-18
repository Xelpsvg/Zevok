import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const store = getStore('qwerosy-v4');
export const json = (data, status=200, extra={}) => new Response(JSON.stringify(data), {
  status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store',
    'x-content-type-options':'nosniff','referrer-policy':'no-referrer', ...extra}
});
export const secret = () => {
  const s=process.env.QWEROSY_SESSION_SECRET || '';
  if(s.length<32) throw new Error('QWEROSY_SESSION_SECRET ortam değişkeni en az 32 karakter olmalıdır.');
  return s;
};
const b64 = x => Buffer.from(x).toString('base64url');
const sig = value => createHmac('sha256',secret()).update(value).digest('base64url');
export function cookieMap(req) {
  return Object.fromEntries((req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>{
    const i=x.indexOf('='); return i<0?[x,'']:[x.slice(0,i),decodeURIComponent(x.slice(i+1))];
  }));
}
export function signedCookie(name,payload,maxAge) {
  const raw=b64(JSON.stringify(payload)), value=raw+'.'+sig(raw);
  const age=maxAge===null?'':`Max-Age=${maxAge}; `;
  return `${name}=${encodeURIComponent(value)}; Path=/; ${age}HttpOnly; Secure; SameSite=Lax`;
}
export function clearCookie(name) { return `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`; }
export function readSigned(req,name) {
  const value=cookieMap(req)[name]; if(!value)return null;
  const [raw,signature,...rest]=value.split('.');
  if(!raw||!signature||rest.length)return null;
  const expected=sig(raw), a=Buffer.from(signature), b=Buffer.from(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))return null;
  try { const p=JSON.parse(Buffer.from(raw,'base64url').toString()); if(!p||p.exp<Date.now())return null; return p; } catch{return null;}
}
export function session(req) {
  const s=readSigned(req,'qwerosy_admin');
  return s?.admin===true ? s : null;
}
export function csrfValid(req,s) {
  const token=req.headers.get('x-csrf-token')||'';
  return !!s?.csrf && token.length===s.csrf.length && timingSafeEqual(Buffer.from(token),Buffer.from(s.csrf));
}
export function preAuthCsrfValid(req) {
  const p=readSigned(req,'qwerosy_pre');
  const token=req.headers.get('x-csrf-token')||'';
  return !!p?.csrf && token.length===p.csrf.length && timingSafeEqual(Buffer.from(token),Buffer.from(p.csrf));
}
export function issuePreAuth() {
  return {csrf:randomBytes(32).toString('hex'),exp:Date.now()+15*60*1000};
}
export function sameOrigin(req) {
  const origin=req.headers.get('origin');
  if(!origin)return true;
  try { return new URL(origin).host===new URL(req.url).host; } catch{return false;}
}
export async function body(req) {
  const ct=req.headers.get('content-type')||'';
  if(ct.includes('application/json')) return await req.json();
  if(ct.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(await req.text()));
  if(ct.includes('multipart/form-data')) {const f=await req.formData(); return Object.fromEntries(f.entries());}
  return {};
}
export const newSession = () => ({admin:true,csrf:randomBytes(32).toString('hex'),iat:Date.now(),exp:Date.now()+8*60*60*1000});
export async function getAdmin() {
  let account=await store.get('admin/account',{type:'json'});
  if(!account){
    const hash=process.env.QWEROSY_ADMIN_PASSWORD_HASH||'';
    if(/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash)){
      account={password_hash:hash,created_at:new Date().toISOString(),migrated_from_env:true};
      await store.setJSON('admin/account',account);
    }
  }
  return account;
}
export async function getCards() {
  let cards=await store.get('site/cards',{type:'json'});
  if(!Array.isArray(cards)) {
    const {default:seed}=await import('../data/cards.seed.mjs');
    cards=seed; await store.setJSON('site/cards',cards);
  }
  return cards.filter(c=>c&&typeof c==='object'&&!/minecraft|motd/i.test(`${c.name||''} ${c.description||''} ${c.slug||''}`));
}
export async function appendEvent(event) {
  const key=`audit/events/${Date.now()}-${randomUUID()}`;
  await store.setJSON(key,event);
  const rows=await listAuditEvents();
  for(const row of rows.slice(500)) await store.delete(row._key);
}
export async function listAuditEvents() {
  const result=await store.list({prefix:'audit/events/'});
  const keys=(result?.blobs||[]).map(x=>x.key).sort().reverse();
  const rows=[];
  for(const key of keys.slice(0,550)){
    const value=await store.get(key,{type:'json'});
    if(value&&typeof value==='object')rows.push({...value,_key:key});
  }
  return rows.sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
}
export function clientIp(req) {
  return req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
export async function rateLimit(req,bucket,max,windowMs) {
  const ip=clientIp(req), hash=createHmac('sha256',secret()).update(ip).digest('hex');
  const key=`ratelimit/${bucket}/${hash}`, now=Date.now();
  const rows=(await store.get(key,{type:'json'}))||[];
  const fresh=rows.filter(t=>Number.isFinite(t)&&t>now-windowMs);
  if(fresh.length>=max)return false;
  fresh.push(now); await store.setJSON(key,fresh);
  return true;
}
export function safeText(v,max=255) { return String(v??'').trim().slice(0,max); }

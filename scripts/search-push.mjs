import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const origin = 'https://thomasweek.top/';
const host = new URL(origin).hostname;
const key = 'd756a8e4c13f49b1b08572cc91a63e2f';
const stateFile = '.seo-push-state/state.json';
const day = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const core = ['','preschool.html','kids-english.html','about.html','contact.html','faq.html','parent-guide.html','articles/wuhan-preschool.html','articles/wangjiawan-english.html'].map(x=>origin+x);
const dailyLimit = 9;
const read = f=>fs.readFileSync(f,'utf8');
const hash = s=>crypto.createHash('sha256').update(s).digest('hex');
const normalize = s=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
function fingerprint(html) {
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||html;
  return hash(normalize((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'')+' '+main));
}
function parseSitemap(xml) {
  return [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].trim()))].filter(u=>u.startsWith(origin));
}
const urls = parseSitemap(read('sitemap.xml'));
if (!urls.length) throw Error('No URLs in sitemap.');
const pages = {};
for(const u of urls){
  const relative=decodeURIComponent(new URL(u).pathname.slice(1))||'index.html';
  const file=relative.endsWith('/')?relative+'index.html':relative;
  if(!file.endsWith('.html') || path.isAbsolute(file) || file.split('/').includes('..') || !fs.existsSync(file)) continue;
  pages[u]=fingerprint(read(file));
}
const valid=Object.keys(pages);
fs.mkdirSync(path.dirname(stateFile),{recursive:true});
let state;
try {state=JSON.parse(read(stateFile));}
catch(e){if(e.code!=='ENOENT')throw Error('Invalid cached submission state.');}
if (!state) {
  state={baidu:{},indexnow:{},day:'2026-12-11',dailyCount:9};
  // Nine URLs were manually accepted by Baidu on 2026-12-11.
  for(const u of core) if(pages[u]) state.baidu[u]=pages[u];
}
if(state.day!==day){state.day=day;state.dailyCount=0;}
if(!state.baidu || !state.indexnow) throw Error('Invalid submission state schema.');
const save=()=>fs.writeFileSync(stateFile,JSON.stringify(state,null,2)+'\n');
save();
const fetchSafe=(u,opts={})=>fetch(u,{...opts,redirect:'error',signal:AbortSignal.timeout(20000)});
let problems=0;
const fail=msg=>{console.error(msg);problems++;};
const liveCache=new Map();
function liveMatches(u){
  if(!liveCache.has(u))liveCache.set(u,(async()=>{
    try{
      const response=await fetchSafe(u,{headers:{'Cache-Control':'no-cache'}});
      if(!response.ok || !(response.headers.get('content-type')||'').includes('text/html')) return false;
      return fingerprint(await response.text())===pages[u];
    }catch{return false;}
  })());
  return liveCache.get(u);
}
function prioritize(u){
  const n=core.indexOf(u);
  if(n>=0)return n;
  if(!u.includes('/articles/'))return 50;
  return 100;
}
const sitemapOrder=new Map(valid.map((u,i)=>[u,i]));
const prioritySort=(a,b)=>prioritize(a)-prioritize(b)||sitemapOrder.get(b)-sitemapOrder.get(a);
async function baidu(){
  const raw=(process.env.BAIDU_PUSH_API||'').trim();
  if(!raw){fail('Baidu: BAIDU_PUSH_API repository secret is missing.');return;}
  let endpoint;
  try {
    // Accept either the copied API address, a copied command containing it,
    // or just the token. Never log the secret or request URL.
    const clean=raw.replace(/&amp;/gi,'&').replace(/^\s*["'‘’“”]+|["'‘’“”]+\s*$/g,'').trim();
    const found=clean.match(/https?:\/\/data\.zz\.baidu\.com\/urls\?[^\s"'‘’“”<>]+/i);
    if(found){
      endpoint=new URL(found[0]);
      if(endpoint.hostname!=='data.zz.baidu.com'||endpoint.port||endpoint.pathname!=='/urls'||endpoint.username||endpoint.password)throw Error('address');
      const siteRaw=(endpoint.searchParams.get('site')||'').trim();
      if(!siteRaw)throw Error('site');
      const site=new URL(/^https?:\/\//i.test(siteRaw)?siteRaw:'https://'+siteRaw);
      if(site.hostname!==host||!['https:','http:'].includes(site.protocol))throw Error('site');
    }else if(/^[a-zA-Z0-9_-]{8,128}$/.test(clean)){
      endpoint=new URL('https://data.zz.baidu.com/urls');
      endpoint.searchParams.set('site',origin.slice(0,-1));
      endpoint.searchParams.set('token',clean);
    }else throw Error('format');
    if(!/^[a-zA-Z0-9_-]{8,128}$/.test((endpoint.searchParams.get('token')||'').trim()))throw Error('token');
    endpoint.searchParams.set('token',endpoint.searchParams.get('token').trim());
    endpoint.protocol='https:';
    console.log('Baidu: secret format accepted (credentials not displayed).');
  }catch(e){const reason=['address','site','format','token'].includes(e.message)?e.message:'format';fail('Baidu: invalid secret ('+reason+'). Use the complete API address or token for thomasweek.top.');return;}
  const queue=valid.filter(u=>state.baidu[u]!==pages[u]).sort(prioritySort);
  let accepted=0, inspected=0;
  if(state.dailyCount>=dailyLimit){console.log('Baidu: local daily limit reached; no repeated submission.');return;}
  for(const u of queue){
    if(state.dailyCount>=dailyLimit||inspected>=30)break;
    inspected++;
    if(!await liveMatches(u)){console.log('Baidu: not yet live or content differs; deferred '+u);continue;}
    let response,data;
    try {
      response=await fetchSafe(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:u});
      data=await response.json();
    }catch{fail('Baidu: HTTPS endpoint unavailable or invalid response. No insecure fallback; check connectivity.');break;}
    if(data.message==='over quota'||data.remain===0&&data.success!==1){state.dailyCount=dailyLimit;save();console.log('Baidu: daily quota exhausted.');break;}
    if(!response.ok||data.success!==1){
      fail('Baidu: submission not accepted (HTTP '+response.status+'). Check quota, site and token.');break;
    }
    state.baidu[u]=pages[u]; state.dailyCount++;accepted++;save();
    console.log('Baidu accepted '+u+'; remaining '+(Number.isInteger(data.remain)?data.remain:'unknown'));
    if(data.remain===0){state.dailyCount=dailyLimit;save();break;}
  }
  console.log('Baidu: accepted '+accepted+'; pending '+valid.filter(u=>state.baidu[u]!==pages[u]).length+'.');
}
async function indexnow(){
  const keyLocation=origin+key+'.txt';
  try{
    const res=await fetchSafe(keyLocation);
    if(!res.ok||(await res.text()).trim()!==key){fail('IndexNow: public key not deployed yet. Retry on the next run.');return;}
    const sm=await fetchSafe(origin+'sitemap.xml');
    if(!sm.ok){fail('IndexNow: live sitemap unavailable.');return;}
    const published=new Set(parseSitemap(await sm.text()));
    const candidates=valid.filter(u=>state.indexnow[u]!==pages[u]&&published.has(u)).sort(prioritySort).slice(0,40);
    const live=[];
    for(let i=0;i<candidates.length;i+=8){
      const batch=candidates.slice(i,i+8);
      const matches=await Promise.all(batch.map(liveMatches));
      for(let j=0;j<batch.length;j++)if(matches[j])live.push(batch[j]);
    }
    const deleted=[];
    for(const u of Object.keys(state.indexnow).filter(u=>!pages[u]&&!published.has(u)).slice(0,10)){
      if(!u.startsWith(origin))continue;
      try{const r=await fetchSafe(u);if([404,410].includes(r.status))deleted.push(u);}catch{}
    }
    const batch=[...live,...deleted];
    if(!batch.length){console.log('IndexNow: no verified changes to submit.');return;}
    const res2=await fetchSafe('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,keyLocation,urlList:batch})});
    if(![200,202].includes(res2.status)){fail('IndexNow: HTTP '+res2.status+'; changes remain pending.');return;}
    for(const u of live)state.indexnow[u]=pages[u];
    for(const u of deleted)delete state.indexnow[u];
    save();
    console.log('IndexNow: '+batch.length+' URLs accepted (HTTP '+res2.status+'); '+valid.filter(u=>state.indexnow[u]!==pages[u]).length+' pending.');
  }catch{fail('IndexNow: network or API response error. Changes remain pending.');}
}
await Promise.all([baidu(),indexnow()]);
save();
if(problems)process.exitCode=1;

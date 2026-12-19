// Build the Chip In Quizzes custom domain Worker from the reviewed Pages bundle.
// Run from the QuizPro root with Node 24. Use an output directory outside the repo.
// node cloudflare/build.mjs /tmp/quiz-release
// cd /tmp/quiz-release && node --check app.mjs && node test.mjs
// Deploy worker.mjs as the ES module entrypoint of chipin-quizzes-frontend with
// D1 binding DB = chipin-quizzes, compatibility_date 2026-10-30. Bump version
// for each deployment. The GitHub Pages build is independent. If the Vite
// output changes, review the anchors and retest host, live and join flows.
// Do not import the GitHub seed over the active D1 library. Schema is additive.
// Host credentials are random 144-bit secrets. Only their digests belong in D1.
// Store the independent read-only merch key in the private downloads bucket.
import { readFileSync,writeFileSync,mkdirSync,copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const out=process.argv[2];
if(!out)throw Error('Specify build directory');
const version="20261219.3";
const read=f=>readFileSync(f,'utf8');
const base=read('assets/index.dev-BrPCxEjM.js');
if(createHash('sha256').update(base).digest('hex')!=='a076b7e68b31876a107d73c9f6a43362a8f7897624d8dc502674628a7c8be6fb')throw Error('Review new Vite bundle');
function build(base,index,css,manifest,hook,style,api,version){
 function change(s,a,b){if(s.split(a).length!==2)throw Error('Check release anchor '+a);return s.replace(a,()=>b)}
 function splice(s,a,b,value){const start=s.indexOf(a),end=s.indexOf(b,start+1);if(start<0||end<0)throw Error('Review changed app bundle');return s.slice(0,start)+value+s.slice(end)}
 let js=splice(base,'const Qc="ChipButt"','function cs(','');
 js=splice(js,'function ap(l){var u,o,c;return!!','const Hr=',hook+'\n');
 js=splice(js,'const ov="https://github.com/settings','function fv(','');
 js=change(js,'Q.useState("Quizzes"),y=J0','Q.useState(l.live?.sessionActive?"Live Quiz":"Quizzes"),y=J0');
 js=change(js,'a.jsx("div",{className:"shared-library-loading",children:"Loading your shared quizzes from GitHub…"})','null');
 js=change(js,'className:"team-question-text"','className:"team-question-text"+(String(k.text||"").length>92?" ci-long":"")');
 js=change(js,'return JSON.stringify(f)===JSON.stringify(m)?f:m','return window.quizBusy||f.live?.sessionActive||JSON.stringify(f)===JSON.stringify(m)?f:{...m,quizzes:f.quizzes,media:f.media,roundLibrary:f.roundLibrary,selectedQuizId:f.selectedQuizId}');
 js=change(js,'function j1(){try{const l=window.localStorage.getItem(Hr);','function j1(){try{const l=window.localStorage.getItem(Hr);if(l&&!localStorage.getItem("ci-v1")){try{localStorage.setItem("ci-pre-upgrade",l);localStorage.setItem("ci-v1","1")}catch{}}');
 js=change(js,'p=b1(l,u);return a.jsx(Vv,','p=b1(l,u);if(!p.remoteLoaded&&!l.live?.sessionActive)return a.jsx("main",{className:"ci-gate",children:a.jsx(dv,{library:p})});return a.jsx(Vv,');
 let html=index.replace('/QuizPro/manifest.webmanifest','/manifest.webmanifest').replace(/\/QuizPro\/assets\/index[^"]+\.js/,'/app.js?v='+version).replace(/\/QuizPro\/assets\/index[^"]+\.css/,'/style.css?v='+version).replace('if (/^#','if (window.quizBusy || window.quizLive) return false;\n        if (/^#').replace('available = true;','if (safeToReload() && !document.hidden && !document.querySelector("input:focus,textarea:focus,[contenteditable]:focus") && Date.now()-lastInput>15000 && window.quizBusy===false) { location.reload(); return; }\n            available = true;').replace('let checking = false;', 'let lastInput=Date.now(); for(const event of ["input","pointerdown","keydown"])addEventListener(event,()=>lastInput=Date.now()); let checking = false;').replace('Finish the live quiz before updating the app.','Finish the live quiz and save any edits before updating.').replace('picture-editor-image-box-resize-2026-09-24',version);
 const styles=css+'\n'+style+'\n.ci-gate{display:grid;place-items:center;min-height:100dvh;background:#edf4f2;padding:18px;box-sizing:border-box}.ci-gate .ci-sync{width:min(100%,380px);padding:26px;box-sizing:border-box;box-shadow:0 12px 35px #13352813}.ci-gate form>*{width:100%;box-sizing:border-box}.ci-gate strong{font-size:24px;letter-spacing:-.6px;margin-bottom:8px}';
 const worker=Object.entries({html,bundle:js,styles,manifest}).map(([k,v])=>'const '+k+'='+JSON.stringify(v)+';').join('\n')+'\n'+api;
 return {worker,js,html};
}
const hook=[ciHistory,ciVideo,'let ciDb;',ciDraft,ciDownload,b1,dv].map(fn=>fn.toString()).join('\n');
function ciHistory(source){
const normalize = (value) => String(value ?? "").normalize("NFKD").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
const byQuestion = new Map();
function add(question, quiz, round) {
  const text = String(question?.text ?? "").trim();
  if (!text) return;
  const promptKey = normalize(text);
  if (!promptKey) return;
  const answer = String(question?.answer ?? "").trim();
  // Performer picture rounds intentionally reuse one prompt; each performer is a distinct clue set.
  const key = ['guess the performer','which country is represented by these christmas traditions'].includes(promptKey) && answer ? promptKey + '\u0000' + normalize(answer.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) : promptKey;
  const occurrence = { quiz, round };
  if (!byQuestion.has(key)) byQuestion.set(key, { question: text, answer, occurrences: [] });
  const row = byQuestion.get(key);
  if (!row.answer && answer) row.answer = answer;
  if (!row.occurrences.some((x) => x.quiz === quiz && x.round === round)) row.occurrences.push(occurrence);
}
for (const quiz of source.quizzes ?? []) {
  for (const round of quiz.rounds ?? []) {
    for (const question of round.questions ?? []) add(question, quiz.title ?? "", round.title ?? "");
  }
}
for (const round of source.roundLibrary ?? []) {
  for (const question of round.questions ?? []) add(question, "[Saved round]", round.title ?? "");
}
const questions = [...byQuestion.values()].sort((a, b) => normalize(a.question).localeCompare(normalize(b.question)));
const history = {
  schema: 1,
  sourceUpdatedAt: source.updatedAt ?? null,
  distinctQuestions: questions.length,
  note: "Exact and punctuation-normalised question history; Guess the Performer and Christmas Around the World picture questions are distinguished by their answers. A human/semantic check is still required for rewordings that test the same fact.",
  questions
};

return history;
}
function ciVideo(source){
 const origin='https://chipbutt.github.io', child=window.open(origin+'/ToolBox/social-post-maker/quiz-video/#chipin-quizzes','_blank');
 if(!child){alert('Allow pop-ups to open Video Maker.');return}
 const receive=e=>{
  if(e.origin!==origin||e.source!==child||e.data?.type!=='ci-video-ready')return;
  window.removeEventListener('message',receive);
  child.postMessage({type:'ci-question-index',history:ciHistory(source)},origin);
 };
 window.addEventListener('message',receive);
 setTimeout(()=>window.removeEventListener('message',receive),60000);
}

async function ciDraft(mode,key,value){
 if(!ciDb)ciDb=new Promise((resolve,reject)=>{
  const open=indexedDB.open('chipin-quiz-drafts',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('drafts');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
 });
 const db=await ciDb;
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('drafts',mode==='put'||mode==='delete'?'readwrite':'readonly'),store=tx.objectStore('drafts');
  const op=mode==='put'?store.put(value,key):mode==='delete'?store.delete(key):mode==='keys'?store.getAllKeys():store.get(key);
  tx.oncomplete=()=>resolve(op.result);tx.onabort=()=>reject(tx.error)
 });
}
function ciDownload(text){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));link.download='Chip-In-Quizzes-local.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
function b1(state,update){
 const ref=Q.useRef({}),s=ref.current;
 const [status,set]=Q.useState('Checking login…'),[user,setUser]=Q.useState(false);
 const [drafts,setDrafts]=Q.useState([]);
 if(!s.localKey)s.localKey=Date.now()+'-'+crypto.randomUUID();
 Q.useEffect(()=>{if(user)ciDraft('keys').then(keys=>setDrafts(keys.filter(k=>k!==s.localKey))).catch(()=>{})},[user]);
 const fp=Q.useMemo(()=>Ea(state),[state.quizzes,state.roundLibrary,state.media]);
 s.state=state;s.fp=fp;
 window.quizLive=!!state.live?.sessionActive;
 const dirty=!!s.base&&fp!==s.base;
 window.quizBusy=dirty||!!s.saving||!!s.loading;
 const call=(route,method='GET',body,rev)=>fetch('/api/'+route,{method,body,cache:'no-store',headers:{'Content-Type':'application/json','X-Quiz-App':'1','X-Quiz-Version':rev||''}});
 const apply=(d,rev)=>{
   if(s.conflict||s.base&&s.fp!==s.base)ciDraft('delete',s.localKey).catch(()=>{});
   s.rev=rev;s.base=Ea(d);s.fp=s.base;s.conflict=false;
   update(old=>({...old,quizzes:d.quizzes,roundLibrary:d.roundLibrary,media:d.media,selectedQuizId:d.quizzes.some(q=>q.id===old.selectedQuizId)?old.selectedQuizId:d.quizzes[0]?.id||''}));
   set('Synced');
 };
 async function refresh(force=false){
  if(s.loading||s.saving||(!force&&s.base&&s.fp!==s.base)||s.state.live?.sessionActive&&s.base)return;
  s.loading=true;window.quizBusy=true;
  try{
   const r=await call('library','GET',undefined,force?'':s.rev);
   if(r.status===401){setUser(false);set('Sign in to your quiz library');return}
   if(r.status===304){setUser(true);return}
   if(!r.ok)throw Error();
   const d=await r.json(),rev=r.headers.get('X-Quiz-Version');
   if(!rev||!d.quizzes?.length)throw Error();
   if(s.base&&(s.state.live?.sessionActive||(!force&&s.fp!==s.base)))return;
   if(s.state.live?.sessionActive&&s.state.quizzes.length){
    if(Ea(Ac(d))!==Ea(Ac(s.state))){set('Finish this live session before syncing');return}
   }
   apply(d,rev);setUser(true);
  }catch{set('Cannot reach the library. Retry when online.')}
  finally{s.loading=false;window.quizBusy=!!s.base&&s.fp!==s.base||!!s.saving}
 }
 async function save(){
  if(s.loading||s.saving||!s.base||s.fp===s.base||s.conflict||!user)return;
  const before=s.fp;
  s.saving=true;window.quizBusy=true;set('Saving…');
  try{
   const r=await call('library','PUT',JSON.stringify({...cs(s.state),updatedAt:new Date().toISOString()}),s.rev);
   if(r.status===409){s.conflict=true;set('Another device saved changes. Download your edits before reloading.');return}
   if(r.status===401){setUser(false);set('Sign in again to save your changes');return}
   if(r.status===413||r.status===422){set('Cannot save this library. Download a copy and check its size and quiz count.');return}
   if(!r.ok)throw Error();
   s.rev=(await r.json()).rev;s.base=before;if(before===s.fp)ciDraft('delete',s.localKey).catch(()=>{});
   set(before===s.fp?'Saved':'Saving latest changes…');
  }catch{set('Unsaved • retry when online')}
  finally{s.saving=false;window.quizBusy=s.fp!==s.base;if(s.fp!==before&&!s.conflict)setTimeout(()=>s.save(),900)}
 }
 s.save=save;
 s.poll=()=>{if(!document.hidden){if(s.base&&s.fp!==s.base){if(user)s.save()}else if(user||!s.base)refresh()}};
 Q.useEffect(()=>{
  const tick=()=>s.poll(),warn=e=>{if(s.saving||s.base&&s.fp!==s.base){e.preventDefault();e.returnValue=''}};
  try{localStorage.removeItem('quizpro-github-write-token-v1')}catch{}
  refresh();let t=setInterval(tick,20000);
  addEventListener('focus',tick);addEventListener('online',tick);addEventListener('beforeunload',warn);document.addEventListener('visibilitychange',tick);
  return()=>{clearInterval(t);removeEventListener('focus',tick);removeEventListener('online',tick);removeEventListener('beforeunload',warn);document.removeEventListener('visibilitychange',tick)}
 },[]);
 Q.useEffect(()=>{if(user&&dirty){ciDraft('put',s.localKey,'{"schema":2,'+fp.slice(1)).catch(()=>set('Local backup unavailable • keep open until saved'))}else if(user&&!dirty){ciDraft('delete',s.localKey).catch(()=>{})}
 if(user&&dirty&&!s.conflict){set('Unsaved edits');const t=setTimeout(()=>s.save(),1400);return()=>clearTimeout(t)}},[fp,user,dirty]);
 Q.useEffect(()=>{if(!state.live?.sessionActive&&s.wasLive)s.poll();s.wasLive=state.live?.sessionActive},[state.live?.sessionActive]);
 return {drafts,async recover(key){
  const text=await ciDraft('get',key);if(text)ciDownload(text);else setDrafts(ds=>ds.filter(k=>k!==key))
 },async discard(key){if(!confirm('Remove this device backup? The online copy will stay unchanged.'))return;await ciDraft('delete',key);setDrafts(ds=>ds.filter(k=>k!==key))},status,dirty,user,remoteLoaded:user&&!!s.base,conflict:s.conflict,count:state.quizzes.length,save,
 video:()=>ciVideo(cs(s.state)),async login(e){
  e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));set('Signing in…');
  try{const r=await call('login','POST',JSON.stringify(values));if(!r.ok){set(r.status===401?'Check your username and password':'Sign-in unavailable');return}
  if(s.base&&s.fp!==s.base){setUser(true);set('Signed in')}else await refresh()}catch{set('Unable to connect')}
 },
 async logout(){if(window.quizBusy||window.quizLive)return;try{const r=await call('logout','POST','{}');if(r.ok||r.status===401){localStorage.removeItem(Hr);location.reload()}else set('Sign out failed')}catch{set('Sign out failed')}},
 reload(){if(!dirty||confirm('Discard local edits and load the latest saved copy?'))refresh(true)},
 download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cs(s.state))],{type:'application/json'}));a.download='Chip-In-Quizzes-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
 };
}
function dv({library:l}){
 const h=Q.createElement,btn=(text,onClick,disabled=false)=>h('button',{type:'button',onClick,disabled},text);
 return h('div',{className:'ci-sync'},
  !l.user?h('form',{onSubmit:l.login},h('strong',null,'Chip In Quizzes'),h('input',{name:'name',autoComplete:'username',placeholder:'Username','aria-label':'Username',required:true}),h('input',{type:'password',name:'password',autoComplete:'current-password',placeholder:'Password','aria-label':'Password',required:true}),h('button',{type:'submit'},'Sign in')):h('strong',null,'Chip · '+l.count+' quizzes'),
  h('span',{role:'status'},l.status),
  l.user&&l.drafts.map(k=>h('div',{key:k},btn('Download unsynced copy · '+new Date(Number(k.split('-')[0])).toLocaleString('en-GB'),()=>l.recover(k)),btn('Remove backup',()=>l.discard(k)))),
  l.dirty&&btn('Download edits',l.download),
  l.dirty&&!l.conflict&&l.user&&btn('Save now',l.save),
  (l.conflict||l.status.includes('Retry'))&&btn('Reload library',l.reload),
  l.user&&btn('Video Maker',l.video,l.dirty),l.user&&btn('Sign out',l.logout,l.dirty||window.quizLive)
 );
}
const style=".ci-sync,.ci-sync form{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.ci-sync{margin:12px 0;background:white;border:1px solid #d4e3df;border-radius:14px;color:#163333;padding:16px;font:500 14px system-ui}.ci-sync form{width:100%}.ci-sync strong{margin-right:auto}.ci-sync input,.ci-sync button{padding:11px 14px;font:inherit;border:1px solid #bccdce;border-radius:10px;min-width:0;max-width:100%;background:#fff;color:#193b3d}.ci-sync button{cursor:pointer}.ci-sync button:disabled{opacity:.5}.ci-sync form button{background:#14634e;color:white;font-weight:700}.ci-sync input{font-size:16px;width:180px}\n@media(max-width:720px){.ci-sync form>*{width:100%!important}.ci-sync input{box-sizing:border-box}body .live-team-page .team-question-stage .team-question-core .team-media-frame.live-team-image img{object-fit:contain!important;object-position:center!important}body .live-team-page .team-question-stage .team-question-core .team-question-text{overflow-wrap:anywhere!important;line-height:1.22!important}body .live-team-page .team-question-stage .team-question-core .team-question-text.ci-long{font-size:clamp(16px,4.6vw,21px)!important;max-height:27dvh!important;overflow:auto!important}body .live-team-page input,body .live-team-page textarea{font-size:16px!important}}";
const api="const origin='https://chipinquizzes.chipinworks.co.uk';\nconst response=(data,status=200,headers={})=>new Response(data,{status,headers:{'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...headers}});\nconst digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');\nconst cookie=(s,age)=>({'Set-Cookie':'__Host-quiz='+s+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age});\nasync function api(r,db,ctx,path){\n const method=r.method,read=method==='GET';\n if(!read && (r.headers.get('Origin')!==origin||r.headers.get('X-Quiz-App')!=='1'))return response(null,403);\n const sql=(s,...p)=>p.length?db.prepare(s).bind(...p):db.prepare(s);\n if(path==='/api/login'&&method==='POST'){\n  if(Number(r.headers.get('Content-Length'))>1024)return response(null,413);\n  const {name,password}=await r.json();\n  if(typeof password!=='string'||password.length>128||!await sql(\"SELECT 1 FROM editors WHERE name=? AND digest=?\",String(name).trim().toLowerCase(),await digest(password)).first())return response(null,401);\n  const token=crypto.randomUUID()+crypto.randomUUID();\n  await db.batch([sql(\"DELETE FROM sessions WHERE expires<=unixepoch()\"),sql(\"INSERT INTO sessions VALUES(?,?,unixepoch()+2592000)\",await digest(token),'chip')]);\n  return response('{}',200,cookie(token,2592000));\n }\n const token=(r.headers.get('Cookie')||'').match(/(?:^|; *)__Host-quiz=([a-f0-9-]{72})(?:;|$)/)?.[1];\n const intake=read&&path==='/api/merch/library'&&r.headers.get('Authorization')?.match(/^Bearer ([0-9a-f-]{72})$/)?.[1];\n if(intake){if(!await sql(\"SELECT 1 FROM library_readers WHERE service='merch-intake' AND digest=?\",await digest(intake)).first())return response(null,401);path='/api/library'}else if(!token)return response(null,401);\n const key=await digest(token||'');\n if(path==='/api/logout'&&method==='POST'){\n  await sql(\"DELETE FROM sessions WHERE digest=?\",key).run();return response('{}',200,cookie('',0));\n }\n if(!intake&&!await sql(\"SELECT 1 FROM sessions WHERE digest=? AND expires>unixepoch()\",key).first())return response(null,401);\n if(path!=='/api/library')return response(null,404);\n const head=await sql(\"SELECT rev,parts FROM library_versions ORDER BY seq DESC LIMIT 1\").first();\n if(!head)return response(null,503);\n if(read){\n  if(r.headers.get('X-Quiz-Version')===head.rev)return response(null,304);\n  const {results}=await sql(\"SELECT content FROM library_parts WHERE rev=? ORDER BY part\",head.rev).all();\n  if(results.length!==head.parts)return response(null,503);\n  return response(results.map(x=>x.content).join(''),200,{'X-Quiz-Version':head.rev});\n }\n if(method!=='PUT')return response(null,405);\n if(r.headers.get('X-Quiz-Version')!==head.rev)return response(null,409);\n if(Number(r.headers.get('content-length')||Infinity)>12582912)return response(null,413);\n const body=await r.text(),data=JSON.parse(body);\n if(data.schema!==2||!Array.isArray(data.quizzes)||!data.quizzes.length||!Array.isArray(data.roundLibrary)||!Array.isArray(data.media))return response(null,422);\n const rev=crypto.randomUUID(),batch=[];\n for(let i=0;i<body.length;){\n  let end=Math.min(body.length,i+400000);\n  if(/[\\uD800-\\uDBFF]/.test(body[end-1]))end--;\n  batch.push(sql('INSERT INTO library_parts(rev,part,content) VALUES(?,?,?)',rev,batch.length,body.slice(i,end)));i=end;\n }\n batch.push(sql(\"INSERT INTO library_versions(rev,parent,parts) VALUES(?,?,?)\",rev,head.rev,batch.length));\n try{await db.batch(batch)}catch(e){\n  if(await sql('SELECT 1 FROM library_versions WHERE parent=?',head.rev).first())return response(null,409);throw e;\n }\n ctx.waitUntil(sql(\"DELETE FROM library_parts WHERE rev IN (SELECT rev FROM library_versions WHERE seq>1 ORDER BY seq DESC LIMIT -1 OFFSET 6)\").run());\n return response(JSON.stringify({rev}));\n}\nexport default {async fetch(request,env,ctx){\n const u=new URL(request.url),p=u.pathname;\n if(u.origin!==origin)return response(null,404);\n if(p.startsWith('/api/')){\n  try{return await api(request,env.DB,ctx,p)}catch(e){return response(null,e instanceof SyntaxError?400:503)}\n }\n if(!['GET','HEAD'].includes(request.method))return response(null,405);\n const asset=(data,type)=>response(request.method==='HEAD'?null:data,200,{'Content-Type':type+'; charset=utf-8'});\n if(['/','/index.html','/QuizPro/','/QuizPro/index.html','/QuizPro'].includes(p))return asset(html,'text/html');\n if(p==='/app.js')return asset(bundle,'application/javascript');\n if(p==='/style.css')return asset(styles,'text/css');\n if(p.endsWith('/manifest.webmanifest'))return asset(manifest,'application/manifest+json');\n const url=new URL('https://chipbutt.github.io');\n url.pathname=p.startsWith('/QuizPro/')?p:'/QuizPro'+p;url.search=u.search;\n return fetch(url,{method:request.method,redirect:'follow'});\n}};";
const release=build(base,read('index.html'),read('assets/index-BR5PlOhj.css'),read('manifest.webmanifest'),hook,style,api,version);
mkdirSync(out,{recursive:true});
for(const [name,data] of Object.entries({'app.mjs':release.js,'worker.mjs':release.worker,'schema.sql':"CREATE TABLE IF NOT EXISTS library_parts (rev TEXT NOT NULL, part INTEGER NOT NULL, content TEXT NOT NULL, created INTEGER DEFAULT (unixepoch()),PRIMARY KEY(rev,part));\nCREATE TABLE IF NOT EXISTS library_versions (seq INTEGER PRIMARY KEY AUTOINCREMENT, rev TEXT UNIQUE NOT NULL, parent TEXT UNIQUE NOT NULL, parts INTEGER NOT NULL, created INTEGER DEFAULT (unixepoch()));\nCREATE TABLE IF NOT EXISTS editors (name TEXT PRIMARY KEY, digest TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL);\nCREATE TABLE IF NOT EXISTS library_readers (service TEXT PRIMARY KEY,digest TEXT NOT NULL);",'test.mjs':"import {DatabaseSync} from 'node:sqlite';\nimport assert from 'node:assert/strict';\nimport {readFileSync} from 'node:fs';\nimport worker from './worker.mjs';\nconst db=new DatabaseSync(':memory:');db.exec(readFileSync('schema.sql','utf8'));\nconst DB={prepare(s){let p=[];let st=db.prepare(s);return {bind(...v){p=v;return this},first(){return st.get(...p)},all(){return {results:st.all(...p)}},run(){return st.run(...p)}}},batch(a){db.exec('BEGIN');try{a.forEach(s=>s.run());db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}};\nconst origin='https://chipinquizzes.chipinworks.co.uk',ctx={waitUntil(){}};\nconst call=(path,method='GET',body,cookie='',rev='',site=origin)=>worker.fetch(new Request(origin+path,{method,body,headers:{Origin:site,Cookie:cookie,'X-Quiz-Version':rev,'X-Quiz-App':'1','Content-Length':String(Buffer.byteLength(body||''))}}),{DB},ctx);\nlet data=readFileSync('library.json','utf8');\ndb.prepare(\"insert into library_versions(rev,parent,parts) values('v1','init',1)\").run();\ndb.prepare(\"insert into library_parts(rev,part,content) values('v1',0,?)\").run(data);\nconst password=crypto.randomUUID();\ndb.prepare(\"insert into editors values('chip',?)\").run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password))).toString('hex'));\ndb.prepare(\"insert into library_readers values('merch-intake',?)\").run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password+password))).toString('hex'));\nconst reader=async(path,method)=>worker.fetch(new Request(origin+path,{method,headers:{Authorization:'Bearer '+password+password,Origin:origin,'X-Quiz-App':'1'}}),{DB},ctx);\nassert.equal(await (await reader('/api/merch/library','GET')).text(),data);\nassert.equal((await reader('/api/merch/library','PUT')).status,401);\nassert.equal((await reader('/api/library','GET')).status,401);\nconst login=async pass=>(await call('/api/login','POST',JSON.stringify({name:'Chip',password:pass})));\nassert.equal((await login('wrong')).status,401);\nassert.equal((await call('/api/library')).status,401);\nconst a=(await login(password)).headers.get('set-cookie').split(';')[0],b=(await login(password)).headers.get('set-cookie').split(';')[0];\nassert.notEqual(a,b);\nassert.equal(await (await call('/api/library','GET',undefined,a)).text(),data);\nassert.equal((await call('/api/library','GET',undefined,b,'v1')).status,304);\nassert.equal((await call('/api/library','PUT',data,a,'v1','https://other.example')).status,403);\nconst edit=JSON.parse(data);edit.quizzes[0].title='Phone test 🎄';data=JSON.stringify(edit);\nconst first=await call('/api/library','PUT',data,a,'v1');assert.equal(first.status,200);\nassert.equal((await call('/api/library','PUT',data,b,'v1')).status,409);\nassert.equal(await (await call('/api/library','GET',undefined,b)).text(),data);\nassert.equal((await call('/api/logout','POST','{}',a)).status,200);\nassert.equal((await call('/api/library','GET',undefined,a)).status,401);\ndb.exec('update sessions set expires=0');assert.equal((await call('/api/library','GET',undefined,b)).status,401);\nconsole.log('Two sessions, full library roundtrip, update detection, stale write rejection, origin, logout and expiry passed');"}))writeFileSync(join(out,name),data);
copyFileSync('data/quiz-library.json',join(out,'library.json'));

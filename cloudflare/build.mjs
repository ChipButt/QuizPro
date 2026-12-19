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
const version="20261219.9";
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
 let html=index.replace('/QuizPro/manifest.webmanifest','/manifest.webmanifest').replace(/\/QuizPro\/assets\/index[^"]+\.js/,'/app.js?v='+version).replace(/\/QuizPro\/assets\/index[^"]+\.css/,'/style.css?v='+version).replace('if (/^#','if (document.querySelector("dialog[open]") || window.quizBusy || window.quizLive) return false;\n        if (/^#').replace('available = true;','if (safeToReload() && !document.hidden && !document.querySelector("input:focus,textarea:focus,[contenteditable]:focus") && Date.now()-lastInput>15000 && window.quizBusy===false) { location.reload(); return; }\n            available = true;').replace('let checking = false;', 'let lastInput=Date.now(); for(const event of ["input","pointerdown","keydown"])addEventListener(event,()=>lastInput=Date.now()); let checking = false;').replace('Finish the live quiz before updating the app.','Finish the live quiz and save any edits before updating.').replace('picture-editor-image-box-resize-2026-09-24',version);
 js=change(js,'a.jsxs("button",{type:"button",className:"host-manage-teams-button",onClick:T,children:[a.jsx(vc,{size:16}),a.jsx("span",{children:"Manage Teams"}),a.jsx("b",{children:l.teams.length})]})','a.jsxs("div",{className:"ci-team-tools",children:[a.jsxs("button",{type:"button",className:"host-manage-teams-button",onClick:T,children:[a.jsx(vc,{size:16}),a.jsx("span",{children:"Manage Teams"}),a.jsx("b",{children:l.teams.length})]}),!W&&Dt.length>0?a.jsx("button",{type:"button",className:"ci-quick",onClick:()=>document.querySelector("dialog.ci-full")?.showModal(),children:"Team answers ↗"}):null]})');
 js=splice(js,'Dt.length?a.jsxs("section",{className:"host-answer-matrix-section"',':a.jsx("div",{className:"host-answer-matrix-empty"', 'Dt.length?a.jsx(ciBoard,{state:l,asked:Dt,round:K,review:z,live:w,mark:_e,select:b,timer:a.jsx("button",{type:"button",disabled:Ke||!y||l.live.teamScreen==="tie_breaker",onClick:l.live.timerActive?Re:we,children:l.live.timerActive?U+"s · Stop":"Start timer"})})');
 js=change(js,'function Qv({state:l,updateState:u})','function Qv({state:l,updateState:u,library:ciLib})');
 js=change(js,'a.jsx(dv,{library:o}),o.remoteLoaded?a.jsxs(a.Fragment,{children:[a.jsx(rv,{updateState:u}),a.jsx(Qv,{...f})]}):null','o.remoteLoaded?a.jsx(Qv,{...f,library:o}):a.jsx(dv,{library:o})');
 js=change(js,'a.jsxs("div",{className:"simple-page-heading",children:[a.jsxs("div",{children:[a.jsx("h1",{children:"Quizzes"}),a.jsx("p",{children:"Build and store quizzes in rounds."})]}),a.jsxs("button",{className:"primary-button",onClick:Z,children:[a.jsx(Aa,{size:16})," New quiz"]})]})','a.jsx(ciQuizHeader,{library:ciLib,create:Z,update:u})');
 js=change(js,"a.jsx(\"input\",{type:\"number\",min:\"1\",max:\"30\",value:me,onChange:O=>H(Number(O.target.value)||1)})","a.jsx(ciCountField,{value:me,setDraft:H})");
 js=change(js,"const O=Q0({table:k,players:me})","if(!ciCountValid(me))return;const O=Q0({table:k,players:Number(me)})");
 js=change(js,"onClick:fe,children:[a.jsx(Aa,{size:15}),\" Add team\"]","onClick:fe,disabled:!ciCountValid(me),children:[a.jsx(Aa,{size:15}),\" Add team\"]");
 js=change(js,"a.jsx(\"input\",{type:\"number\",min:\"1\",max:\"30\",value:yt.players??1,onChange:O=>ze(yt.id,{players:Math.max(1,Number(O.target.value)||1)})})","a.jsx(ciCountField,{value:yt.players??1,save:count=>ze(yt.id,{players:count})},yt.id)");
 js=change(js,"a.jsx(\"input\",{type:\"number\",min:\"1\",max:\"30\",value:C,onChange:ve=>Z(Math.max(1,Number(ve.target.value)||1))})","a.jsx(ciCountField,{value:C,setDraft:Z})");
 js=change(js,"ee(\"add-preview-team\",{table:j,players:C})","if(!ciCountValid(C))return;ee(\"add-preview-team\",{table:j,players:Number(C)})");
 js=change(js,"onClick:de,children:[a.jsx(Aa,{size:14}),\" Add Team\"]","onClick:de,disabled:!ciCountValid(C),children:[a.jsx(Aa,{size:14}),\" Add Team\"]");
 js=change(js,"a.jsx(\"input\",{type:\"number\",min:\"1\",max:\"30\",value:q.players||1,onChange:ve=>ee(\"update-preview-team\",{teamId:q.id,patch:{players:Math.max(1,Number(ve.target.value)||1)}})})","a.jsx(ciCountField,{value:q.players||1,save:count=>ee(\"update-preview-team\",{teamId:q.id,patch:{players:count}})},q.id)");
 const styles=css+'\n'+style+'\n.ci-gate{display:grid;place-items:center;min-height:100dvh;background:#edf4f2;padding:18px;box-sizing:border-box}.ci-gate .ci-sync{width:min(100%,380px);padding:26px;box-sizing:border-box;box-shadow:0 12px 35px #13352813}.ci-gate form>*{width:100%;box-sizing:border-box}.ci-gate strong{font-size:24px;letter-spacing:-.6px;margin-bottom:8px}';
 const worker=Object.entries({html,bundle:js,styles,manifest}).map(([k,v])=>'const '+k+'='+JSON.stringify(v)+';').join('\n')+'\n'+api;
 return {worker,js,html};
}
function ciBoard({state,asked,round,review,live,mark,select,timer}){
 const h=Q.createElement,dialog=Q.useRef(null);
 const question=asked.find(x=>x.id===review?.id)||asked.find(x=>x.id===live?.id)||asked[asked.length-1];
 const index=asked.indexOf(question), number=q=>round.questions.findIndex(x=>x.id===q.id)+1;
 const answers=state.answers?.[question.id]||{},teams=state.teams;
 const total=teams.filter(t=>answers[t.id]?.text?.trim?.()).length;
 const step=(i,label,symbol)=>h('button',{type:'button','aria-label':label,disabled:!asked[i],onClick:()=>select(number(asked[i])-1)},symbol);
 const [single,setSingle]=Q.useState(false);
 function content(full){
 if(!single)return h(ciOverview,{state,round,asked,live,mark,full,timer,open:()=>full?dialog.current.close():dialog.current.showModal(),focus:()=>setSingle(true)});
 return h('div',{className:'ci-board'},
  h('div',{className:'ci-controls'},
   step(index-1,'Previous asked question','‹'),
   h('select',{'aria-label':'Review answers for question',value:index,onChange:e=>select(number(asked[Number(e.target.value)])-1)},asked.map((q,i)=>h('option',{key:q.id,value:i},'Q'+number(q)+(q.id===live?.id?' · Live':'')))),
   step(index+1,'Next asked question','›'),
   h('b',null,total+'/'+teams.length),
   h('button',{type:'button',className:'ci-expand',onClick:()=>full?dialog.current.close():dialog.current.showModal()},full?'Close':'Full screen')),
  h('button',{type:'button',className:'ci-all-back',onClick:()=>setSingle(false)},'All answers'),h('div',{className:'ci-key'},h('strong',null,question.answer||'Media answer'),full&&timer),
  full&&h('details',{key:question.id},h('summary',null,'Question '+number(question)+' · '+round.title),h('p',null,question.text),question.answerImage&&h('img',{src:question.answerImage,alt:'Answer'})),
  h('div',{className:'ci-list',key:'answers-'+question.id},teams.length?teams.map(team=>{
   const answer=answers[team.id],name=team.name||'Table '+team.table,max=Number(question.points??1);
   return h('div',{key:team.id,className:'ci-row '+(answer?.status||'waiting')},
    h('span',{className:'ci-name'},team.table&&h('b',null,team.table),name),
    h('span',{className:'ci-text'},answer?.text||'Waiting…'),
    h('div',{className:'ci-marks'},[['incorrect','0',0],['half','½',max/2],['correct','✓',max]].map(([status,label,value])=>
     h('button',{key:status,type:'button',disabled:!answer,'aria-label':name+' · '+value+(value===1?' point':' points'),'aria-pressed':answer?.status===status,className:status,onClick:()=>mark(question.id,team.id,value)},label))))
  }):h('p',null,'Waiting for teams…'))
 )
 }
 return h(Q.Fragment,null,content(false),h('dialog',{className:'ci-full',ref:dialog,'aria-label':'Team answers'},content(true)))
}
function ciQuizHeader({library:l,create,update}){
 const [open,toggle]=Q.useState(false),h=Q.createElement;
 const warn=l.dirty||l.conflict||l.drafts.length||!['Saved','Synced'].includes(l.status);
 return h('section',{className:'ci-library-head'},
  h('div',{className:'ci-heading'},
   h('h1',null,'Quizzes'),
   h('button',{type:'button','aria-expanded':open,'aria-controls':'ci-tools',onClick:()=>toggle(!open)},'Tools ',open?'▴':'▾'),
   h('button',{type:'button',className:'ci-create',onClick:create},'+ New quiz')),
  !open&&!!warn&&h('button',{className:'ci-alert',type:'button',onClick:()=>toggle(true)},h('span',{role:'status'},l.drafts.length&&!l.dirty&&['Saved','Synced'].includes(l.status)?'Unsynced backup available':l.status),' ›'),
  h('div',{id:'ci-tools',hidden:!open},h(rv,{updateState:update}),h(dv,{library:l}))
 )
}
function ciOverview({state,round,asked,live,mark,full,open,focus,timer}){
 const h=Q.createElement,[picked,pick]=Q.useState(null);
 const teams=state.teams,qs=asked.map(q=>({q,num:round.questions.findIndex(x=>x.id===q.id)+1}));
 const action=(label,onClick)=>h('button',{type:'button',onClick},label);
 const selectedTeam=teams.find(t=>t.id===picked?.team),selectedQuestion=asked.find(q=>q.id===picked?.q);
 const selectedAnswer=state.answers?.[picked?.q]?.[picked?.team];
 return h('section',{className:'ci-overview'+(full?' expanded':''),'aria-label':'Round answers'},
  h('div',{className:'ci-round-bar'},h('strong',null,round.title||'Round'),h('span',null,teams.length+' teams'),action('One question',focus),action(full?'Close':'Full screen',open)),
  full&&timer,
  h('div',{className:'ci-matrix-scroll',style:{overflow:'auto',minHeight:0,flex:1}},
   h('table',{className:'ci-score-matrix',style:{width:'100%',tableLayout:'fixed',borderCollapse:'separate',borderSpacing:0,fontSize:12}},
    h('colgroup',null,h('col',{style:{width:'clamp(76px,12vw,150px)'}}),qs.map(({q})=>h('col',{key:q.id}))),
    h('thead',null,h('tr',null,h('th',{scope:'col',style:{position:'sticky',left:0,top:0,zIndex:3,background:'#173449',color:'white',padding:5}},'Team'),qs.map(({q,num})=>h('th',{key:q.id,scope:'col',style:{position:'sticky',top:0,zIndex:2,background:q.id===live?.id?'#146452':'#173449',color:'white',padding:4,overflowWrap:'anywhere'}},h('div',null,'Q'+num),h('div',{style:{fontWeight:400}},q.answer||'Media answer'),h('small',null,teams.filter(t=>state.answers?.[q.id]?.[t.id]?.text?.trim?.()).length+'/'+teams.length))))),
    h('tbody',null,teams.map((team,i)=>h('tr',{key:team.id,style:{background:i%2?'#edf2f8':'white'}},
     h('th',{scope:'row',style:{position:'sticky',left:0,zIndex:1,background:i%2?'#edf2f8':'white',textAlign:'left',padding:5,overflowWrap:'anywhere'}},team.table&&h('small',null,team.table+' '),team.name||'Team'),
     qs.map(({q,num})=>{
      const answer=state.answers?.[q.id]?.[team.id],status=answer?.status||'pending',selected=picked?.team===team.id&&picked?.q===q.id;
      const bg=({correct:'#d5f4e3',half:'#fff0c5',incorrect:'#fbe0e0'})[status]||'transparent';
      return h('td',{key:q.id,style:{padding:1,borderBottom:'1px solid #d7e0ec',borderRight:'1px solid #d7e0ec',verticalAlign:'top',background:bg}},
       h('button',{type:'button','aria-label':(team.name||'Team')+' Q'+num+' '+(answer?.text||'Waiting'),'aria-pressed':selected,onClick:()=>pick(selected?null:{team:team.id,q:q.id}),style:{display:'block',width:'100%',minHeight:32,border:selected?'2px solid #146452':'1px solid transparent',background:'transparent',color:'#102c48',font:'inherit',textAlign:'left',padding:3,whiteSpace:'normal',overflowWrap:'anywhere',cursor:'pointer'}},answer?.text||'—',h('b',null,({correct:' ✓',half:' ½',incorrect:' ×'})[status]||'')))
     })))))),
  !teams.length&&h('p',null,'Waiting for teams…'),
  selectedTeam&&selectedQuestion&&h('div',{className:'ci-round-info',style:{flexWrap:'wrap',position:'sticky',bottom:0}},
   h('strong',null,(selectedTeam.name||'Team')+' · Q'+(round.questions.findIndex(q=>q.id===selectedQuestion.id)+1)),
   h('span',{style:{whiteSpace:'normal',overflowWrap:'anywhere'}},selectedAnswer?.text||'Waiting…'),
   h('span',{style:{whiteSpace:'normal'}},'Key: '+(selectedQuestion.answer||'Media answer')),
   ...[['0',0],['½',0.5],['✓',1]].map(([label,factor])=>h('button',{key:label,type:'button',disabled:!selectedAnswer,onClick:()=>{mark(selectedQuestion.id,selectedTeam.id,Number(selectedQuestion.points??1)*factor);pick(null)}},label)),action('Close',()=>pick(null)))
 )
}
function ciCountValid(v){return /^\d{1,2}$/.test(String(v))&&Number(v)>=1&&Number(v)<=30}
function ciCountField({value,setDraft,save}){
 const [pending,setPending]=Q.useState(null);
 const shown=pending??String(value);
 return Q.createElement('input',{type:'text',inputMode:'numeric',autoComplete:'off',placeholder:'1–30',maxLength:2,required:true,
  value:shown,'aria-invalid':!ciCountValid(shown),onFocus:e=>e.target.select(),
  onChange:e=>{
   const v=e.target.value;
   if(!/^\d{0,2}$/.test(v))return;
   if(setDraft)setDraft(v);
   else{setPending(v);if(ciCountValid(v))save(Number(v))}
  },
  onBlur:()=>{if(save)setPending(null)}
 })
}
const hook=[ciCountValid,ciCountField,ciOverview,ciQuizHeader,ciBoard,ciHistory,ciVideo,'let ciDb;',ciDraft,ciDownload,ciProof,ciCurrent,ciPassword,b1,dv].map(fn=>fn.toString()).join('\n');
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
  try{values.password=await ciCurrent(values.password);const r=await call('login','POST',JSON.stringify(values));if(!r.ok){set(r.status===401?'Check your username and password':'Sign-in unavailable');return}
  if(s.base&&s.fp!==s.base){setUser(true);set('Signed in')}else await refresh()}catch{set('Unable to connect')}
 },
 async logout(){if(window.quizBusy||window.quizLive)return;try{const r=await call('logout','POST','{}');if(r.ok||r.status===401){localStorage.removeItem(Hr);location.reload()}else set('Sign out failed')}catch{set('Sign out failed')}},
 reload(){if(!dirty||confirm('Discard local edits and load the latest saved copy?'))refresh(true)},
 download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cs(s.state))],{type:'application/json'}));a.download='Chip-In-Quizzes-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
 };
}
async function ciProof(password,salt){
 if(!salt)return password;
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode('chipin-quizzes:'+salt)},key,256);
 return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');
}
async function ciCurrent(password){
 const r=await fetch('/api/password-salt',{cache:'no-store'});
 if(!r.ok)throw Error();
 return ciProof(password,(await r.json()).salt)
}
function ciPassword({setup=false}){
 const title=setup?'Set my password':'Change password';
 const h=Q.createElement,ref=Q.useRef(null);
 const [busy,setBusy]=Q.useState(false),[msg,setMsg]=Q.useState(''),[done,setDone]=Q.useState(false);
 async function change(e){
  e.preventDefault();if(busy)return;
  const form=e.currentTarget,{current,next,repeat}=Object.fromEntries(new FormData(form));
  if(next!==repeat)return setMsg('The new passwords do not match.');
  if(next===current)return setMsg('Choose a different password.');
  if(next.trim().length<12)return setMsg('Use at least 12 characters.');
  setBusy(true);setMsg('');
  try{
   const salt=crypto.randomUUID();
   const [old,proof]=await Promise.all([setup?current:ciCurrent(current),ciProof(next,salt)]);
   const r=await fetch(setup?'/api/setup':'/api/password',{method:'POST',headers:{'Content-Type':'application/json','X-Quiz-App':'1'},body:JSON.stringify({old,salt,proof})});
   if(!r.ok)return setMsg(r.status===403?(setup?'Check your setup code. It may have expired or already been used.':'Your current password is incorrect.'):r.status===401?'Sign in again and retry.':'Could not change password. Please retry.');
   form.reset();if(setup){location.reload();return}setDone(true);ref.current.close();
  }catch{setMsg('Connection interrupted. Check your login before trying again.')}
  finally{setBusy(false)}
 }
 const input=(label,name)=>h('label',null,label,h('input',{type:'password',name,autoComplete:name==='current'?'current-password':'new-password',required:true,maxLength:128,disabled:busy}));
 return h(Q.Fragment,null,
  h('button',{type:'button',onClick:()=>{setDone(false);setMsg('');ref.current.showModal()}},title),
  done&&h('span',{role:'status'},'Password changed. Sign in again on your other devices.'),
  h('dialog',{ref,className:'ci-password','aria-label':title,onCancel:e=>{if(busy)e.preventDefault()},onClose:()=>ref.current?.querySelector('form')?.reset()},
   h('form',{onSubmit:change},h('strong',null,title),
    h('input',{name:'username',autoComplete:'username',value:'Chip',readOnly:true,hidden:true}),
    setup?h('label',null,'One-time setup code',h('input',{name:'current',type:'text',required:true,autoComplete:'one-time-code',spellCheck:false,disabled:busy})):input('Current password','current'),input('New password (12+ characters)','next'),input('Confirm new password','repeat'),
    h('small',null,setup?'Use your new password on both desktop and phone.':'You’ll stay signed in here. Other devices will need your new password.'),
    msg&&h('span',{role:'alert'},msg),
    h('button',{type:'button',disabled:busy,onClick:()=>ref.current.close()},'Cancel'),
    h('button',{type:'submit',disabled:busy},busy?'Saving…':'Save password')
   )
  )
 )
}
function dv({library:l}){
 const h=Q.createElement,btn=(text,onClick,disabled=false)=>h('button',{type:'button',onClick,disabled},text);
 return h('div',{className:'ci-sync'},
  !l.user?h('form',{onSubmit:l.login},h('strong',null,'Chip In Quizzes'),h('input',{name:'name',defaultValue:'Chip',autoComplete:'username',placeholder:'Username','aria-label':'Username',required:true}),h('input',{type:'password',name:'password',autoComplete:'current-password',placeholder:'Password','aria-label':'Password',required:true}),h('button',{type:'submit'},'Sign in')):h('strong',null,'Chip · '+l.count+' quizzes'),
  h('span',{role:'status'},l.status),
  l.user&&l.drafts.map(k=>h('div',{key:k},btn('Download unsynced copy · '+new Date(Number(k.split('-')[0])).toLocaleString('en-GB'),()=>l.recover(k)),btn('Remove backup',()=>l.discard(k)))),
  l.dirty&&btn('Download edits',l.download),
  l.dirty&&!l.conflict&&l.user&&btn('Save now',l.save),
  (l.conflict||l.status.includes('Retry'))&&btn('Reload library',l.reload),
  l.user&&btn('Video Maker',l.video,l.dirty),h(ciPassword,{setup:!l.user}),l.user&&btn('Sign out',l.logout,l.dirty||window.quizLive)
 );
}
const style="\nbody .ci-library-head{padding-bottom:12px}\nbody .ci-overview,body .ci-overview *{box-sizing:border-box;min-width:0}\nbody .ci-overview{width:100%;border-radius:14px;background:#edf2f8;color:#102c48;overflow:hidden;font:500 14px/1.2 system-ui}\nbody .ci-overview.expanded{border-radius:0;height:100%;display:flex;flex-direction:column}\nbody .ci-overview.expanded .ci-all-teams{overflow:auto;overscroll-behavior:contain;min-height:0;flex:1}\nbody .ci-round-bar,body .ci-round-info,body .ci-team-title{display:flex;align-items:center;gap:6px;justify-content:space-between;padding:6px 9px}\nbody .ci-round-bar{background:#173449;color:white}\nbody .ci-round-bar strong,body .ci-round-info strong{font:bold 14px system-ui;color:inherit;margin-right:auto;overflow-wrap:anywhere}\nbody .ci-round-bar button,body .ci-round-info button,body .ci-override button,body .ci-board .ci-all-back{font:700 13px system-ui;min-height:36px;border-radius:9px;border:0;background:#fff;color:#14314b;padding:0 9px;cursor:pointer;white-space:nowrap}\nbody .ci-round-bar button:last-child{background:#c9f8e9;color:#125544}\nbody .ci-round-info{background:#dbe7f2;font-size:12px;color:#294763}\nbody .ci-round-info span{flex:none}\nbody .ci-team-block{margin:7px;background:white;border-radius:10px;overflow:hidden;border:1px solid #d7e0ec}\nbody .ci-team-title{background:#fff;color:#092a48;text-align:left}\nbody .ci-team-title strong{font:750 14px system-ui;color:inherit;overflow-wrap:anywhere}\nbody .ci-team-title b{font:bold 12px system-ui;color:#436078}\nbody .ci-team-grid{display:grid;grid-template-columns:repeat(min(2,var(--cols)),minmax(0,1fr));gap:2px;padding:0 3px 3px}\nbody .ci-entry{border-radius:6px;background:#eff3f9;color:#516881}\nbody .ci-entry.correct{background:#e0f5ed;color:#076248}\nbody .ci-entry.incorrect{background:#ffebed;color:#a32b3b}\nbody .ci-entry.half{background:#fff0c7;color:#825700}\nbody .ci-entry.chosen{box-shadow:inset 0 0 0 2px #3158ab}\nbody .ci-entry .ci-response{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px;align-items:center;padding:5px;min-height:34px;width:100%;font:650 13px/1.2 system-ui;cursor:pointer;text-align:left}\nbody .ci-entry .ci-response:focus-visible{outline:2px solid #305fce;outline-offset:-2px}\nbody .ci-response b{font-size:10px;color:inherit}\nbody .ci-response i{font:800 14px system-ui}\nbody .ci-response span,body .ci-override span{overflow-wrap:anywhere;white-space:normal;color:#102c48;display:block;font:inherit}\nbody .ci-override{padding:3px 5px 6px;font:600 12px system-ui}\nbody .ci-override div{display:flex;gap:2px;margin-top:5px}\nbody .ci-override button{flex:1;padding:0;border:1px solid #b3c8d9;font-size:16px}\nbody .ci-board .ci-all-back{background:#e2effb;width:100%;border-radius:0;min-height:33px}\n@media(min-width:580px){body .ci-team-grid{grid-template-columns:repeat(min(5,var(--cols)),minmax(0,1fr))}}\n@media(min-width:1100px){body .ci-overview.expanded .ci-team-grid{grid-template-columns:repeat(var(--cols),minmax(0,1fr))}}\n@media(max-width:370px){body .ci-round-bar,body .ci-round-info{gap:4px;padding:5px}body .ci-round-bar button,body .ci-round-info button{padding:0 6px;font-size:12px}body .ci-round-bar strong{font-size:13px}}\n"+"\nbody .ci-library-head{width:100%;min-width:0;box-sizing:border-box;margin:0;color:#fff}\nbody .ci-heading{display:flex;align-items:center;gap:8px}\nbody .ci-heading h1{margin:0 auto 0 0!important;color:#fff!important;font-size:clamp(23px,6vw,32px)!important;line-height:1.1!important;letter-spacing:-.03em}\nbody .ci-heading button,body .ci-library-head .ci-alert{font:700 14px system-ui;cursor:pointer;color:white;background:#142b50;border:1px solid #ffffff59;padding:0 13px;min-height:41px;border-radius:12px;white-space:nowrap}\nbody .ci-heading button.ci-create{background:#ffda32;color:#071f3c;border-color:#ffe989;box-shadow:0 3px #ad8000}\nbody .ci-library-head .ci-alert{margin-top:9px;background:#fff2d6;color:#6a3900;white-space:normal;text-align:left;min-height:34px;overflow-wrap:anywhere}\nbody #ci-tools[hidden]{display:none!important}\nbody #ci-tools:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr);margin-top:12px;padding:14px;border-radius:16px;background:#fff;box-shadow:0 5px 0 #09133144}\nbody #ci-tools .ci-sync,body #ci-tools .simple-import-bar{display:flex!important;flex-wrap:wrap!important;width:100%!important;max-width:100%!important;min-height:0!important;margin:0!important;padding:0!important;box-sizing:border-box;border:0!important;box-shadow:none!important;gap:8px!important;background:transparent!important}\nbody #ci-tools .simple-import-bar{flex-direction:column!important;align-items:stretch!important}\nbody #ci-tools .simple-import-bar>div:not(:has(small)),body #ci-tools .simple-import-bar>div>:is(strong,span){display:none!important}\nbody #ci-tools .simple-import-bar button{width:100%!important;min-height:42px!important}\nbody #ci-tools .ci-sync{padding-top:14px!important;margin-top:12px!important;border-top:1px solid #dce4ec!important}\nbody #ci-tools .ci-sync>button{padding:10px;font:600 14px system-ui;flex:auto}\nbody #ci-tools .ci-sync>span{color:#146452;overflow-wrap:anywhere}\n@media(max-width:700px){body .simple-host-app .simple-quizzes-page:has(.ci-library-head){padding-top:10px!important;gap:12px!important}body .ci-heading button{padding:0 10px}}\n@media(max-width:355px){body .ci-heading{gap:5px}body .ci-heading button{padding:0 7px;font-size:13px}body .ci-heading h1{font-size:21px!important}}\n"+"body .simple-host-app:has(.planuf-live-page) .simple-topbar{display:none!important}\nbody .simple-host-app:has(.planuf-live-page) .simple-sidebar .brand-lockup{display:none!important}\nbody .simple-host-app .planuf-live-page .planuf-live-heading{min-height:0!important;height:auto!important;padding:0!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;flex-wrap:nowrap!important}\nbody .planuf-live-page .planuf-live-heading :is(.planuf-mini-pill,h1){display:none!important}\nbody .planuf-live-page .planuf-live-heading p{margin:0!important;font-size:14px!important;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\nbody .planuf-live-page .planuf-live-heading>div:first-child{min-width:0}\nbody .planuf-live-page .planuf-live-heading .simple-live-heading-actions{display:flex!important;flex-wrap:nowrap!important;width:auto!important;gap:5px!important;flex:none}\nbody .planuf-live-page .planuf-live-heading .simple-live-heading-actions>*{padding:4px 8px!important;font-size:12px!important;min-height:30px!important;white-space:nowrap}\nbody .planuf-live-page .host-question-workspace,body .planuf-live-page{min-width:0!important;gap:7px!important}\nbody .ci-board,body .ci-board *{box-sizing:border-box}\nbody .ci-board{background:white;color:#183248;border:1px solid #cddae2;border-radius:14px;overflow:hidden;min-width:0;width:100%;font:500 14px/1.22 system-ui;text-align:left}\nbody .ci-board .ci-controls{display:flex;align-items:center;gap:5px;padding:6px;background:#173449;color:white}\nbody .ci-board .ci-controls :is(button,select){all:unset;box-sizing:border-box;display:block;background:#ffffff1c;color:white;border-radius:8px;text-align:center;font:700 14px system-ui;cursor:pointer;height:36px;min-width:34px}\nbody .ci-board .ci-controls select{appearance:auto;width:97px;min-width:55px;font-size:13px}\nbody .ci-board select option{color:#173449;background:white}\nbody .ci-board .ci-controls button:not(.ci-expand){font-size:24px}\nbody .ci-board .ci-controls b{margin:auto;font:700 13px system-ui;color:white;white-space:nowrap}\nbody .ci-board .ci-controls .ci-expand{background:#ddfff1;color:#10574c;white-space:nowrap;padding:0 9px;font-size:13px}\nbody .ci-board .ci-key{display:flex;align-items:center;justify-content:space-between;background:#e0f6ed;color:#125445;padding:6px 10px;gap:8px;max-height:18dvh;overflow:auto}\nbody .ci-board .ci-key strong{font:750 16px/1.2 system-ui;color:inherit;overflow-wrap:anywhere;white-space:normal}\nbody .ci-board .ci-key strong:before{content:'✓ ';color:#158962}\nbody .ci-board .ci-key button{flex:none;background:white;color:#16374a;font:bold 13px system-ui;padding:7px;border-radius:8px;border:1px solid #a5cfc5}\nbody .ci-board .ci-list{display:grid;grid-template-columns:minmax(0,1fr);align-content:start}\nbody .ci-board .ci-row{display:grid;grid-template-columns:minmax(0,0.85fr) minmax(0,1.15fr) auto;align-items:center;gap:6px;padding:3px 6px;border-bottom:1px solid #e1e8ed;min-width:0}\nbody .ci-board .ci-row:nth-child(even){background:#f4f8fa}\nbody .ci-board .ci-row span{display:block;white-space:normal;color:#193346;font:650 14px/1.18 system-ui;overflow-wrap:anywhere}\nbody .ci-board .ci-row .ci-name{font:550 12px/1.2 system-ui;color:#465f73}\nbody .ci-board .ci-name b{margin-right:4px;color:#142e43;font-weight:800}\nbody .ci-board .waiting .ci-text{color:#627584;font-weight:400}\nbody .ci-board .ci-marks{display:flex;gap:3px}\nbody .ci-board .ci-marks button{all:unset;display:grid;place-items:center;box-sizing:border-box;border:1px solid #d4e0e7;border-radius:8px;background:white;color:#2b485a;font:700 16px system-ui;width:clamp(32px,9.7vw,42px);height:38px;cursor:pointer;touch-action:manipulation}\nbody .ci-board button:disabled{opacity:.35!important;cursor:default!important}\nbody .ci-board :is(button,select):focus-visible{outline:2px solid #2483ef;outline-offset:-2px}\nbody .ci-board .ci-marks [aria-pressed=true]{background:#136e57;color:white;border-color:transparent}\nbody .ci-board .ci-marks .incorrect[aria-pressed=true]{background:#ae3641}\nbody .ci-board .ci-marks .half[aria-pressed=true]{background:#ffd483;color:#573600}\nbody dialog.ci-full{position:fixed;inset:0;width:100vw;max-width:none;height:100dvh;max-height:none;margin:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);border:0;box-sizing:border-box;overflow:hidden;background:#173449}\nbody .ci-full .ci-board{display:flex;flex-direction:column;height:100%;border:none;border-radius:0}\nbody .ci-full .ci-board>*{flex:none}\nbody .ci-full .ci-board .ci-list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}\nbody .ci-full details{padding:7px 12px;max-height:25dvh;overflow:auto;overflow-wrap:anywhere;font-size:13px;border-bottom:1px solid #cad9de}\nbody .ci-full summary{cursor:pointer}\nbody .ci-full details img{max-height:20dvh;max-width:100%}\n@media(min-width:900px){body .ci-full .ci-list:has(.ci-row:nth-child(11)){grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;background:#dae6ec}body .ci-full .ci-row{background:white}body .ci-full .ci-board .ci-row span{font-size:16px}}\n@media(max-width:700px){body .simple-host-app:has(.planuf-live-page) .simple-sidebar{height:auto!important;min-height:0!important;padding:4px 6px!important}body .simple-host-app:has(.planuf-live-page) .side-nav .nav-item{min-height:36px!important;height:36px!important;padding:3px!important;flex-direction:row!important;gap:5px!important}body .simple-host-app .planuf-live-page{padding:6px!important}body .planuf-live-page .host-control-deck{padding:5px!important;gap:4px!important}body .planuf-live-page .host-live-mobile-banner{min-height:0!important;padding:4px!important}body .planuf-live-page .host-manage-teams-button{height:34px!important;min-height:0!important;padding:4px!important}}\nbody .planuf-live-page .planuf-live-heading .simple-live-heading-actions{flex-direction:row!important;gap:4px!important;align-items:center!important}\nbody .planuf-live-page .planuf-live-heading .simple-live-heading-actions>*{width:auto!important;min-width:0!important}\nbody .planuf-live-page .ci-team-tools{display:flex;align-items:center;gap:6px;min-width:0;width:100%;grid-column:1/-1}\nbody .planuf-live-page .ci-team-tools .host-manage-teams-button{flex:1;min-width:0!important;width:auto!important;white-space:nowrap;font-size:13px!important}\nbody .planuf-live-page .ci-team-tools .ci-quick{flex:1;display:flex;align-items:center;justify-content:center;gap:4px;border:0;background:#146452;color:white;min-height:36px;padding:4px;border-radius:10px;font:bold 14px system-ui;cursor:pointer}\nbody .ci-board .ci-controls select{background:white!important;color:#173449!important;padding:0 2px!important;border-radius:8px!important;min-height:0!important}\nbody:has(dialog.ci-full[open]){overflow:hidden!important}\n@media(max-width:700px){\nbody .simple-host-app:has(.planuf-live-page) .side-nav{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:4px!important;min-width:0!important;width:100%!important}\nbody .simple-host-app:has(.planuf-live-page) .side-nav .nav-item{min-width:0!important;font-size:12px!important}\nbody .simple-host-app:has(.planuf-live-page) .simple-sidebar{padding:2px!important;min-height:0!important}\nbody .planuf-live-page .planuf-live-heading p{font-size:12px!important}\nbody .planuf-live-page .planuf-live-heading .simple-live-heading-actions>*{font-size:11px!important;padding:3px 5px!important}\nbody .planuf-live-page .host-question-workspace .host-question-dot-row{display:grid!important;grid-template-columns:repeat(10,minmax(0,1fr))!important;gap:2px!important}\nbody .planuf-live-page .host-question-workspace .host-question-dot-row button{width:100%!important;min-width:0!important;padding:0!important;font-size:11px!important}\n}\n@media(max-width:365px){body .planuf-live-page .ci-team-tools .host-manage-teams-button svg,body .simple-host-app:has(.planuf-live-page) .side-nav .nav-item svg{display:none!important}body .ci-board .ci-controls{gap:3px}body .ci-board .ci-controls .ci-expand{padding:0 5px;font-size:12px}}\n@media(max-height:690px){body .ci-full .ci-board .ci-row{padding:1px 5px}body .ci-full .ci-board .ci-marks button{height:34px}body .ci-full .ci-board .ci-key{padding:3px 8px}body .ci-full details{padding:5px 10px}}\n"+".ci-sync dialog.ci-password{margin:auto;box-sizing:border-box;max-width:calc(100vw - 24px);width:400px;max-height:90dvh;overflow:auto;padding:22px;border:0;border-radius:18px;color:#163333;box-shadow:0 15px 60px #0003}.ci-password::backdrop{background:#10233399}.ci-sync .ci-password form{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.ci-sync .ci-password strong{font-size:21px}.ci-sync .ci-password label{display:grid;gap:6px;font:600 14px system-ui}.ci-sync .ci-password input{width:100%;box-sizing:border-box}.ci-sync .ci-password [role=alert]{color:#9f1a22}.ci-sync .ci-password button[type=button]{background:white;color:#163333}\n.ci-sync,.ci-sync form{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.ci-sync{margin:12px 0;background:white;border:1px solid #d4e3df;border-radius:14px;color:#163333;padding:16px;font:500 14px system-ui}.ci-sync form{width:100%}.ci-sync strong{margin-right:auto}.ci-sync input,.ci-sync button{padding:11px 14px;font:inherit;border:1px solid #bccdce;border-radius:10px;min-width:0;max-width:100%;background:#fff;color:#193b3d}.ci-sync button{cursor:pointer}.ci-sync button:disabled{opacity:.5}.ci-sync form button{background:#14634e;color:white;font-weight:700}.ci-sync input{font-size:16px;width:180px}\n@media(max-width:720px){.ci-sync form>*{width:100%!important}.ci-sync input{box-sizing:border-box}body .live-team-page .team-question-stage .team-question-core .team-media-frame.live-team-image img{object-fit:contain!important;object-position:center!important}body .live-team-page .team-question-stage .team-question-core .team-question-text{overflow-wrap:anywhere!important;line-height:1.22!important}body .live-team-page .team-question-stage .team-question-core .team-question-text.ci-long{font-size:clamp(16px,4.6vw,21px)!important;max-height:27dvh!important;overflow:auto!important}body .live-team-page input,body .live-team-page textarea{font-size:16px!important}}";
const api="const origin='https://chipinquizzes.chipinworks.co.uk';\nconst response=(data,status=200,headers={})=>new Response(data,{status,headers:{'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...headers}});\nconst digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');\nconst cookie=(s,age)=>({'Set-Cookie':'__Host-quiz='+s+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age});\nasync function api(r,db,ctx,path){\n const method=r.method,read=method==='GET';\n if(!read && (r.headers.get('Origin')!==origin||r.headers.get('X-Quiz-App')!=='1'))return response(null,403);\n const sql=(s,...p)=>p.length?db.prepare(s).bind(...p):db.prepare(s);\n const account=()=>sql(\"SELECT digest FROM editors WHERE name='chip'\").first();\n const salted=d=>d?.startsWith('v2:')?d.split(':')[1]:'';\n const check=async (p,d)=>typeof p==='string'&&p.length<=128&&d===(salted(d)?'v2:'+salted(d)+':':'')+await digest(p);\n if(read&&path==='/api/password-salt')return response(JSON.stringify({salt:salted((await account())?.digest)}));\n if(path==='/api/login'&&method==='POST'){\n  if(Number(r.headers.get('Content-Length'))>1024)return response(null,413);\n  const {name,password}=await r.json();\n  const d=(await account())?.digest;\n  if(String(name).trim().toLowerCase()!=='chip'||!await check(typeof password==='string'&&!salted(d)?password.trim():password,d))return response(null,401);\n  const token=crypto.randomUUID()+crypto.randomUUID();\n  const result=await db.batch([sql(\"DELETE FROM sessions WHERE expires<=unixepoch()\"),sql(\"INSERT INTO sessions SELECT ?,name,unixepoch()+2592000 FROM editors WHERE name='chip' AND digest=?\",await digest(token),d)]);\n  if(!(result[1].meta??result[1]).changes)return response(null,401);\n  return response('{}',200,cookie(token,2592000));\n }\n if(path==='/api/setup'&&method==='POST'){\n  if(Number(r.headers.get('Content-Length'))>2048)return response(null,413);\n  const {old,salt,proof}=await r.json();\n  if(typeof old!=='string'||typeof salt!=='string'||!/^[a-f0-9-]{36}$/.test(salt)||typeof proof!=='string'||!/^[a-f0-9]{64}$/.test(proof))return response(null,400);\n  const code=await digest(old.replace(/[\\s-]/g,'').toUpperCase());\n  const initial=await sql(\"SELECT prior FROM host_setup WHERE name='chip' AND code_hash=? AND expires>unixepoch()\",code).first();\n  if(!initial)return response(null,403);\n  const next='v2:'+salt+':'+await digest(proof),token=crypto.randomUUID()+crypto.randomUUID();\n  const result=await db.batch([\n   sql(\"UPDATE editors SET digest=? WHERE name='chip' AND digest=? AND EXISTS(SELECT 1 FROM host_setup WHERE name='chip' AND code_hash=? AND expires>unixepoch())\",next,initial.prior,code),\n   sql(\"DELETE FROM sessions WHERE name='chip' AND changes()=1\"),\n   sql(\"DELETE FROM host_setup WHERE name='chip' AND code_hash=? AND EXISTS(SELECT 1 FROM editors WHERE name='chip' AND digest=?)\",code,next),\n   sql(\"INSERT INTO sessions SELECT ?,name,unixepoch()+2592000 FROM editors WHERE name='chip' AND digest=? AND changes()=1\",await digest(token),next)\n  ]);\n  if(!(result[0].meta??result[0]).changes)return response(null,403);\n  return response('{}',200,cookie(token,2592000))\n }\n const token=(r.headers.get('Cookie')||'').match(/(?:^|; *)__Host-quiz=([a-f0-9-]{72})(?:;|$)/)?.[1];\n const intake=read&&path==='/api/merch/library'&&r.headers.get('Authorization')?.match(/^Bearer ([0-9a-f-]{72})$/)?.[1];\n if(intake){if(!await sql(\"SELECT 1 FROM library_readers WHERE service='merch-intake' AND digest=?\",await digest(intake)).first())return response(null,401);path='/api/library'}else if(!token)return response(null,401);\n const key=await digest(token||'');\n if(path==='/api/logout'&&method==='POST'){\n  await sql(\"DELETE FROM sessions WHERE digest=?\",key).run();return response('{}',200,cookie('',0));\n }\n if(!intake&&!await sql(\"SELECT 1 FROM sessions WHERE digest=? AND expires>unixepoch()\",key).first())return response(null,401);\n if(path==='/api/password'&&method==='POST'){\n  if(Number(r.headers.get('Content-Length'))>2048)return response(null,413);\n  const {old,salt,proof}=await r.json();\n  if(typeof salt!=='string'||!/^[a-f0-9-]{36}$/.test(salt)||typeof proof!=='string'||!/^[a-f0-9]{64}$/.test(proof))return response(null,400);\n  const d=(await account())?.digest;\n  if(!await check(old,d))return response(null,403);\n  const next='v2:'+salt+':'+await digest(proof);\n  const result=await db.batch([\n   sql(\"UPDATE editors SET digest=? WHERE name='chip' AND digest=? AND EXISTS(SELECT 1 FROM sessions WHERE name='chip' AND digest=? AND expires>unixepoch())\",next,d,key),\n   sql(\"DELETE FROM sessions WHERE name='chip' AND digest<>? AND EXISTS(SELECT 1 FROM editors WHERE name='chip' AND digest=?)\",key,next)\n  ]);\n  return (result[0].meta??result[0]).changes?response('{}'):response(null,409)\n }\n if(path!=='/api/library')return response(null,404);\n const head=await sql(\"SELECT rev,parts FROM library_versions ORDER BY seq DESC LIMIT 1\").first();\n if(!head)return response(null,503);\n if(read){\n  if(r.headers.get('X-Quiz-Version')===head.rev)return response(null,304);\n  const {results}=await sql(\"SELECT content FROM library_parts WHERE rev=? ORDER BY part\",head.rev).all();\n  if(results.length!==head.parts)return response(null,503);\n  return response(results.map(x=>x.content).join(''),200,{'X-Quiz-Version':head.rev});\n }\n if(method!=='PUT')return response(null,405);\n if(r.headers.get('X-Quiz-Version')!==head.rev)return response(null,409);\n if(Number(r.headers.get('content-length')||Infinity)>12582912)return response(null,413);\n const body=await r.text(),data=JSON.parse(body);\n if(data.schema!==2||!Array.isArray(data.quizzes)||!data.quizzes.length||!Array.isArray(data.roundLibrary)||!Array.isArray(data.media))return response(null,422);\n const rev=crypto.randomUUID(),batch=[];\n for(let i=0;i<body.length;){\n  let end=Math.min(body.length,i+400000);\n  if(/[\\uD800-\\uDBFF]/.test(body[end-1]))end--;\n  batch.push(sql('INSERT INTO library_parts(rev,part,content) VALUES(?,?,?)',rev,batch.length,body.slice(i,end)));i=end;\n }\n batch.push(sql(\"INSERT INTO library_versions(rev,parent,parts) VALUES(?,?,?)\",rev,head.rev,batch.length));\n try{await db.batch(batch)}catch(e){\n  if(await sql('SELECT 1 FROM library_versions WHERE parent=?',head.rev).first())return response(null,409);throw e;\n }\n ctx.waitUntil(sql(\"DELETE FROM library_parts WHERE rev IN (SELECT rev FROM library_versions WHERE seq>1 ORDER BY seq DESC LIMIT -1 OFFSET 6)\").run());\n return response(JSON.stringify({rev}));\n}\nexport default {async fetch(request,env,ctx){\n const u=new URL(request.url),p=u.pathname;\n if(u.origin!==origin)return response(null,404);\n if(p.startsWith('/api/')){\n  try{return await api(request,env.DB,ctx,p)}catch(e){return response(null,e instanceof SyntaxError?400:503)}\n }\n if(!['GET','HEAD'].includes(request.method))return response(null,405);\n const asset=(data,type)=>response(request.method==='HEAD'?null:data,200,{'Content-Type':type+'; charset=utf-8'});\n if(['/','/index.html','/QuizPro/','/QuizPro/index.html','/QuizPro'].includes(p))return asset(html,'text/html');\n if(p==='/app.js')return asset(bundle,'application/javascript');\n if(p==='/style.css')return asset(styles,'text/css');\n if(p.endsWith('/manifest.webmanifest'))return asset(manifest,'application/manifest+json');\n const url=new URL('https://chipbutt.github.io');\n url.pathname=p.startsWith('/QuizPro/')?p:'/QuizPro'+p;url.search=u.search;\n return fetch(url,{method:request.method,redirect:'follow'});\n}};";
const release=build(base,read('index.html'),read('assets/index-BR5PlOhj.css'),read('manifest.webmanifest'),hook,style,api,version);
mkdirSync(out,{recursive:true});
for(const [name,data] of Object.entries({'app.mjs':release.js,'worker.mjs':release.worker,'schema.sql':"CREATE TABLE IF NOT EXISTS host_setup(name TEXT PRIMARY KEY,code_hash TEXT NOT NULL,prior TEXT NOT NULL,expires INTEGER NOT NULL);\nCREATE TABLE IF NOT EXISTS library_parts (rev TEXT NOT NULL, part INTEGER NOT NULL, content TEXT NOT NULL, created INTEGER DEFAULT (unixepoch()),PRIMARY KEY(rev,part));\nCREATE TABLE IF NOT EXISTS library_versions (seq INTEGER PRIMARY KEY AUTOINCREMENT, rev TEXT UNIQUE NOT NULL, parent TEXT UNIQUE NOT NULL, parts INTEGER NOT NULL, created INTEGER DEFAULT (unixepoch()));\nCREATE TABLE IF NOT EXISTS editors (name TEXT PRIMARY KEY, digest TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL);\nCREATE TABLE IF NOT EXISTS library_readers (service TEXT PRIMARY KEY,digest TEXT NOT NULL);",'test.mjs':"import {DatabaseSync} from 'node:sqlite';\nimport assert from 'node:assert/strict';\nimport {readFileSync} from 'node:fs';\nimport worker from './worker.mjs';\nconst db=new DatabaseSync(':memory:');db.exec(readFileSync('schema.sql','utf8'));\nconst DB={prepare(s){let p=[];let st=db.prepare(s);return {bind(...v){p=v;return this},first(){return st.get(...p)},all(){return {results:st.all(...p)}},run(){return st.run(...p)}}},batch(a){db.exec('BEGIN');try{const results=a.map(s=>s.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};\nconst origin='https://chipinquizzes.chipinworks.co.uk',ctx={waitUntil(){}};\nconst call=(path,method='GET',body,cookie='',rev='',site=origin)=>worker.fetch(new Request(origin+path,{method,body,headers:{Origin:site,Cookie:cookie,'X-Quiz-Version':rev,'X-Quiz-App':'1','Content-Length':String(Buffer.byteLength(body||''))}}),{DB},ctx);\nlet data=readFileSync('library.json','utf8');\ndb.prepare(\"insert into library_versions(rev,parent,parts) values('v1','init',1)\").run();\ndb.prepare(\"insert into library_parts(rev,part,content) values('v1',0,?)\").run(data);\nconst password=crypto.randomUUID();\ndb.prepare(\"insert into editors values('chip',?)\").run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password))).toString('hex'));\ndb.prepare(\"insert into library_readers values('merch-intake',?)\").run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password+password))).toString('hex'));\nconst reader=async(path,method)=>worker.fetch(new Request(origin+path,{method,headers:{Authorization:'Bearer '+password+password,Origin:origin,'X-Quiz-App':'1'}}),{DB},ctx);\nassert.equal(await (await reader('/api/merch/library','GET')).text(),data);\nassert.equal((await reader('/api/merch/library','PUT')).status,401);\nassert.equal((await reader('/api/library','GET')).status,401);\nconst login=async pass=>(await call('/api/login','POST',JSON.stringify({name:'Chip',password:pass})));\nassert.equal((await login('wrong')).status,401);\nassert.equal((await call('/api/library')).status,401);\nconst a=(await login(password)).headers.get('set-cookie').split(';')[0],b=(await login(password)).headers.get('set-cookie').split(';')[0];\nassert.notEqual(a,b);\nassert.equal(await (await call('/api/library','GET',undefined,a)).text(),data);\nassert.equal((await call('/api/library','GET',undefined,b,'v1')).status,304);\nassert.equal((await call('/api/library','PUT',data,a,'v1','https://other.example')).status,403);\nconst edit=JSON.parse(data);edit.quizzes[0].title='Phone test 🎄';data=JSON.stringify(edit);\nconst first=await call('/api/library','PUT',data,a,'v1');assert.equal(first.status,200);\nassert.equal((await call('/api/library','PUT',data,b,'v1')).status,409);\nassert.equal(await (await call('/api/library','GET',undefined,b)).text(),data);\nassert.equal((await call('/api/logout','POST','{}',a)).status,200);\nassert.equal((await call('/api/library','GET',undefined,a)).status,401);\ndb.exec('update sessions set expires=0');assert.equal((await call('/api/library','GET',undefined,b)).status,401);\nconsole.log('Two sessions, full library roundtrip, update detection, stale write rejection, origin, logout and expiry passed');\nasync function ciProof(password,salt){\n if(!salt)return password;\n const enc=new TextEncoder();\n const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);\n const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode('chipin-quizzes:'+salt)},key,256);\n return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');\n}\n\nconst salt=crypto.randomUUID(),next=crypto.randomUUID(),proof=await ciProof(next,salt);\nconst session=async p=>(await login(p)).headers.get('set-cookie').split(';')[0];\nconst one=await session(password),two=await session(password);\nconst change=(cookie,old,site=origin)=>call('/api/password','POST',JSON.stringify({old,salt,proof}),cookie,'',site);\nassert.equal((await change('',password)).status,401);\nassert.equal((await change(one,password,'https://other.example')).status,403);\nassert.equal((await change(one,'bad')).status,403);\nassert.equal((await change(one,password)).status,200);\nassert.equal((await call('/api/library','GET',undefined,two)).status,401);\nassert.equal((await call('/api/library','GET',undefined,one)).status,200);\nassert.equal((await login(password)).status,401);\nconst serverSalt=(await (await call('/api/password-salt')).json()).salt;\nassert.equal((await login(await ciProof(next,serverSalt))).status,200);\nassert.equal((await login(await ciProof('wrong',serverSalt))).status,401);\nconsole.log('Password and session tests passed');\nconst setupCode=crypto.randomUUID().replaceAll('-','').toUpperCase();\nconst hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');\ndb.prepare(\"insert into host_setup select name,?,digest,unixepoch()+900 from editors\").run(await hash(setupCode));\nconst salt2=crypto.randomUUID(),next2=crypto.randomUUID(),proof2=await ciProof(next2,salt2);\nconst setup=old=>call('/api/setup','POST',JSON.stringify({old,salt:salt2,proof:proof2}));\nassert.equal((await setup('invalid')).status,403);\nconst set=await setup(setupCode.toLowerCase());assert.equal(set.status,200);\nassert.equal((await setup(setupCode)).status,403);\nassert.equal((await call('/api/library','GET',undefined,one)).status,401);\nassert.equal((await call('/api/library','GET',undefined,set.headers.get('set-cookie').split(';')[0])).status,200);\nassert.equal((await login(proof2)).status,200);\nconsole.log(\"Single use setup and login passed\");"}))writeFileSync(join(out,name),data);
copyFileSync('data/quiz-library.json',join(out,'library.json'));

import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync,mkdirSync} from "node:fs";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","5191","--strictPort"],{stdio:"ignore"});
const url="http://127.0.0.1:5191/index.dev.html";
const origin=new URL(url).origin;
const relay="wss://quizpro-live-relay.goldplushighdefinition.workers.dev";
const image="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="650" viewBox="0 0 1300 650"><rect width="1300" height="650" fill="#b8d5e5"/><rect x="12" y="12" width="1276" height="626" fill="none" stroke="#df493a" stroke-width="22"/><circle cx="650" cy="325" r="210" fill="#28639b"/><text x="650" y="340" font-size="66" text-anchor="middle" fill="white">FULL IMAGE</text></svg>');
const tall="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="1000" viewBox="0 0 400 1000"><rect width="400" height="1000" fill="#c7dcbe"/><rect x="10" y="10" width="380" height="980" fill="none" stroke="#356b36" stroke-width="20"/><text x="200" y="520" text-anchor="middle" font-size="44">TALL</text></svg>');
const question={id:"q",number:1,type:"Picture",text:"Can you identify the festive location shown in the photograph?",image,imageName:"Wide test image",points:1,answer:"Country",answerImage:tall,revealed:false,hasAnswerText:true};
const team={id:"a",token:"abc123abc123abc123",name:"The Very Long Quiz Team Name",nameLocked:true,table:"7",players:4};
const snap={type:"snapshot",sessionCode:"QA1234",sessionActive:true,team,quiz:{id:"quiz",title:"QuizPro test",totalRounds:2},round:{id:"r",title:"Christmas Around the World",totalQuestions:10,questions:[question]},teamAnswers:{},live:{teamScreen:"question",roundIndex:0,questionIndex:0,timerActive:false},leaderboard:[],roundScores:[]};
let browser;
try {
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,150));}
 let executablePath=process.env.CHROMIUM_PATH;
 let args=["--no-sandbox","--disable-dev-shm-usage"];
 if(!executablePath){try{const c=(await import("@sparticuz/chromium")).default;executablePath=await c.executablePath();args=[...c.args,...args];}catch{executablePath=["/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);}}
 browser=await chromium.launch({headless:true,executablePath,args});
 const errors=[];
 const dir=process.env.QUIZ_SCREENSHOTS;
 if(dir)mkdirSync(dir,{recursive:true});
 async function testPlayer(width,height,variant){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
   page.on("pageerror",e=>errors.push(e.message));
   let current=structuredClone(snap),wire;
   if(variant==="text") {current.round.questions=[{...question,type:"Text",image:"",text:"In the classic festive story that has been adapted countless times for television and film, what is the full name of the character whose unexpected journey on Christmas Eve teaches him an important lesson about kindness, generosity, family, community and the consequences of his decisions? Please provide both names."}];}
   if(variant==="tall")current.round.questions=[{...question,image:tall}];
   if(variant==="choice")current.round.questions=[{...question,type:"Multiple choice",image:"",options:["A very long option that needs to wrap cleanly inside the phone screen","B","C","D"]}];
   await page.routeWebSocket(relay+"/**",ws=>{wire=ws;ws.onMessage(raw=>{const msg=JSON.parse(raw);if(msg.type==="hello")ws.send(JSON.stringify(current));if(msg.type==="save-answer"){current={...current,teamAnswers:{q:{text:msg.text,status:"saved"}}};ws.send(JSON.stringify(current));}});});
   await page.route("**/*",r=>r.request().url().startsWith(origin)||r.request().url().startsWith("data:")?r.continue():r.abort());
   await page.goto(url+"#/join/QA1234/"+team.token);
   await page.locator(".quiz-flow-question h1").waitFor();
   const metric=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollHeight,inner:innerHeight,question:getComputedStyle(document.querySelector(".quiz-flow-question h1")).fontSize,image:document.querySelector(".quiz-flow-image img")?getComputedStyle(document.querySelector(".quiz-flow-image img")).objectFit:null}));
   assert.ok(metric.scroll<=width+1,JSON.stringify({width,height,variant,metric}));
   if(variant==="wide"||variant==="tall")assert.equal(metric.image,"contain");
   const field=page.locator(".quiz-flow-answer-input");
   if(variant!=="choice"){
     await field.scrollIntoViewIfNeeded();await field.fill("Country");await page.getByText("Answer received",{exact:true}).waitFor();
     await field.evaluate(el=>{const r=el.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight+2)throw Error("Answer field unreachable");});
     // Simulate the smaller visual space while a keyboard or browser chrome is visible.
     await page.setViewportSize({width,height:Math.max(300,height-250)});
     await field.scrollIntoViewIfNeeded();
     await field.evaluate(el=>{const r=el.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight+2)throw Error("Answer hidden in small viewport");});
     await page.setViewportSize({width,height});
     await field.blur();
   }else{await page.locator(".quiz-flow-choices button").first().click();await page.getByText("Answer received",{exact:true}).waitFor();}
   if(dir && width===390 && variant==="wide"){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:dir+"/player-picture.png",fullPage:true});}
   if(dir && width===360 && variant==="text"){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:dir+"/player-text.png",fullPage:true});}
   if(width===390 && variant==="wide"){
     wire.close({code:1012,reason:"Test interruption"});
     await page.getByText("Connection interrupted. Your answer stays on this phone.",{exact:true}).waitFor();
     await field.fill("Offline answer");
     await page.getByText("Saved on this phone · waiting for connection",{exact:true}).waitFor();
     await page.getByRole("button",{name:"Retry",exact:true}).click();
     await page.getByText("Answer received",{exact:true}).waitFor();
     assert.equal(current.teamAnswers.q.text,"Offline answer");
     console.log("PASS offline answer queued and delivered on reconnect");
   }
   if(variant==="wide"){
     current={...current,round:{...current.round,questions:[{...question,revealed:true}]}};
     wire.send(JSON.stringify(current));
     await page.getByText("Correct answer",{exact:true}).waitFor();
     const fit=await page.locator(".quiz-flow-image img").evaluate(el=>getComputedStyle(el).objectFit);
     assert.equal(fit,"contain");
   }
   console.log("PASS",width,height,variant,JSON.stringify(metric));
   await page.close();
 }
 for(const [w,h,v] of [[320,568,"wide"],[360,640,"text"],[375,667,"tall"],[390,844,"wide"],[412,915,"choice"],[430,932,"text"],[844,390,"wide"]])await testPlayer(w,h,v);

 const host=await browser.newPage({viewport:{width:1440,height:900}});
 host.on("pageerror",e=>errors.push(e.message));
 host.on("dialog",d=>d.accept());
 const quiz={id:"quiz",title:"QuizPro recovery test",rounds:[{id:"r",title:"Picture Round",questions:[question,{id:"q2",number:2,type:"Text",text:"Next question",answer:"Two",points:1}]},{id:"r2",title:"Music",questions:[{id:"q3",number:1,text:"Song?",answer:"Test",points:1,type:"Text"}]}]};
 const seed={quizzes:[quiz],selectedQuizId:quiz.id,roundLibrary:[],media:[],teams:[team,{...team,id:"b",token:"abcdef123456abcdef",name:"Second team"}],answers:{q:{a:{text:"Country",score:1,status:"correct",markSource:"manual"}}},teamRoundLocks:{},live:{sessionActive:true,sessionCode:"QA1234",quizId:quiz.id,roundIndex:0,questionIndex:0,teamScreen:"question",askedQuestionIds:["q"],revealedQuestions:{},revealedRounds:{},forceLockedRounds:{}}};
 await host.addInitScript(seed=>{if(!sessionStorage.getItem("qa-seeded")){localStorage.setItem("quizmaster-pro-state-v2",JSON.stringify(seed));sessionStorage.setItem("qa-seeded","1");}},seed);
 // Deliberately return a conflicting version of the quiz from the shared library.
 await host.route("**/data/quiz-library.json*",r=>r.fulfill({json:{schema:2,quizzes:[{...quiz,rounds:[]}],roundLibrary:[],media:[]}}));
 await host.route("**/*",r=>r.request().url().startsWith(origin)||r.request().url().includes("/data/quiz-library.json")?r.fallback():r.abort());
 await host.routeWebSocket(relay+"/**",ws=>ws.onMessage(raw=>{const msg=JSON.parse(raw);if(msg.type==="register")ws.send(JSON.stringify({type:"registered"}));}));
 await host.goto(url+"#/host");
 await host.getByText("Question 1 responses",{exact:true}).waitFor();
 await host.getByText(/Session restored.*recovery saved/).waitFor();
 assert.equal(await host.locator(".host-current-response").count(),2);
 if(dir)await host.screenshot({path:dir+"/quizmaster.png",fullPage:true});
 await host.getByRole("button",{name:"Send next question"}).click();
 await host.getByRole("heading",{name:"Next question"}).waitFor();
 await host.getByText("Question 2 responses",{exact:true}).waitFor();
 await host.reload();
 await host.getByRole("heading",{name:"Next question"}).waitFor();
 await host.getByText(/Session restored.*recovery saved/).waitFor();
 const saved=await host.evaluate(()=>JSON.parse(localStorage.getItem("quizpro-session-checkpoint-v3")));
 assert.equal(saved.session.live.sessionCode,"QA1234");
 assert.equal(saved.session.live.questionIndex,1);
 assert.equal(saved.session.answers.q.a.score,1);
 assert.equal(saved.session.teams[0].token,team.token);
 // Refresh back to Q1 and verify the embedded media was restored, not stripped.
 await host.getByRole("button",{name:"Q1",exact:true}).click();
 const restored=await host.locator(".host-focus-question-card img").getAttribute("src");
 assert.equal(restored,image);
 assert.deepEqual(errors,[]);
 console.log("PASS host resume, preserved session ID, team token, marks, embedded image, direct next-question action.");
 await host.close();
}finally{await browser?.close();server.kill();}

import test from "node:test";
import assert from "node:assert/strict";
import {makeCheckpoint,decodeCheckpoint,recoverState,parseRecoveryFile,libraryOf} from "../src/utils/quizRecovery.js";
import {reconcilePendingAnswers} from "../src/utils/pendingAnswers.js";
import {applyTeamMessage} from "../src/utils/liveSession.js";
import {createInitialState} from "../src/data/seed.js";

const active={...createInitialState(),quizzes:[{id:"quiz1",rounds:[{id:"r",questions:[{id:"q",text:"Identify",type:"Picture",image:"data:image/png;base64,large-media",answer:"car",points:1,autoMark:true}]}]}],teams:[{id:"team",token:"token12345678",name:"Test",nameLocked:true}],answers:{q:{team:{text:"car",score:1,status:"correct",markSource:"manual"}}},teamRoundLocks:{r:{}},live:{sessionActive:true,quizId:"quiz1",sessionCode:"ABC123",roundIndex:0,questionIndex:0,teamScreen:"question"}};
test("checkpoint preserves current session and scores independently of full media",()=>{
 const checkpoint=makeCheckpoint(active,100);
 assert.equal(checkpoint.activeQuiz.rounds[0].questions[0].image,"");
 assert.equal(checkpoint.session.answers.q.team.score,1);
 const restored=recoverState(null,decodeCheckpoint(JSON.stringify(checkpoint)),null,libraryOf(active));
 assert.equal(restored.live.sessionCode,"ABC123");
 assert.deepEqual(restored.answers,active.answers);
 assert.equal(restored.quizzes[0].rounds[0].questions[0].image,"data:image/png;base64,large-media");
});
test("newer sync checkpoint wins and supplies active quiz if database library is missing",()=>{
 const older=makeCheckpoint(active,1);
 const newer=makeCheckpoint({...active,answers:{q:{team:{text:"changed"}}}},2);
 const restored=recoverState(null,newer,older,{quizzes:[],roundLibrary:[],media:[]});
 assert.equal(restored.answers.q.team.text,"changed");
 assert.equal(restored.quizzes[0].id,"quiz1");
});
test("downloaded backups can restore a live quiz and reject malformed files",()=>{
 const json=JSON.stringify({format:"QuizPro recovery",version:1,state:active});
 assert.equal(parseRecoveryFile(json).live.sessionCode,active.live.sessionCode);
 assert.throws(()=>parseRecoveryFile('{"state":{}}'));
});
test("pending answer stays until confirmed and does not replay after a round locks",()=>{
 const pending={q:{text:"car",roundId:"r"}};
 const snapshot={team:{id:"team"},round:{id:"r",questions:[{id:"q"}]},live:{teamScreen:"question"},teamAnswers:{}};
 assert.equal(reconcilePendingAnswers(pending,snapshot).send.length,1);
 assert.deepEqual(reconcilePendingAnswers(pending,{...snapshot,teamAnswers:{q:{text:"car"}}}).pending,{});
 const locked=reconcilePendingAnswers(pending,{...snapshot,round:{...snapshot.round,forceLocked:true}});
 assert.equal(locked.send.length,0);
 assert.equal(locked.pending.q.failed,true);
});
test("retransmitted answers do not erase manual scores",()=>{
 assert.equal(applyTeamMessage(active,"token12345678",{type:"save-answer",questionId:"q",text:"car"}),active);
 assert.equal(applyTeamMessage({...active,live:{...active.live,sessionActive:false}},"token12345678",{type:"save-answer",questionId:"q",text:"other"}).answers.q.team.text,"car");
});

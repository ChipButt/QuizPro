import test from "node:test";
import assert from "node:assert/strict";
import { computeLeaderboard } from "../src/utils/quiz.js";
import { applyTeamMessage, buildTeamSnapshot } from "../src/utils/liveSession.js";
import { changeTiePhase, legacyTieBreaker, numericGuess, resolvedTieWinner, startTieBreaker, tieResult } from "../src/utils/tieBreaker.js";

const quiz = { id:"q", title:"Test quiz", rounds:[{id:"r",title:"Round",questions:[{id:"q1",number:1,text:"Question",answer:"a",points:1}]}] };
const config = {question:"How many?",answer:"63.1",units:"m"};
const initial = () => ({quizzes:[quiz],selectedQuizId:"q",teams:[{id:"a",name:"Alpha",token:"ta"},{id:"b",name:"Bravo",token:"tb"},{id:"c",name:"Charlie",token:"tc"}],answers:{q1:{a:{score:1},b:{score:1},c:{score:0}}},teamRoundLocks:{},live:{sessionActive:true,quizId:"q",roundIndex:0,questionIndex:0,teamScreen:"leaderboard",revealedRounds:{r:true}}});
const start = s => startTieBreaker(s,quiz,computeLeaderboard(s),config,"t1");
const guess = (s,token,value,id="t1") => applyTeamMessage(s,token,{type:"tie-breaker-guess",id,value});
test("legacy quizzes retain normal scores and snapshot shape",()=>{const s=initial();assert.deepEqual(computeLeaderboard(s).map(t=>[t.id,t.score]),[["a",1],["b",1],["c",0]]);assert.equal("tieBreaker" in buildTeamSnapshot(s,"ta"),false);assert.equal(guess(s,"ta",63),s);});
test("tie-breaker opens only after scoring and only for tied leaders",()=>{let s=initial();s.live.revealedRounds={};assert.equal(start(s),s);s=initial();s.answers.q1.b.score=null;assert.equal(start(s),s);s=initial();s.answers.q1.b.score=0;assert.equal(start(s),s);s=start(initial());assert.deepEqual(s.live.tieBreaker.teamIds,["a","b"]);assert.equal(guess(s,"tc",63),s);assert.equal(guess(s,"ta",63,"old"),s);assert.equal(guess(s,"ta","not a number"),s);});
test("no answer or other guesses leaked before reveal; lock is final",()=>{let s=start(initial());s=guess(s,"ta",60);s=guess(s,"tb",63);const a=buildTeamSnapshot(s,"ta").tieBreaker;assert.equal(a.guess,"60");assert.equal("answer" in a,false);assert.equal("guesses" in a,false);assert.equal(buildTeamSnapshot(s,"tc").tieBreaker.eligible,false);s=changeTiePhase(s,"locked");assert.equal(guess(s,"ta",63.1),s);assert.equal("answer" in buildTeamSnapshot(s,"ta").tieBreaker,false);s=changeTiePhase(s,"revealed");assert.equal(buildTeamSnapshot(s,"ta").tieBreaker.answer,"63.1");assert.equal(buildTeamSnapshot(s,"tc").tieBreaker.winnerId,"b");});
test("winner goes first on host and team leaderboard without changing points",()=>{let s=start(initial());s=guess(s,"ta",60);s=guess(s,"tb",63);s=changeTiePhase(changeTiePhase(s,"locked"),"revealed");assert.deepEqual(computeLeaderboard(s).map(t=>[t.id,t.score]),[["b",1],["a",1],["c",0]]);s.live.teamScreen="final";assert.deepEqual(buildTeamSnapshot(s,"ta").leaderboard.map(t=>[t.id,t.score]),[["b",1],["a",1],["c",0]]);s.answers.q1.b.score=0;assert.equal(resolvedTieWinner(s,computeLeaderboard(s)),null);});
test("equal closest guesses do not choose an arbitrary winner",()=>{let s=start(initial());s=guess(s,"ta",63);s=guess(s,"tb",63.2);s=changeTiePhase(changeTiePhase(s,"locked"),"revealed");assert.equal(tieResult(s.live.tieBreaker).winnerId,null);assert.deepEqual(tieResult(s.live.tieBreaker).closestIds.sort(),["a","b"]);});
test("numeric parsing and explicitly marked legacy round conversion",()=>{assert.equal(numericGuess(""),null);assert.equal(numericGuess("1,234.5"),1234.5);assert.equal(numericGuess("0"),0);assert.equal(numericGuess("1,2"),null);assert.equal(numericGuess("Infinity"),null);assert.deepEqual(legacyTieBreaker({rounds:[{title:"Tie Breaker",scoringRules:"Tie-break only; no points",questions:[{text:"How many?",answer:"63.1 m",points:0}]}]}),config);assert.equal(legacyTieBreaker({rounds:[{title:"Tie Breaker",questions:[{text:"How many?",answer:"63.1 m",points:1}]}]}),null);});
test("exact decimal distances distinguish large adjacent numbers",()=>{
  const tie={question:"Number?",answer:"9000000000000000",teamIds:["a","b"],guesses:{a:"9000000000000001",b:"9000000000000002"}};
  assert.equal(tieResult(tie).winnerId,"a");
  assert.equal(numericGuess("1".repeat(65)),null);
});

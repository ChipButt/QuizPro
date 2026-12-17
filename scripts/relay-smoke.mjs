import assert from "node:assert/strict";
import {RelayPeer,RELAY_URL} from "../src/utils/relayPeer.js";
const store=new Map();
Object.defineProperty(globalThis,"localStorage",{value:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)},configurable:true});
const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v%32]).join("");
const peerId="quizpro-"+code.toLowerCase();
const token=crypto.randomUUID().replaceAll("-","");
const token2=crypto.randomUUID().replaceAll("-","");
const host=new RelayPeer(peerId);
const wait=(obj,event,ms=8000)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("Timeout: "+event)),ms);obj.on(event,(...args)=>{clearTimeout(timer);resolve(args[0]);});});
const peers=[];
try {
  host.setAllowedTokens([token,token2]);
  await wait(host,"open");
  console.log("Host registered",code);
  for(const teamToken of [token,token2]){
    const client=new RelayPeer();peers.push(client);
    await wait(client,"open");
    const incoming=wait(host,"connection");
    const clientConn=client.connect(peerId,{teamToken});
    const opened=wait(clientConn,"open");
    const hostConn=await incoming;
    await opened;
    const hello=wait(hostConn,"data");
    clientConn.send({type:"hello",teamToken});
    assert.deepEqual(await hello,{type:"hello",teamToken});
    const data=wait(clientConn,"data");
    hostConn.send({type:"snapshot",team:{token:teamToken},live:{teamScreen:"lobby"}});
    assert.equal((await data).team.token,teamToken);
    const answer=wait(hostConn,"data");
    clientConn.send({type:"save-answer",questionId:"test",text:"answer"});
    assert.equal((await answer).text,"answer");
    const tie=wait(hostConn,"data");clientConn.send({type:"tie-breaker-guess",id:"test",value:"1"});assert.equal((await tie).value,"1");
    console.log("Team handshake, snapshot, answer, tie-breaker passed");
  }
  const invalid=new RelayPeer();peers.push(invalid);
  await wait(invalid,"open");
  const bad=invalid.connect(peerId,{teamToken:"notavalidteamtoken"});
  await Promise.race([wait(invalid,"error"),wait(bad,"close")]);
  console.log("Unauthorized player rejected");
} finally {
  peers.forEach(peer=>peer.destroy());host.destroy();
}

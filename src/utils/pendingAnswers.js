export function reconcilePendingAnswers(pending, snapshot) {
  if (!snapshot?.team) return { pending, send:[] };
  const round=snapshot.round;
  const next={...pending};
  const send=[];
  for(const [id,entry] of Object.entries(pending)){
    if(entry.failed)continue;
    const actual=String(snapshot.teamAnswers?.[id]?.text ?? "").trim();
    const question=round?.questions?.find(q=>q.id===id);
    // Acknowledgement requires that the host actually supplied this round/question.
    if(question && round.id===entry.roundId && actual===entry.text.trim()){delete next[id];continue;}
    if(round?.id!==entry.roundId || snapshot.live?.teamScreen==="finished" || round?.forceLocked || round?.teamLocked || question?.revealed || (snapshot.live?.timerActive && Number(snapshot.live.timerEndsAt)<=Date.now())){
      next[id]={...entry,failed:true};
    } else if(question) send.push({type:"save-answer",questionId:id,text:entry.text});
  }
  return {pending:next,send};
}
export function readPendingAnswers(key) {
  try { const value=JSON.parse(localStorage.getItem(key)||"{}");return value && typeof value==="object" && !Array.isArray(value)?value:{}; } catch {return {};}
}
export function writePendingAnswers(key,value) {
  try { if(Object.keys(value).length) localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);return true; } catch {return false;}
}

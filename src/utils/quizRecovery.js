// Live answers and session identity are checkpointed separately from bulky media.
export const CHECKPOINT_KEY = "quizpro-session-checkpoint-v3";
export const LEGACY_STATE_KEY = "quizmaster-pro-state-v2";
const DB_NAME = "quizpro-recovery-v3";
const STORE = "recovery";

export function stripEmbeddedMedia(value) {
  if (typeof value === "string") return value.startsWith("data:") ? "" : value;
  if (Array.isArray(value)) return value.map(stripEmbeddedMedia);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stripEmbeddedMedia(item)]));
}

export function libraryOf(state) {
  return { quizzes: state.quizzes || [], roundLibrary: state.roundLibrary || [], media: state.media || [] };
}

export function makeCheckpoint(state, revision) {
  const { quizzes, roundLibrary, media, ...session } = state;
  const activeQuiz = quizzes?.find(q => q.id === state.live?.quizId) ?? null;
  return { version:3, revision, session, activeQuiz: activeQuiz ? stripEmbeddedMedia(activeQuiz) : null };
}

export function decodeCheckpoint(raw) {
  try {
    const data = JSON.parse(raw || "null");
    return data?.version === 3 && Number.isFinite(data.revision) && data.session?.live ? data : null;
  } catch { return null; }
}

export function recoverState(legacy, local, disk, library) {
  const checkpoint = [local, disk].filter(Boolean).sort((a,b) => b.revision - a.revision)[0];
  if (!checkpoint) return legacy;
  const source = library || libraryOf(legacy || {});
  let quizzes = source.quizzes || [];
  // A checkpoint can survive even if its asynchronous library write did not.
  if (checkpoint.activeQuiz && !quizzes.some(q => q.id === checkpoint.activeQuiz.id)) {
    quizzes = [...quizzes, checkpoint.activeQuiz];
  }
  return { ...source, quizzes, ...checkpoint.session };
}

let dbPromise;
function database() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) return reject(new Error("IndexedDB unavailable"));
      const request = indexedDB.open(DB_NAME,1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        const db=request.result;
        db.onversionchange=()=>{db.close();dbPromise=undefined;};
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Local recovery database is blocked"));
    }).catch(error => { dbPromise = undefined; throw error; });
  }
  return dbPromise;
}

export async function readRecovery() {
  const db = await database();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction(STORE,"readonly");
    const store=transaction.objectStore(STORE);
    const checkpoint=store.get("checkpoint");
    const library=store.get("library");
    transaction.oncomplete=()=>resolve({checkpoint:checkpoint.result,library:library.result});
    transaction.onerror=()=>reject(transaction.error);
    transaction.onabort=()=>reject(transaction.error || new Error("Recovery read aborted"));
  });
}

export async function writeRecovery(checkpoint, library) {
  const db = await database();
  return new Promise((resolve,reject) => {
    const transaction=db.transaction(STORE,"readwrite");
    const store=transaction.objectStore(STORE);
    store.put(checkpoint,"checkpoint");
    if(library) store.put(library,"library");
    transaction.oncomplete=resolve;
    transaction.onerror=()=>reject(transaction.error);
    transaction.onabort=()=>reject(transaction.error || new Error("Recovery write aborted"));
  });
}

export function exportRecovery(state) {
  const data=new Blob([JSON.stringify({format:"QuizPro recovery",version:1,exportedAt:new Date().toISOString(),state})],{type:"application/json"});
  const url=URL.createObjectURL(data);
  const anchor=document.createElement("a");
  anchor.href=url;
  anchor.download="QuizPro-"+(state.live?.sessionCode || "backup")+".json";
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

export function parseRecoveryFile(text) {
  const data=JSON.parse(text);
  const state=data?.state;
  if(data?.format!=="QuizPro recovery" || data.version!==1 || !state?.live || !Array.isArray(state.quizzes) || !Array.isArray(state.teams) || !state.answers || typeof state.answers!=="object" || !Array.isArray(state.media) || !Array.isArray(state.roundLibrary)) throw new Error("This is not a valid QuizPro recovery file.");
  if(state.live.sessionActive && (!/^[A-Z0-9]{6}$/i.test(state.live.sessionCode||"") || !state.quizzes.some(q=>q.id===state.live.quizId))) throw new Error("This recovery file is missing the active quiz or session.");
  return state;
}

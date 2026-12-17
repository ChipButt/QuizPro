import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createInitialState } from "../data/seed.js";
import { CHECKPOINT_KEY, LEGACY_STATE_KEY, decodeCheckpoint, libraryOf, makeCheckpoint, readRecovery, recoverState, writeRecovery } from "../utils/quizRecovery.js";

function normalizeStoredState(stored) {
  const initial=createInitialState();
  const next=stored && typeof stored==="object" ? stored : {};
  return {
    ...initial,...next,
    live:{...initial.live,...(next.live ?? {}),
      revealedQuestions:{...(next.live?.revealedQuestions ?? {})},
      revealedRounds:{...(next.live?.revealedRounds ?? {})},
      forceLockedRounds:{...(next.live?.forceLockedRounds ?? {})},
      audio:{...initial.live.audio,...(next.live?.audio ?? {})}},
    quizzes:Array.isArray(next.quizzes)?next.quizzes:[],
    roundLibrary:Array.isArray(next.roundLibrary)?next.roundLibrary:[],
    media:Array.isArray(next.media)?next.media:[],
    teams:Array.isArray(next.teams)?next.teams:[],
    teamRoundLocks:next.teamRoundLocks && typeof next.teamRoundLocks==="object"?next.teamRoundLocks:{},
    answers:next.answers && typeof next.answers==="object"?next.answers:{},
  };
}

function readLocal() {
  let legacy=null, checkpoint=null;
  try { legacy=JSON.parse(localStorage.getItem(LEGACY_STATE_KEY)||"null"); } catch {}
  try { checkpoint=decodeCheckpoint(localStorage.getItem(CHECKPOINT_KEY)); } catch {}
  return {legacy,checkpoint};
}

export function useQuizState() {
  const [state,setState]=useState(null);
  const [storageError,setStorageError]=useState("");
  const [backupStatus,setBackupStatus]=useState("loading");
  const ref=useRef(null);
  const revision=useRef(0);
  const savedLibrary=useRef(null);
  const saving=useRef(Promise.resolve());
  const lastWrite=useRef(0);
  const localOkay=useRef(false);
  const dbOkay=useRef(false);
  const [recovered,setRecovered]=useState(false);

  const persist=useCallback(next=>{
    const rev=Math.max(Date.now(),revision.current+1);
    revision.current=rev;
    const checkpoint=makeCheckpoint(next,rev);
    let syncOkay=false;
    try {localStorage.setItem(CHECKPOINT_KEY,JSON.stringify(checkpoint));syncOkay=true;} catch {}
    localOkay.current=syncOkay;
    const library=libraryOf(next);
    // Local checkpoint is committed before React renders or sends acknowledgements.
    setBackupStatus("saving");
    lastWrite.current=rev;
    saving.current=saving.current.catch(()=>{}).then(async()=>{
      const previous=savedLibrary.current;
      const changed=!previous || previous.quizzes!==library.quizzes || previous.roundLibrary!==library.roundLibrary || previous.media!==library.media;
      await writeRecovery(checkpoint,changed?library:undefined);
      if(changed)savedLibrary.current=library;
    }).then(()=>{
      dbOkay.current=true;
      if(lastWrite.current!==rev)return;
      setBackupStatus(syncOkay?"saved":"disk-only");
      setStorageError(syncOkay?"":"Fast recovery storage is unavailable. The device backup is saved; avoid refreshing while the backup says Saving.");
    }).catch(()=>{
      dbOkay.current=false;
      savedLibrary.current=null;
      if(lastWrite.current!==rev)return;
      setBackupStatus(syncOkay?"limited":"error");
      setStorageError(syncOkay?"Session and scores are saved locally, but full media backup is unavailable. Download a recovery file before refreshing.":"Recovery storage is unavailable. Download a recovery file now; refreshing may lose your session.");
    });
  },[]);

  useEffect(()=>{
    let cancelled=false;
    const {legacy,checkpoint}=readLocal();
    // Never mount the live host or shared library over empty defaults before recovery.
    const load=async()=>{
      let disk={};
      try{disk=await readRecovery();}catch{}
      if(cancelled)return;
      revision.current=Math.max(checkpoint?.revision||0,disk.checkpoint?.revision||0);
      const restored=normalizeStoredState(recoverState(legacy,checkpoint,disk.checkpoint,disk.library));
      ref.current=restored;
      setRecovered(Boolean(restored.live?.sessionActive));
      setState(restored);
      persist(restored);
    };
    load();
    return()=>{cancelled=true;};
  },[persist]);

  const updateState=useCallback(updater=>{
    const current=ref.current;
    if(!current)return;
    // Existing actions return immutable complete states; preserve unchanged
    // references so a single answer no longer broadcasts every team snapshot.
    const next=typeof updater==="function"?updater(current):updater;
    if(!next || next===current)return;
    ref.current=next;
    persist(next);
    setState(next);
  },[persist]);

  const resetState=useCallback(()=>updateState(createInitialState()),[updateState]);

  useEffect(()=>{
    const handleBeforeUnload=event=>{
      if(ref.current?.live?.sessionActive && (!localOkay.current || !dbOkay.current)){
        event.preventDefault();
        event.returnValue="";
      }
    };
    window.addEventListener("beforeunload",handleBeforeUnload);
    return()=>window.removeEventListener("beforeunload",handleBeforeUnload);
  },[]);

  return useMemo(()=>({state,updateState,resetState,storageError,backupStatus,recovered}),[state,updateState,resetState,storageError,backupStatus,recovered]);
}

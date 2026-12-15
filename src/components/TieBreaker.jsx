import { useState } from "react";
import { createId, computeLeaderboard } from "../utils/quiz.js";
import { changeTiePhase, legacyTieBreaker, numericGuess, resolvedTieWinner, saveTieGuess, startTieBreaker, tieBreakerReady, tieResult, topTiedTeams, validTieBreaker } from "../utils/tieBreaker.js";
import "../tie-breaker.css";

function TieFields({ config, change }) {
  return <div className="tie-fields">
    <label>Question<textarea rows={2} value={config.question ?? ""} onChange={e => change({ question: e.target.value })} /></label>
    <label>Correct numerical answer<input inputMode="decimal" value={config.answer ?? ""} onChange={e => change({ answer: e.target.value })} /></label>
    <label>Units (optional)<input value={config.units ?? ""} onChange={e => change({ units: e.target.value })} placeholder="e.g. metres" /></label>
  </div>;
}

export function TieBreakerBuilder({ quiz, state, updateState }) {
  const config = quiz.tieBreaker;
  const legacy = legacyTieBreaker(quiz);
  const inUse = state.live?.sessionActive && state.live?.quizId === quiz.id;
  const update = fn => updateState(s => ({ ...s, quizzes: s.quizzes.map(q => q.id === quiz.id ? fn(q) : q) }));
  const set = patch => update(q => ({ ...q, tieBreaker: { ...q.tieBreaker, ...patch } }));
  return <section className="tie-builder">
    <div className="tie-heading"><h2>Tie-breaker</h2>
      {config ? <button type="button" className="danger-soft-button compact" onClick={() => {
        if (window.confirm("Remove this tie-breaker from the saved quiz?")) update(q => { const { tieBreaker, ...rest } = q; return rest; });
      }}>Remove</button> : !legacy ? <button type="button" className="ghost-button compact" onClick={() => set({ question: "", answer: "", units: "" })}>+ Add tie-breaker</button> : null}
    </div>
    {legacy ? <><p>This quiz already has a zero-point tie-breaker round. Convert it to the dedicated option without changing its question or the scored rounds.</p>
      <button type="button" className="primary-button compact" disabled={inUse} onClick={() => {
        if (window.confirm("Convert the final zero-point round to the dedicated tie-breaker?")) update(q => {
          const found = legacyTieBreaker(q);
          return found ? { ...q, tieBreaker: found, rounds: q.rounds.slice(0, -1) } : q;
        });
      }}>Convert existing tie-breaker</button>{inUse ? <p>Finish the live session before converting.</p> : null}</> :
      config ? <><TieFields config={config} change={set} /><p>{validTieBreaker(config) ? "Ready · closest answer wins · no quiz points." : "Enter a question and a valid numerical answer."}</p></> :
      <p>Optional closest-answer question, outside the scored rounds.</p>}
  </section>;
}

function GuessForm({ current, units, disabled, save, label = "Submit guess" }) {
  const [value, setValue] = useState(current ?? "");
  const [submitted, setSubmitted] = useState(null);
  const acknowledged = submitted !== null && numericGuess(current) === numericGuess(submitted);
  return <form className="tie-guess" onSubmit={e => {
    e.preventDefault();
    if (disabled || numericGuess(value) === null) return;
    setSubmitted(value); save(value);
  }}>
    <label>Numerical guess {units ? "(" + units + ")" : ""}
      <input inputMode="decimal" autoComplete="off" value={value} disabled={disabled} onChange={e => { setValue(e.target.value); setSubmitted(null); }} />
    </label>
    <button className="primary-button compact" disabled={disabled || numericGuess(value) === null} type="submit">{label}</button>
    {acknowledged ? <small role="status">Guess saved</small> : submitted !== null ? <small role="status">Awaiting confirmation…</small> : current ? <small>Saved: {current}</small> : null}
  </form>;
}

export function HostTieBreaker({ state, quiz, updateState }) {
  const [draft, setDraft] = useState(() => ({ question: "", answer: "", units: "", ...quiz.tieBreaker }));
  const tie = state.live?.tieBreaker;
  const visible = state.live?.teamScreen === "tie_breaker";
  const leaderboard = computeLeaderboard(state);
  const tied = topTiedTeams(leaderboard);
  const ready = tieBreakerReady(state, quiz);
  const result = tieResult(tie);
  const winner = resolvedTieWinner(state, leaderboard);
  const updateDraft = patch => setDraft(d => ({ ...d, ...patch }));
  const canStart = ready && tied.length > 1 && validTieBreaker(draft);
  const active = tie && ["open", "locked"].includes(tie.phase);
  return <section className="host-screen-preview tie-host">
    <div className="tie-heading"><h2>Tie-breaker</h2><span>Closest answer wins · 0 points</span></div>
    {!ready ? <p>Finish revealing and marking all scored rounds first.</p> : tied.length < 2 ? <p>No tie for first place.</p> : <p>Tied on {tied[0].score} {tied[0].score === 1 ? "point" : "points"}: {tied.map(t => t.name || "Unnamed team").join(", ")}</p>}
    {!active && !winner ? <><TieFields config={draft} change={updateDraft} />
      <button type="button" className="primary-button" disabled={!canStart} onClick={() => {
        if (tie?.phase === "revealed" && tie.question === String(draft.question).trim()) { window.alert("Use a different question for another attempt."); return; }
        updateState(s => startTieBreaker(s, quiz, computeLeaderboard(s), draft, createId("tie")));
      }}>{tie ? "Start another tie-breaker" : "Push tie-breaker to teams"}</button></> : null}
    {tie ? <div className="tie-result">
      <h3>{tie.question}</h3><p>Correct answer: {tie.answer} {tie.units}</p>
      {!visible && active ? <button className="primary-button" onClick={() => updateState(s => ({ ...s, live: { ...s.live, teamScreen: "tie_breaker", timerActive: false, timerEndsAt: 0, timerRoundId: "" } }))}>Resume tie-breaker screen</button> : null}
      {tie.teamIds.map(id => {
        const team = state.teams.find(t => t.id === id);
        const entry = result.entries.find(e => e.id === id);
        return <div key={id} className="tie-team-row"><strong>{team?.name || "Unnamed team"}</strong>
          {tie.phase === "open" && visible ? <GuessForm key={tie.id + ":" + id + ":" + (tie.guesses[id] ?? "")} current={tie.guesses[id]} units={tie.units} label="Save manual guess" save={v => updateState(s => saveTieGuess(s, id, tie.id, v))} /> :
            <span>{entry ? entry.guess + " · difference " + Number(entry.distance.toPrecision(12)) : "No guess"}</span>}
        </div>;
      })}
      {tie.phase === "open" && visible ? <button className="primary-button" disabled={!result.entries.length} onClick={() => {
        if (result.entries.length < tie.teamIds.length && !window.confirm("Some tied teams have not submitted. Lock the guesses anyway?")) return;
        updateState(s => changeTiePhase(s, "locked"));
      }}>Lock guesses ({result.entries.length}/{tie.teamIds.length})</button> : null}
      {tie.phase === "locked" && visible ? <button className="primary-button" onClick={() => updateState(s => changeTiePhase(s, "revealed"))}>Reveal answer and result</button> : null}
      {tie.phase === "revealed" ? <p role="status">{winner ? (state.teams.find(t => t.id === winner)?.name || "Unnamed team") + " wins the tie-breaker. Quiz points unchanged." : "No unique winner for the current standings. Use a new question."}</p> : null}
      <button className="ghost-button compact" onClick={() => {
        if (!window.confirm("Discard this tie-breaker result and return teams to the leaderboard?")) return;
        updateState(s => ({ ...s, live: { ...s.live, tieBreaker: null, teamScreen: "leaderboard" } }));
      }}>Discard tie-breaker</button>
    </div> : null}
  </section>;
}

export function TeamTieBreaker({ tie, team, status, send }) {
  if (!tie) return <section className="team-card live-team-card tie-team"><h1>Tie-breaker</h1><p>Waiting for the quizmaster.</p></section>;
  return <section className="team-card live-team-card tie-team">
    <h1>Tie-breaker</h1>
    {tie.eligible || tie.phase === "revealed" ? <h2>{tie.question}</h2> : <p>Teams tied for first place are playing a tie-breaker. Please wait.</p>}
    {tie.eligible && tie.phase === "open" ? <><p>Closest answer wins. No quiz points are added.</p><GuessForm key={tie.id} current={tie.guess} units={tie.units} disabled={status !== "online"} save={value => send({ type: "tie-breaker-guess", id: tie.id, value })} /></> : null}
    {tie.eligible && tie.phase === "locked" ? <p>Guesses locked. {tie.guess ? "Your guess: " + tie.guess : "No guess submitted."}</p> : null}
    {tie.phase === "revealed" ? <><p>Correct answer: <strong>{tie.answer} {tie.units}</strong></p>
      {tie.eligible && tie.guess ? <p>Your guess: {tie.guess}</p> : null}
      <h2>{tie.winnerId ? tie.winnerId === team.id ? "You won the tie-breaker!" : (tie.winnerName || "A tied team") + " wins!" : "Still tied"}</h2>
      <p>{tie.winnerId ? "Quiz points remain unchanged." : "Waiting for another tie-breaker."}</p></> : null}
  </section>;
}

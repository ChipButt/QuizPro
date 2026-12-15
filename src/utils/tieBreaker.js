// Tie-breakers are deliberately outside rounds, answers and point totals.
export function numericGuess(value) {
  const raw = String(value ?? "").trim();
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+(?:\.\d*)?|\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return null;
  const number = Number(raw.replace(/,/g, ""));
  return Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER ? number : null;
}

export function validTieBreaker(config) {
  return Boolean(String(config?.question ?? "").trim() && numericGuess(config?.answer) !== null);
}

export function legacyTieBreaker(quiz) {
  const round = quiz?.rounds?.at(-1);
  const q = round?.questions?.[0];
  if (quiz?.tieBreaker || !round || !/^tie[ -]?breaker$/i.test(String(round.title).trim()) ||
      round.questions.length !== 1 || q?.points !== 0 ||
      !/tie-break only/i.test(String(round.scoringRules ?? ""))) return null;
  const raw = String(q.answer ?? "").trim();
  const match = raw.match(/^([+-]?(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+))(?:\s+(.+))?$/);
  if (!match || numericGuess(match[1]) === null || !String(q.text ?? "").trim()) return null;
  return { question: q.text, answer: match[1], units: match[2] || q.units || "" };
}

export function topTiedTeams(leaderboard) {
  const first = leaderboard[0];
  return first ? leaderboard.filter(team => team.score === first.score) : [];
}

export function tieBreakerReady(state, quiz) {
  const rounds = quiz?.rounds ?? [];
  return rounds.length > 0 && rounds.every(round => {
    const questions = round.questions ?? [];
    return questions.length > 0 &&
      (state.live?.revealedRounds?.[round.id] || questions.every(q => state.live?.revealedQuestions?.[q.id])) &&
      questions.every(q => Object.values(state.answers?.[q.id] ?? {}).every(a => a.score != null && Number.isFinite(Number(a.score))));
  });
}

export function startTieBreaker(state, quiz, leaderboard, config, id) {
  const tied = topTiedTeams(leaderboard);
  if (!state.live?.sessionActive || !validTieBreaker(config) || !tieBreakerReady(state, quiz) || tied.length < 2 || !id) return state;
  return { ...state, live: { ...state.live, teamScreen: "tie_breaker", timerActive: false,
    timerEndsAt: 0, timerRoundId: "", timerDurationSeconds: 0, finalRevealCount: 0,
    tieBreaker: { id, phase: "open", question: String(config.question).trim(),
      answer: String(config.answer).trim(), units: String(config.units ?? "").trim(),
      teamIds: tied.map(t => t.id), score: tied[0].score, guesses: {} } } };
}

export function saveTieGuess(state, teamId, id, value) {
  const tie = state.live?.tieBreaker;
  if (!state.live?.sessionActive || state.live.teamScreen !== "tie_breaker" || tie?.phase !== "open" ||
      tie.id !== id || !tie.teamIds.includes(teamId) || !state.teams.some(t => t.id === teamId)) return state;
  const number = numericGuess(value);
  if (number === null) return state;
  return { ...state, live: { ...state.live, tieBreaker: { ...tie, guesses: { ...tie.guesses, [teamId]: String(value).trim() } } } };
}

export function tieResult(tie) {
  if (!tie || !validTieBreaker(tie)) return { entries: [], winnerId: null, closestIds: [] };
  const target = numericGuess(tie.answer);
  const entries = tie.teamIds.flatMap(id => {
    const guess = numericGuess(tie.guesses?.[id]);
    return guess === null ? [] : [{ id, guess, distance: Math.abs(guess - target) }];
  }).sort((a,b) => a.distance - b.distance);
  if (!entries.length) return { entries, winnerId: null, closestIds: [] };
  // Account for the rounding error introduced by floating point subtraction.
  const best = entries[0];
  const closestIds = entries.filter(e => Math.abs(e.distance - best.distance) <=
    2 * Number.EPSILON * Math.max(1, Math.abs(target), Math.abs(e.guess), Math.abs(best.guess))).map(e => e.id);
  return { entries, closestIds, winnerId: closestIds.length === 1 ? closestIds[0] : null };
}

export function changeTiePhase(state, phase) {
  const tie = state.live?.tieBreaker;
  if (!state.live?.sessionActive || !tie || state.live.teamScreen !== "tie_breaker") return state;
  if (phase === "locked" && (tie.phase !== "open" || !tieResult(tie).entries.length)) return state;
  if (phase === "revealed" && tie.phase !== "locked") return state;
  if (!["locked", "revealed"].includes(phase)) return state;
  return { ...state, live: { ...state.live, tieBreaker: { ...tie, phase } } };
}

export function resolvedTieWinner(state, leaderboard) {
  const tie = state.live?.tieBreaker;
  const tied = topTiedTeams(leaderboard);
  if (tie?.phase !== "revealed" || tied.length < 2 || tied[0].score !== tie.score ||
      tied.length !== tie.teamIds.length || !tied.every(t => tie.teamIds.includes(t.id))) return null;
  return tieResult(tie).winnerId;
}

export function orderByTieBreaker(state, leaderboard) {
  const winner = resolvedTieWinner(state, leaderboard);
  if (!winner) return leaderboard;
  return [...leaderboard.filter(t => t.id === winner), ...leaderboard.filter(t => t.id !== winner)];
}

export function publicTieBreaker(state, team) {
  const tie = state.live?.tieBreaker;
  if (!tie || state.live.teamScreen !== "tie_breaker" || !team) return null;
  const eligible = tie.teamIds.includes(team.id);
  const revealed = tie.phase === "revealed";
  const winner = revealed ? tieResult(tie).winnerId : null;
  return { id: tie.id, phase: tie.phase, eligible, question: eligible || revealed ? tie.question : "",
    units: tie.units, guess: eligible ? tie.guesses?.[team.id] ?? "" : "",
    ...(revealed ? { answer: tie.answer, winnerId: winner, winnerName: state.teams.find(t => t.id === winner)?.name ?? "" } : {}) };
}

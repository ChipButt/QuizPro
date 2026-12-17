import { TeamTieBreaker } from "./TieBreaker.jsx";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Lock,
  RotateCcw,
  Trophy,
  Volume2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveTeamNetwork } from "../hooks/useLiveTeamNetwork.js";
const QUIZ_IN_LOGO_SOURCE = "/QuizPro/Quiz%20In%20Logo.png";

function QuizInLogo({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let cancelled = false;
    const image = new Image();
    image.decoding = "async";
    image.src = QUIZ_IN_LOGO_SOURCE;

    image.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const maxWidth = 1024;
      const scale = Math.min(1, maxWidth / image.naturalWidth);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      const pixels = context.getImageData(0, 0, width, height);
      const data = pixels.data;

      for (let index = 0; index < data.length; index += 4) {
        const red = data[index];
        const green = data[index + 1];
        const blue = data[index + 2];
        const dominance = green - Math.max(red, blue);

        if (green > 115 && dominance > 38) {
          if (green > 175 && dominance > 82 && red < 150 && blue < 150) {
            data[index + 3] = 0;
          } else {
            const alpha = Math.max(0, Math.min(255, 255 - ((dominance - 38) / 44) * 255));
            data[index + 3] = Math.min(data[index + 3], alpha);
            if (alpha > 0) data[index + 1] = Math.min(green, Math.max(red, blue));
          }
        }
      }

      context.putImageData(pixels, 0, 0);
    };

    return () => {
      cancelled = true;
      image.onload = null;
    };
  }, []);

  return <canvas ref={canvasRef} className={className} role="img" aria-label="Quiz In" />;
}

function TeamChrome({ children, status, keyboardActive = false, rail = null, pageClass = "" }) {
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    root.classList.add("quiz-taker-active");
    body?.classList.add("quiz-taker-active");
    const responsive=pageClass.includes("quiz-flow-v2");
    if(responsive){root.classList.add("quiz-flow-root");body?.classList.add("quiz-flow-root");}

    return () => {
      root.classList.remove("quiz-taker-active");
      body?.classList.remove("quiz-taker-active");
      root.classList.remove("quiz-flow-root");
      body?.classList.remove("quiz-flow-root");
    };
  }, [pageClass]);

  const connectionLabel = status === "online"
    ? "Connected to Quiz Host"
    : status === "reconnecting"
      ? "Reconnecting to Quiz Host"
      : status === "connecting"
        ? "Connecting to Quiz Host"
        : "Quiz Host connection unavailable";

  return (
    <main className={`team-page live-team-page ${pageClass} ${keyboardActive ? "keyboard-active-page" : ""}`}>
      <div className={`phone-shell live-phone-shell ${pageClass} ${keyboardActive ? "keyboard-active" : ""}`}>
        <header className="phone-topbar live-phone-topbar">
          <QuizInLogo className="team-global-logo" />
        </header>
        {children}
        {rail}
        <div className={`team-connection-note ${status === "online" ? "connected" : "not-connected"}`}>
          {connectionLabel}
        </div>
      </div>
    </main>
  );
}

function LeaderboardRail({ leaderboard, ownId }) {
  const teams = leaderboard ?? [];
  return (
    <aside className="gs-rail">
      <div className="gs-rail-head">
        <Trophy size={26} />
        <h2>Leaderboard</h2>
      </div>
      {teams.length ? (
        <ol className="gs-rankings">
          {teams.map((team, index) => (
            <li key={team.id} className={team.id === ownId ? "ours" : ""}>
              <span>{index + 1}</span>
              <strong>{team.name || "Unnamed team"}</strong>
              <b>{formatScore(team.score)}</b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="gs-rail-empty">Scores appear once the quizmaster releases them.</p>
      )}
    </aside>
  );
}

function useCountdown(endsAt, active) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active || !endsAt) {
      setSeconds(0);
      return undefined;
    }
    const tick = () => setSeconds(Math.max(0, Math.ceil((Number(endsAt) - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [active, endsAt]);
  return seconds;
}

function useVisibleViewportHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      const height = Math.max(320, Math.round(viewport?.height ?? window.innerHeight));
      document.documentElement.style.setProperty("--team-visible-height", `${height}px`);
      const focused=document.activeElement;
      if(focused?.matches?.(".quiz-flow-answer-input, .quiz-flow-name-input")){
        requestAnimationFrame(()=>{
          const rect=focused.getBoundingClientRect();
          const bottom=(viewport?.offsetTop??0)+(viewport?.height??window.innerHeight);
          if(rect.bottom>bottom-12) focused.scrollIntoView({block:"nearest",behavior:"instant"});
        });
      }
    };

    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.documentElement.style.removeProperty("--team-visible-height");
    };
  }, []);
}

function formatScore(value) {
  const number = Number(value ?? 0);
  return Number.isInteger(number) ? String(number) : number.toFixed(1).replace(/\.0$/, "");
}

function ConnectionScreen({ status, error, retryConnection }) {
  return <TeamChrome status={status} pageClass="quiz-flow-v2">
    <section className="quiz-flow-card quiz-connection-card" role="status">
      {status === "error" ? <WifiOff size={38}/> : <Wifi size={38}/>}
      <h1>{status === "error" ? "Team link unavailable" : "Connecting to the quiz…"}</h1>
      {error ? <p>{error}</p> : <p>Keep this page open. We'll reconnect automatically.</p>}
      {retryConnection ? <button className="quiz-flow-primary" type="button" onClick={retryConnection}>Try again</button> : null}
    </section>
  </TeamChrome>;
}

function SessionFinishedScreen({ status }) {
  return (
    <TeamChrome status={status}>
      <section className="team-card live-team-card session-finished-card">
        <QuizInLogo className="session-finished-logo" />
        <div className="session-finished-trophy" aria-hidden="true"><Trophy size={42} /></div>
        <h1>Thanks for playing!</h1>
        <p>I hope you had fun! See you at the next one!</p>
      </section>
    </TeamChrome>
  );
}

function TeamNameTableIcon() {
  return (
    <svg className="team-meta-svg" viewBox="0 0 72 72" aria-hidden="true">
      <defs>
        <linearGradient id="tableTop" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#36d7ff" />
          <stop offset="52%" stopColor="#0aa8ff" />
          <stop offset="100%" stopColor="#0869ee" />
        </linearGradient>
        <linearGradient id="tableLeg" x1="0" x2="1">
          <stop offset="0%" stopColor="#0877f2" />
          <stop offset="55%" stopColor="#18bfff" />
          <stop offset="100%" stopColor="#064cc9" />
        </linearGradient>
      </defs>
      <path className="team-icon-glow" d="M14 25c0-8 10-14 22-14s22 6 22 14-10 14-22 14-22-6-22-14Z" />
      <path className="team-table-leg" d="M22 37 18 58" />
      <path className="team-table-leg" d="M36 39v22" />
      <path className="team-table-leg" d="m50 37 4 21" />
      <ellipse cx="36" cy="25" rx="23" ry="13" fill="url(#tableTop)" />
      <ellipse cx="36" cy="23" rx="19" ry="8.5" fill="#49dbff" opacity=".42" />
      <path d="M17 27c5 7 33 10 39-1" fill="none" stroke="#0758d9" strokeWidth="4" strokeLinecap="round" opacity=".72" />
    </svg>
  );
}

function TeamNamePlayersIcon() {
  return (
    <svg className="team-meta-svg" viewBox="0 0 72 72" aria-hidden="true">
      <defs>
        <linearGradient id="peopleBlue" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#38d9ff" />
          <stop offset="45%" stopColor="#109fff" />
          <stop offset="100%" stopColor="#0752dc" />
        </linearGradient>
      </defs>
      <circle className="team-icon-glow-fill" cx="19" cy="28" r="9" />
      <circle className="team-icon-glow-fill" cx="53" cy="28" r="9" />
      <circle className="team-icon-glow-fill" cx="36" cy="22" r="12" />
      <path className="team-icon-glow-fill" d="M8 55c0-11 5-18 13-18s13 7 13 18v5H8Z" />
      <path className="team-icon-glow-fill" d="M38 55c0-11 5-18 13-18s13 7 13 18v5H38Z" />
      <path className="team-icon-glow-fill" d="M18 57c0-15 7-24 18-24s18 9 18 24v6H18Z" />
      <circle cx="19" cy="28" r="8" fill="url(#peopleBlue)" />
      <circle cx="53" cy="28" r="8" fill="url(#peopleBlue)" />
      <circle cx="36" cy="22" r="11" fill="url(#peopleBlue)" />
      <path d="M9 55c0-10 5-17 12-17s12 7 12 17v4H9Z" fill="url(#peopleBlue)" />
      <path d="M39 55c0-10 5-17 12-17s12 7 12 17v4H39Z" fill="url(#peopleBlue)" />
      <path d="M19 57c0-14 6-23 17-23s17 9 17 23v5H19Z" fill="url(#peopleBlue)" />
      <path d="M29 13c3-3 11-4 15 0" fill="none" stroke="#7ceaff" strokeWidth="3" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

function TeamNamePencilIcon() {
  return (
    <svg className="team-name-pencil-svg" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="pencilBlue" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#54e4ff" />
          <stop offset="48%" stopColor="#159fff" />
          <stop offset="100%" stopColor="#0753db" />
        </linearGradient>
        <linearGradient id="pencilMetal" x1="0" x2="1">
          <stop offset="0%" stopColor="#d6edff" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#85bff1" />
        </linearGradient>
      </defs>
      <g transform="rotate(-43 32 32)">
        <path d="M27 10h10a5 5 0 0 1 5 5v31H22V15a5 5 0 0 1 5-5Z" fill="url(#pencilBlue)" />
        <path d="M22 19h20v7H22Z" fill="url(#pencilMetal)" />
        <path d="m22 46 10 14 10-14Z" fill="#f7e8d4" />
        <path d="m28 54 4 6 4-6Z" fill="#0a42a5" />
        <path d="M27 12h4v31h-4Z" fill="#8bedff" opacity=".72" />
        <path d="M23 15a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v31" fill="none" stroke="#b9f4ff" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
      </g>
    </svg>
  );
}

function TeamNameScreen({ snapshot, send, status, legacy = false }) {
  const [name, setName] = useState("");

  function submit(event) {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    send({ type: "set-team-name", name: clean });
  }

  if (!legacy) return <TeamChrome status={status} pageClass="quiz-flow-v2">
    <section className="quiz-flow-card quiz-flow-name-card">
      <div className="quiz-flow-name-meta"><span>Table <strong>{snapshot.team?.table||"—"}</strong></span><span>Players <strong>{snapshot.team?.players||1}</strong></span></div>
      <Crown size={42}/>
      <h1>Give your team a name</h1>
      <form onSubmit={submit}>
        <label><span>Team name</span><input className="quiz-flow-name-input" value={name} onChange={e=>setName(e.target.value)} maxLength={60} autoComplete="off" enterKeyHint="done" placeholder="Your team name"/></label>
        <button className="quiz-flow-primary" disabled={!name.trim()||status!=="online"}><Lock size={18}/> Lock in team name</button>
      </form>
    </section>
  </TeamChrome>;
  return (
    <TeamChrome status={status} pageClass="team-name-screen">
      <section className="team-name-stage">
        <header className="team-name-hero">
          <span className="team-name-doodle question-mark" aria-hidden="true">?</span>
          <QuizInLogo className="quiz-in-logo-asset" />
        </header>

        <div className="team-name-meta-grid">
          <div className="team-name-meta-card">
            <span className="team-meta-icon coded-icon" aria-hidden="true"><TeamNameTableIcon /></span>
            <div>
              <span>TABLE</span>
              <strong>{snapshot.team?.table || "—"}</strong>
            </div>
          </div>

          <div className="team-name-meta-card">
            <span className="team-meta-icon coded-icon" aria-hidden="true"><TeamNamePlayersIcon /></span>
            <div>
              <span>PLAYERS</span>
              <strong>{snapshot.team?.players || 1}</strong>
            </div>
          </div>
        </div>

        <div className="team-name-prompt">
          <Crown className="team-name-crown" size={58} strokeWidth={2.7} />
          <h1>
            <span>Give your</span>
            <span><em>team</em> a name</span>
          </h1>
          <p>Something clever? Funny?<br />Or just your usual suspects?</p>
        </div>

        <form className="team-name-form team-name-form-v2" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="team-name">Team name</label>
          <div className="team-name-input-shell">
            <input
              id="team-name"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Team name..."
            />
            <span className="team-name-pencil-v2" aria-hidden="true"><TeamNamePencilIcon /></span>
          </div>
          <button className="team-name-lock-button" disabled={!name.trim()}>
            <Lock size={24} strokeWidth={3} />
            <span>LOCK IN TEAM NAME</span>
          </button>
        </form>

        <footer className="team-name-footer" aria-hidden="true">
          <span>PEOPLE</span><i /><span>QUESTIONS</span><i /><span>GOOD TIMES</span>
        </footer>
      </section>
    </TeamChrome>
  );
}


function WaitingScreen({ snapshot, status }) {
  const scores = snapshot.roundScores ?? [];
  const liveRoundIndex = Number(snapshot.live?.roundIndex ?? 0);
  const totalRounds = Number(snapshot.quiz?.totalRounds ?? 0);
  const screen = snapshot.live?.teamScreen ?? "lobby";
  const currentRoundComplete = Boolean(snapshot.round?.reviewComplete);
  const beforeFirstRound = liveRoundIndex === 0
    && Number(snapshot.live?.questionIndex ?? -1) < 0
    && scores.length === 0
    && !currentRoundComplete;
  const awaitingAnswerReview = screen === "round_locked";
  const afterFinalRound = false;
  const heading = awaitingAnswerReview
    ? "The Answers Will Be Revealed Soon"
    : afterFinalRound
      ? "The Results Will Be Announced Soon"
      : beforeFirstRound
        ? "The Quiz Will Begin Soon"
        : "The Next Round Will Start Soon";
  const upcomingRound = beforeFirstRound
    ? { number: liveRoundIndex + 1, title: snapshot.round?.title || `Round ${liveRoundIndex + 1}` }
    : snapshot.nextRound;

  return (
    <TeamChrome status={status}>
      <section className={`team-card live-team-card waiting-team-card ${beforeFirstRound ? "waiting-state-initial" : awaitingAnswerReview ? "waiting-state-review" : "waiting-state-between"} ${scores.length ? "waiting-has-scores" : "waiting-no-scores"}`}>
        <div className="waiting-team-banner">
          <div className="waiting-team-name">
            <span>TEAM NAME</span>
            <strong>{snapshot.team.name}</strong>
          </div>
          <div className="waiting-team-meta">
            <div><span>TABLE</span><strong>{snapshot.team.table || "—"}</strong></div>
            <div><span>PLAYERS</span><strong>{snapshot.team.players || 1}</strong></div>
          </div>
        </div>

        <div className="waiting-headline">
          {awaitingAnswerReview ? <span>ROUND COMPLETE</span> : afterFinalRound ? <span>QUIZ COMPLETE</span> : beforeFirstRound ? <span>GET READY</span> : null}
          <h1>{heading}</h1>
        </div>

        {!afterFinalRound && !awaitingAnswerReview && upcomingRound ? (
          <div className="waiting-next-round">
            <span>NEXT UP · ROUND {upcomingRound.number}</span>
            <strong>{upcomingRound.title}</strong>
            <small>Get ready. The Quizmaster will start the round shortly.</small>
          </div>
        ) : null}

        {scores.length ? (
          <div className="waiting-score-panel">
            <div className="waiting-score-heading">
              <div><span>COMPLETED ROUNDS</span><strong>Your scores so far</strong></div>
            </div>
            <div className="waiting-round-scores">
              {scores.map((round) => (
                <div className="waiting-round-score" key={round.id}>
                  <div><span>ROUND {round.number}</span><strong>{round.title}</strong></div>
                  <b>{formatScore(round.score)} <small>/ {formatScore(round.max)}</small></b>
                </div>
              ))}
            </div>
          </div>
        ) : null}

      </section>
    </TeamChrome>
  );
}

function LeaderboardScreen({ snapshot, status }) {
  const ownId = snapshot.team?.id;
  const teams = snapshot.leaderboard ?? [];
  return (
    <TeamChrome status={status}>
      <section className="team-card live-team-card team-leaderboard-card">
        <header className="leaderboard-regal-header">
          <div className="leaderboard-crown-mark" aria-hidden="true">
            <Crown size={28} />
          </div>
          <span className="leaderboard-kicker">OFFICIAL STANDINGS</span>
          <h1>Leaderboard</h1>
          <div className="leaderboard-rule" aria-hidden="true">
            <i />
            <Trophy size={16} />
            <i />
          </div>
          <p>{teams.length} {teams.length === 1 ? "TEAM" : "TEAMS"} IN THE RACE</p>
        </header>

        <div className="leaderboard-scroll-frame">
          {teams.length ? (
            <ol className="team-live-leaderboard">
              {teams.map((team, index) => (
                <li
                  key={team.id}
                  className={[
                    index === 0 ? "podium-first" : "",
                    index === 1 ? "podium-second" : "",
                    index === 2 ? "podium-third" : "",
                    team.id === ownId ? "ours" : "",
                  ].filter(Boolean).join(" ")}
                >
                  <span className="leaderboard-rank">{index + 1}</span>
                  <strong>{team.name || "Unnamed team"}</strong>
                  <b>{formatScore(team.score)}<small>PTS</small></b>
                </li>
              ))}
            </ol>
          ) : (
            <div className="leaderboard-empty-state">
              <Trophy size={28} />
              <strong>Standings are waiting to be released</strong>
              <span>The quizmaster will publish them here.</span>
            </div>
          )}
        </div>
      </section>
    </TeamChrome>
  );
}

function FinalTrophy({ place }) {
  const rankLabel = place === 1 ? "1st" : place === 2 ? "2nd" : "3rd";
  const metalId = `trophy-metal-${place}`;
  const bodyId = `trophy-body-${place}`;
  const baseId = `trophy-base-${place}`;
  const shadowId = `trophy-shadow-${place}`;

  return (
    <svg
      className="final-trophy-art"
      viewBox="0 0 200 230"
      role="img"
      aria-label={`${place === 1 ? "Gold" : place === 2 ? "Silver" : "Bronze"} trophy`}
    >
      <defs>
        <linearGradient id={metalId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--trophy-metal-light)" />
          <stop offset="42%" stopColor="var(--trophy-metal)" />
          <stop offset="100%" stopColor="var(--trophy-metal-dark)" />
        </linearGradient>
        <linearGradient id={bodyId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--trophy-metal-light)" />
          <stop offset="38%" stopColor="var(--trophy-metal)" />
          <stop offset="72%" stopColor="var(--trophy-metal)" />
          <stop offset="100%" stopColor="var(--trophy-metal-dark)" />
        </linearGradient>
        <linearGradient id={baseId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--trophy-metal-light)" />
          <stop offset="52%" stopColor="var(--trophy-metal)" />
          <stop offset="100%" stopColor="var(--trophy-metal-dark)" />
        </linearGradient>
        <filter id={shadowId} x="-35%" y="-25%" width="170%" height="190%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="rgba(0,0,0,.24)" />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Slender handles copied from the visual language of the new reference. */}
        <path
          d="M67 63
             C53 49 36 48 28 59
             C19 71 23 90 36 106
             L66 140
             C72 147 75 155 71 162
             C68 168 62 171 57 168"
          fill="none"
          stroke={`url(#${metalId})`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M133 63
             C147 49 164 48 172 59
             C181 71 177 90 164 106
             L134 140
             C128 147 125 155 129 162
             C132 168 138 171 143 168"
          fill="none"
          stroke={`url(#${metalId})`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Small highlight accents on the handles, as in the reference. */}
        <path
          d="M35 62C29 72 32 84 40 95"
          fill="none"
          stroke="rgba(255,255,255,.34)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M165 62C171 72 168 84 160 95"
          fill="none"
          stroke="rgba(255,255,255,.26)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Simple flat cup body with a softly rounded lower profile. */}
        <path
          d="M62 52
             H138
             C136 83 132 112 122 135
             C115 151 108 160 100 160
             C92 160 85 151 78 135
             C68 112 64 83 62 52Z"
          fill={`url(#${bodyId})`}
        />

        {/* Reference-style side accents instead of glossy realism. */}
        <path
          d="M73 61
             C75 87 79 112 87 131
             C90 138 93 144 96 149"
          fill="none"
          stroke="rgba(255,255,255,.32)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M128 61
             C126 88 121 117 111 139
             C108 145 105 150 101 154"
          fill="none"
          stroke="rgba(0,0,0,.10)"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Flat rolled rim from the new reference. */}
        <rect
          x="57"
          y="42"
          width="86"
          height="18"
          rx="5"
          fill={`url(#${metalId})`}
        />

        {/* Engraved ordinal on the cup body. */}
        <text
          className="final-trophy-rank-engraving"
          x="100"
          y="105"
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {rankLabel}
        </text>

        {/* Compact neck and pedestal, matching the reference trophy proportions. */}
        <rect x="95" y="159" width="10" height="20" rx="2" fill={`url(#${metalId})`} />
        <rect x="91" y="176" width="18" height="9" rx="4.5" fill={`url(#${metalId})`} />
        <path d="M91 184H109L116 195H84Z" fill={`url(#${baseId})`} />
        <path d="M76 194H124L132 207H68Z" fill={`url(#${baseId})`} />
        <rect x="64" y="204" width="72" height="14" rx="3" fill={`url(#${baseId})`} />
        <path d="M72 208H128" stroke="rgba(255,255,255,.28)" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}


function FinalScreen({ snapshot, status }) {
  const ownId = snapshot.team?.id;
  const full = snapshot.leaderboard ?? [];
  const count = Math.max(0, Math.min(full.length, Number(snapshot.live?.finalRevealCount ?? 0)));
  const revealedTeams = full.slice().reverse().slice(0, count);
  const revealedIds = new Set(revealedTeams.map((team) => team.id));
  const topThree = full.slice(0, 3);
  const lowerStandings = full
    .slice(3)
    .map((team, offset) => ({ ...team, place: offset + 4 }))
    .filter((team) => revealedIds.has(team.id));

  const podiumSlot = (team, place, className) => {
    const isRevealed = team && revealedIds.has(team.id);
    return (
      <div className={`final-podium-slot ${className} ${team?.id === ownId && isRevealed ? "ours" : ""} ${isRevealed ? "revealed" : "pending"}`}>
        <div className="final-trophy-wrap">
          <div className="final-trophy-shell">
            <FinalTrophy place={place} />
          </div>
        </div>
        <div className="final-podium-block">
          <div className="final-podium-plaque">
            {isRevealed ? (
              <>
                <strong>{team.name || "Unnamed team"}</strong>
                <b>{formatScore(team.score)}<small>PTS</small></b>
              </>
            ) : (
              <>
                <strong className="final-podium-mystery">?</strong>
                <b className="final-podium-waiting">TO BE REVEALED</b>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <TeamChrome status={status}>
      <section className="team-card live-team-card team-final-card final-results-card">
        <header className="final-results-header">
          <div className="final-results-crown" aria-hidden="true"><Crown size={30} /></div>
          <span className="final-results-kicker">THE QUIZ IS COMPLETE</span>
          <h1>Final Results</h1>
          <div className="final-results-rule" aria-hidden="true"><i /><Trophy size={16} /><i /></div>
          <p>OFFICIAL STANDINGS</p>
        </header>

        <section className="final-podium-stage" aria-label="Top three teams">
          <div className="final-podium">
            {podiumSlot(topThree[1], 2, "second")}
            {podiumSlot(topThree[0], 1, "first")}
            {podiumSlot(topThree[2], 3, "third")}
          </div>
        </section>

        <section className="final-lower-standings">
          <div className="final-lower-heading">
            <span>FINAL STANDINGS</span>
            <strong>{full.length} {full.length === 1 ? "TEAM" : "TEAMS"}</strong>
          </div>
          <div className="final-results-scroll">
            {lowerStandings.length ? (
              <ol className="final-results-list">
                {lowerStandings.map((team) => (
                  <li key={team.id} className={team.id === ownId ? "ours" : ""}>
                    <span>{team.place}</span>
                    <strong>{team.name || "Unnamed team"}</strong>
                    <b>{formatScore(team.score)}<small>PTS</small></b>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="final-results-pending">
                <Trophy size={22} />
                <span>Standings will appear as the quizmaster reveals them.</span>
              </div>
            )}
          </div>
        </section>
      </section>
    </TeamChrome>
  );
}

export default function TeamView({ sessionCode, teamToken }) {
  useVisibleViewportHeight();
  const { snapshot, status, error, send, pendingAnswers, retryConnection } = useLiveTeamNetwork(sessionCode, teamToken);

  useEffect(() => {
    if (sessionCode !== "__PREVIEW__") return undefined;

    const root = document.querySelector(".live-phone-shell");
    if (!root) return undefined;

    const storageVersion = teamToken === "question" ? "v5" : ["timer", "timer-editor"].includes(teamToken) ? "v14" : ["picture-question-editor", "picture-answer-editor"].includes(teamToken) ? "v8" : teamToken === "between-rounds" ? "v5" : teamToken === "waiting" ? "v7" : ["team-name", "multiple-choice", "answer-reveal"].includes(teamToken) ? "v2" : "v1";
    const storageKey = `quiz-layout-${storageVersion}:${teamToken || "preview"}`;
    let editEnabled = false;
    let selectedPath = "";
    let layout = {};
    let dragState = null;

    const overlay = document.createElement("div");
    overlay.className = "quiz-layout-overlay";
    overlay.innerHTML = `
      <div class="quiz-layout-overlay-label"></div>
      <button type="button" class="quiz-layout-handle quiz-layout-handle-x" data-resize="x" aria-label="Resize width"></button>
      <button type="button" class="quiz-layout-handle quiz-layout-handle-y" data-resize="y" aria-label="Resize height"></button>
      <button type="button" class="quiz-layout-handle quiz-layout-handle-both" data-resize="both" aria-label="Resize width and height"></button>
    `;
    document.body.appendChild(overlay);

    try {
      layout = JSON.parse(window.localStorage.getItem(storageKey) || "{}") || {};
    } catch {
      layout = {};
    }

    const saveLayout = () => {
      window.localStorage.setItem(storageKey, JSON.stringify(layout));
    };

    const elementPath = (element) => {
      if (!element || element === root) return ":scope";

      /* Timer parts need stable IDs. Generic nth-of-type paths can resolve to
         the wrong div elsewhere in the phone, which is why the clock worked
         while the text block appeared completely immovable/uneditable. */
      if (element.classList?.contains("team-timer-message")) return "__timer_message__";
      if (element.classList?.contains("team-timer-clock")) return "__timer_clock__";
      if (element.classList?.contains("live-team-image")) return "__picture_question_image_box__";
      if (element.classList?.contains("picture-correct-answer-overlay")) return "__picture_correct_answer_panel__";
      if (element.classList?.contains("revealed-answer-media")) return "__picture_answer_image_box__";

      const parts = [];
      let node = element;

      while (node && node !== root) {
        const parent = node.parentElement;
        if (!parent) break;
        const siblings = Array.from(parent.children).filter((item) => item.tagName === node.tagName);
        const index = siblings.indexOf(node) + 1;
        parts.unshift(`${node.tagName.toLowerCase()}:nth-of-type(${Math.max(1, index)})`);
        node = parent;
      }
      return parts.join(" > ");
    };

    const findByPath = (path) => {
      if (!path || path === ":scope") return root;
      if (path === "__timer_message__") return root.querySelector(".team-timer-message");
      if (path === "__timer_clock__") return root.querySelector(".team-timer-clock");
      if (path === "__picture_question_image_box__") return root.querySelector(".live-team-image");
      if (path === "__picture_correct_answer_panel__") return root.querySelector(".picture-correct-answer-overlay");
      if (path === "__picture_answer_image_box__") return root.querySelector(".revealed-answer-media");
      try {
        return root.querySelector(path);
      } catch {
        return null;
      }
    };

    const describeElement = (element) => {
      if (element?.dataset?.layoutLabel) return element.dataset.layoutLabel;
      const className = String(element?.className?.baseVal ?? element?.className ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .join(".");
      const text = String(element?.innerText ?? element?.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 34);
      const name = element?.tagName?.toLowerCase() || "element";
      return text ? `${name}${className ? `.${className}` : ""} · ${text}` : `${name}${className ? `.${className}` : ""}`;
    };

    const clearSelectionClasses = () => {
      root.querySelectorAll(".quiz-layout-selected,.quiz-layout-locked").forEach((element) => {
        element.classList.remove("quiz-layout-selected", "quiz-layout-locked");
      });
    };

    const updateOverlay = () => {
      if (!editEnabled || !selectedPath) {
        overlay.classList.remove("visible", "locked");
        return;
      }

      const element = findByPath(selectedPath);
      if (!element) {
        overlay.classList.remove("visible", "locked");
        return;
      }

      const rect = element.getBoundingClientRect();
      const locked = Boolean(layout[selectedPath]?.locked);
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;
      overlay.style.width = `${Math.max(1, rect.width)}px`;
      overlay.style.height = `${Math.max(1, rect.height)}px`;
      overlay.classList.add("visible");
      overlay.classList.toggle("locked", locked);

      const label = overlay.querySelector(".quiz-layout-overlay-label");
      if (label) label.textContent = locked ? "LOCKED" : "DRAG TO MOVE";
    };

    const applyRecord = (element, record = {}) => {
      if (!element) return;
      element.style.setProperty("--layout-editor-x", `${Number(record.x || 0)}px`);
      element.style.setProperty("--layout-editor-y", `${Number(record.y || 0)}px`);
      element.classList.add("quiz-layout-overridden");

      if (Number.isFinite(Number(record.width)) && Number(record.width) > 0) {
        element.style.setProperty("width", `${Number(record.width)}px`, "important");
        element.style.setProperty("min-width", "0", "important");
        element.style.setProperty("max-width", "none", "important");
      }
      if (Number.isFinite(Number(record.height)) && Number(record.height) > 0) {
        element.style.setProperty("height", `${Number(record.height)}px`, "important");
        element.style.setProperty("min-height", "0", "important");
        element.style.setProperty("max-height", "none", "important");
      }

      const isTimerMessage = element.classList?.contains("team-timer-message");
      const isTimerClock = element.classList?.contains("team-timer-clock");
      const isPictureQuestionImageBox = element.classList?.contains("live-team-image");
      const isPictureAnswerImageBox = element.classList?.contains("revealed-answer-media");
      const isPictureImageBox = isPictureQuestionImageBox || isPictureAnswerImageBox;

      if (isPictureImageBox) {
        element.style.setProperty("box-sizing", "border-box", "important");
        element.style.setProperty("display", "grid", "important");
        element.style.setProperty("place-items", "center", "important");
        element.style.setProperty("justify-self", "start", "important");
        element.style.setProperty("align-self", "start", "important");
        element.style.setProperty("overflow", "hidden", "important");
        element.style.setProperty("flex", "none", "important");

        const image = element.querySelector("img");
        if (image) {
          image.style.setProperty("display", "block", "important");
          image.style.setProperty("width", "100%", "important");
          image.style.setProperty("height", "100%", "important");
          image.style.setProperty("min-width", "0", "important");
          image.style.setProperty("min-height", "0", "important");
          image.style.setProperty("max-width", "100%", "important");
          image.style.setProperty("max-height", "100%", "important");
          image.style.setProperty("object-fit", "contain", "important");
          image.style.setProperty("object-position", "center", "important");
          image.style.setProperty("margin", "0", "important");
        }
      }

      /* Timer parts use direct viewport coordinates. This makes the dedicated
         timer editor WYSIWYG even after production timer positions change. */
      if (isTimerMessage || isTimerClock) {
        if (Number.isFinite(Number(record.x))) {
          element.style.setProperty("left", `${Number(record.x)}px`, "important");
          element.style.setProperty("right", "auto", "important");
        }
        if (Number.isFinite(Number(record.y))) {
          element.style.setProperty("top", `${Number(record.y)}px`, "important");
          element.style.setProperty("bottom", "auto", "important");
        }
        element.style.setProperty("translate", "none", "important");
      }

      if (isTimerMessage) {
        const headline = element.querySelector("strong");
        const subtext = element.querySelector("span");

        if (typeof record.headline === "string" && headline && headline.textContent !== record.headline) headline.textContent = record.headline;
        if (typeof record.subtext === "string" && subtext && subtext.textContent !== record.subtext) subtext.textContent = record.subtext;

        const alignment = ["left", "center", "right"].includes(record.textAlign) ? record.textAlign : null;
        if (alignment) {
          element.style.setProperty("text-align", alignment, "important");
          element.style.setProperty("justify-items", alignment === "left" ? "start" : alignment === "right" ? "end" : "center", "important");
          headline?.style.setProperty("text-align", alignment, "important");
          subtext?.style.setProperty("text-align", alignment, "important");
        }

        if (Number.isFinite(Number(record.headlineFontSize)) && Number(record.headlineFontSize) > 0) {
          headline?.style.setProperty("font-size", `${Number(record.headlineFontSize)}px`, "important");
        }
        if (Number.isFinite(Number(record.subtextFontSize)) && Number(record.subtextFontSize) > 0) {
          subtext?.style.setProperty("font-size", `${Number(record.subtextFontSize)}px`, "important");
        }
        if (typeof record.headlineColor === "string" && record.headlineColor) {
          headline?.style.setProperty("color", record.headlineColor, "important");
        }
        if (typeof record.subtextColor === "string" && record.subtextColor) {
          subtext?.style.setProperty("color", record.subtextColor, "important");
        }
      } else if (isTimerClock) {
        const number = element.querySelector("strong");
        if (Number.isFinite(Number(record.fontSize)) && Number(record.fontSize) > 0) {
          number?.style.setProperty("font-size", `${Number(record.fontSize)}px`, "important");
        }
        if (typeof record.color === "string" && record.color) {
          number?.style.setProperty("color", record.color, "important");
        }
      } else if (Number.isFinite(Number(record.fontSize)) && Number(record.fontSize) > 0) {
        element.style.setProperty("font-size", `${Number(record.fontSize)}px`, "important");
      }

      if (typeof record.color === "string" && record.color && !isTimerClock) {
        element.style.setProperty("color", record.color, "important");
      }
      if (["left", "center", "right"].includes(record.textAlign) && !isTimerMessage) {
        element.style.setProperty("text-align", record.textAlign, "important");
      }

      if (Number.isFinite(Number(record.zIndex))) {
        const computedPosition = window.getComputedStyle(element).position;
        if (computedPosition === "static") element.classList.add("quiz-layout-layered");
        element.style.zIndex = String(Math.round(Number(record.zIndex)));
      }
    };

    const clearRecordStyles = (element) => {
      if (!element) return;
      element.classList.remove("quiz-layout-overridden", "quiz-layout-selected", "quiz-layout-locked", "quiz-layout-layered");
      element.style.removeProperty("--layout-editor-x");
      element.style.removeProperty("--layout-editor-y");
      element.style.removeProperty("width");
      element.style.removeProperty("height");
      element.style.removeProperty("min-width");
      element.style.removeProperty("min-height");
      element.style.removeProperty("max-width");
      element.style.removeProperty("max-height");
      element.style.removeProperty("font-size");
      element.style.removeProperty("z-index");
      element.style.removeProperty("color");
      element.style.removeProperty("text-align");
      element.style.removeProperty("justify-items");

      if (element.classList?.contains("live-team-image") || element.classList?.contains("revealed-answer-media")) {
        ["box-sizing","display","place-items","justify-self","align-self","overflow","flex"].forEach((prop) => element.style.removeProperty(prop));
        const image = element.querySelector("img");
        if (image) {
          ["display","width","height","min-width","min-height","max-width","max-height","object-fit","object-position","margin"].forEach((prop) => image.style.removeProperty(prop));
        }
      }

      if (element.classList?.contains("team-timer-message") || element.classList?.contains("team-timer-clock")) {
        element.style.removeProperty("left");
        element.style.removeProperty("right");
        element.style.removeProperty("top");
        element.style.removeProperty("bottom");
        element.style.removeProperty("translate");
      }

      if (element.classList?.contains("team-timer-message")) {
        const headline = element.querySelector("strong");
        const subtext = element.querySelector("span");
        [headline, subtext].forEach((child) => {
          child?.style.removeProperty("font-size");
          child?.style.removeProperty("color");
          child?.style.removeProperty("text-align");
        });
        if (headline?.dataset?.defaultText) headline.textContent = headline.dataset.defaultText;
        if (subtext?.dataset?.defaultText) subtext.textContent = subtext.dataset.defaultText;
      }

      if (element.classList?.contains("team-timer-clock")) {
        const number = element.querySelector("strong");
        number?.style.removeProperty("font-size");
        number?.style.removeProperty("color");
      }
    };

    const applyAll = () => {
      Object.entries(layout).forEach(([path, record]) => {
        const element = findByPath(path);
        if (element) applyRecord(element, record);
      });

      if (selectedPath) {
        const selected = findByPath(selectedPath);
        if (selected) {
          selected.classList.add("quiz-layout-selected");
          if (layout[selectedPath]?.locked) selected.classList.add("quiz-layout-locked");
        }
      }
      updateOverlay();
    };

    const readValues = (element, path) => {
      const rect = element.getBoundingClientRect();
      const styles = window.getComputedStyle(element);
      const record = layout[path] || {};
      const isTimerMessage = element.classList?.contains("team-timer-message");
      const isTimerClock = element.classList?.contains("team-timer-clock");
      const headline = isTimerMessage ? element.querySelector("strong") : null;
      const subtext = isTimerMessage ? element.querySelector("span") : null;
      const clockNumber = isTimerClock ? element.querySelector("strong") : null;
      const headlineStyles = headline ? window.getComputedStyle(headline) : null;
      const subtextStyles = subtext ? window.getComputedStyle(subtext) : null;
      const clockStyles = clockNumber ? window.getComputedStyle(clockNumber) : null;
      const rootRect = root.getBoundingClientRect();
      const defaultX = isTimerMessage || isTimerClock ? Math.round((rect.left - rootRect.left) * 10) / 10 : 0;
      const defaultY = isTimerMessage || isTimerClock ? Math.round((rect.top - rootRect.top) * 10) / 10 : 0;
      return {
        x: Number.isFinite(Number(record.x)) ? Number(record.x) : defaultX,
        y: Number.isFinite(Number(record.y)) ? Number(record.y) : defaultY,
        width: Math.round(Number(record.width || rect.width)),
        height: Math.round(Number(record.height || rect.height)),
        fontSize: Math.round((Number(record.fontSize || parseFloat(clockStyles?.fontSize || styles.fontSize) || 16)) * 10) / 10,
        zIndex: Number.isFinite(Number(record.zIndex))
          ? Math.round(Number(record.zIndex))
          : (styles.zIndex === "auto" ? 0 : Math.round(Number(styles.zIndex) || 0)),
        locked: Boolean(record.locked),
        kind: isTimerMessage ? "timer-message" : isTimerClock ? "timer-clock" : "element",
        textAlign: record.textAlign || styles.textAlign || "center",
        color: record.color || clockStyles?.color || styles.color || "#000000",
        headline: typeof record.headline === "string" ? record.headline : (headline?.textContent || ""),
        subtext: typeof record.subtext === "string" ? record.subtext : (subtext?.textContent || ""),
        headlineFontSize: Math.round((Number(record.headlineFontSize || parseFloat(headlineStyles?.fontSize) || 11)) * 10) / 10,
        subtextFontSize: Math.round((Number(record.subtextFontSize || parseFloat(subtextStyles?.fontSize) || 9)) * 10) / 10,
        headlineColor: record.headlineColor || headlineStyles?.color || "#031b3c",
        subtextColor: record.subtextColor || subtextStyles?.color || "#41506a",
      };
    };

    const sendSelection = (element, path) => {
      const values = readValues(element, path);
      window.parent?.postMessage({
        type: "quiz-layout-selection",
        path,
        label: describeElement(element),
        ...values,
      }, window.location.origin);
    };

    const selectElement = (rawTarget) => {
      let element = rawTarget instanceof Element ? rawTarget : null;
      if (!element) return;

      if (teamToken === "picture-answer-editor" && element.closest(".picture-correct-answer-overlay")) {
        element = element.closest(".picture-correct-answer-overlay");
      } else if (["picture-question-editor", "picture-answer-editor"].includes(teamToken) && element.closest(".live-team-image")) {
        element = element.closest(".live-team-image");
      } else if (["picture-question-editor", "picture-answer-editor"].includes(teamToken) && element.closest(".revealed-answer-media")) {
        element = element.closest(".revealed-answer-media");
      } else if (element.closest(".team-timer-message")) element = element.closest(".team-timer-message");
      else if (element.closest(".team-timer-clock")) element = element.closest(".team-timer-clock");
      else if (element.closest(".team-timer-clock-wrap")) return;
      else if (element.closest("svg")) element = element.closest("svg");
      if (!root.contains(element) || element === root) return;

      clearSelectionClasses();
      selectedPath = elementPath(element);
      element.classList.add("quiz-layout-selected");
      if (layout[selectedPath]?.locked) element.classList.add("quiz-layout-locked");
      sendSelection(element, selectedPath);
      updateOverlay();
    };

    const selectTimerPart = (kind) => {
      const selector = kind === "message" ? ".team-timer-message" : ".team-timer-clock";
      const element = root.querySelector(selector);
      if (!element) return;
      selectElement(element);
    };

    const selectPictureImageBox = () => {
      const element = root.querySelector(".live-team-image");
      if (!element) return;
      selectElement(element);
    };

    const selectPictureCorrectAnswer = () => {
      const element = root.querySelector(".picture-correct-answer-overlay");
      if (!element) return;
      selectElement(element);
    };

    const beginDrag = (event, mode, path, element) => {
      const current = layout[path] || {};
      if (current.locked) return;

      const values = readValues(element, path);
      dragState = {
        mode,
        path,
        startX: event.clientX,
        startY: event.clientY,
        x: values.x,
        y: values.y,
        width: values.width,
        height: values.height,
      };
      document.documentElement.classList.add("quiz-layout-dragging");
      event.preventDefault();
      event.stopPropagation();
    };

    const onEditorPointerDown = (event) => {
      if (!editEnabled || event.button !== 0) return;
      if (teamToken === "timer-editor") return;
      let element = event.target instanceof Element ? event.target : null;
      if (!element || !root.contains(element) || element === root) return;

      /* Timer text and clock have dedicated drag handlers below. Do not let the
         generic editor ever promote their zero-size wrapper to the selection. */
      if (element.closest(".team-timer-message") || element.closest(".team-timer-clock")) return;
      if (element.closest(".team-timer-clock-wrap")) return;
      if (element.closest("svg")) element = element.closest("svg");

      selectElement(element);
      if (!selectedPath || layout[selectedPath]?.locked) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      element = findByPath(selectedPath) || element;
      beginDrag(event, "move", selectedPath, element);
    };

    const onTimerPartPointerDown = (event) => {
      if (!editEnabled || event.button !== 0) return;
      const raw = event.currentTarget;
      const element = raw instanceof Element ? raw : null;
      if (!element) return;

      selectElement(element);
      if (!selectedPath || layout[selectedPath]?.locked) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      beginDrag(event, "move", selectedPath, element);
    };

    const onPointerMove = (event) => {
      if (!dragState) return;
      const element = findByPath(dragState.path);
      if (!element) return;

      const dx = event.clientX - dragState.startX;
      const dy = event.clientY - dragState.startY;
      const current = layout[dragState.path] || {};

      if (dragState.mode === "move") {
        layout[dragState.path] = {
          ...current,
          x: Math.round(dragState.x + dx),
          y: Math.round(dragState.y + dy),
        };
      } else if (dragState.mode === "x") {
        layout[dragState.path] = {
          ...current,
          width: Math.max(18, Math.round(dragState.width + dx)),
        };
      } else if (dragState.mode === "y") {
        layout[dragState.path] = {
          ...current,
          height: Math.max(12, Math.round(dragState.height + dy)),
        };
      } else {
        layout[dragState.path] = {
          ...current,
          width: Math.max(18, Math.round(dragState.width + dx)),
          height: Math.max(12, Math.round(dragState.height + dy)),
        };
      }

      applyRecord(element, layout[dragState.path]);
      updateOverlay();
      sendSelection(element, dragState.path);
      event.preventDefault();
    };

    const onPointerUp = () => {
      if (!dragState) return;
      saveLayout();
      const element = findByPath(dragState.path);
      if (element) sendSelection(element, dragState.path);
      dragState = null;
      document.documentElement.classList.remove("quiz-layout-dragging");
      updateOverlay();
    };

    const onHandlePointerDown = (event) => {
      if (!editEnabled || !selectedPath || event.button !== 0) return;
      const element = findByPath(selectedPath);
      if (!element || layout[selectedPath]?.locked) return;
      const mode = event.currentTarget?.dataset?.resize || "both";
      beginDrag(event, mode, selectedPath, element);
    };

    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data || {};

      if (message.type === "quiz-preview-style") {
        const bulb = Number(message.bulbSize);
        const factWidth = Number(message.factBoxWidth);
        const factX = Number(message.factBoxX);
        const factY = Number(message.factBoxY);
        if (Number.isFinite(bulb)) document.documentElement.style.setProperty("--preview-waiting-bulb-size", `${Math.max(220, Math.min(460, bulb))}px`);
        if (Number.isFinite(factWidth)) document.documentElement.style.setProperty("--preview-waiting-fact-width", `${Math.max(90, Math.min(260, factWidth))}px`);
        if (Number.isFinite(factX)) document.documentElement.style.setProperty("--preview-waiting-fact-x", `${Math.max(10, Math.min(90, factX))}%`);
        if (Number.isFinite(factY)) document.documentElement.style.setProperty("--preview-waiting-fact-y", `${Math.max(10, Math.min(90, factY))}%`);
        return;
      }

      if (message.type !== "quiz-layout-editor") return;

      if (message.action === "select-picture-question-image") {
        if (!editEnabled) return;
        selectPictureImageBox("question");
        return;
      }

      if (message.action === "select-picture-answer-image") {
        if (!editEnabled) return;
        selectPictureImageBox("answer");
        return;
      }

      if (message.action === "select-picture-correct-answer") {
        if (!editEnabled) return;
        selectPictureCorrectAnswer();
        return;
      }

      if (message.action === "select-timer-message") {
        if (!editEnabled) return;
        selectTimerPart("message");
        return;
      }

      if (message.action === "select-timer-clock") {
        if (!editEnabled) return;
        selectTimerPart("clock");
        return;
      }

      if (message.action === "set-enabled") {
        editEnabled = Boolean(message.enabled);
        document.documentElement.classList.toggle("quiz-layout-editing", editEnabled);
        if (!editEnabled) {
          clearSelectionClasses();
          selectedPath = "";
          dragState = null;
          overlay.classList.remove("visible", "locked");
          window.parent?.postMessage({ type: "quiz-layout-selection-cleared" }, window.location.origin);
        } else {
          updateOverlay();
        }
        return;
      }

      if (message.action === "update-selected" && selectedPath) {
        const current = layout[selectedPath] || {};
        if (current.locked) return;
        const values = message.values || {};
        layout[selectedPath] = {
          ...current,
          x: Number.isFinite(Number(values.x)) ? Number(values.x) : Number(current.x || 0),
          y: Number.isFinite(Number(values.y)) ? Number(values.y) : Number(current.y || 0),
          width: Number.isFinite(Number(values.width)) ? Number(values.width) : current.width,
          height: Number.isFinite(Number(values.height)) ? Number(values.height) : current.height,
          fontSize: Number.isFinite(Number(values.fontSize)) ? Number(values.fontSize) : current.fontSize,
          zIndex: Number.isFinite(Number(values.zIndex)) ? Math.round(Number(values.zIndex)) : current.zIndex,
          headlineFontSize: Number.isFinite(Number(values.headlineFontSize)) ? Number(values.headlineFontSize) : current.headlineFontSize,
          subtextFontSize: Number.isFinite(Number(values.subtextFontSize)) ? Number(values.subtextFontSize) : current.subtextFontSize,
          textAlign: typeof values.textAlign === "string" ? values.textAlign : current.textAlign,
          color: typeof values.color === "string" ? values.color : current.color,
          headlineColor: typeof values.headlineColor === "string" ? values.headlineColor : current.headlineColor,
          subtextColor: typeof values.subtextColor === "string" ? values.subtextColor : current.subtextColor,
          headline: typeof values.headline === "string" ? values.headline : current.headline,
          subtext: typeof values.subtext === "string" ? values.subtext : current.subtext,
        };
        saveLayout();
        const element = findByPath(selectedPath);
        applyRecord(element, layout[selectedPath]);
        updateOverlay();
        if (element) sendSelection(element, selectedPath);
        return;
      }

      if (message.action === "lock-selected" && selectedPath) {
        layout[selectedPath] = { ...(layout[selectedPath] || {}), locked: true };
        saveLayout();
        const element = findByPath(selectedPath);
        element?.classList.add("quiz-layout-locked");
        updateOverlay();
        if (element) sendSelection(element, selectedPath);
        return;
      }

      if (message.action === "unlock-selected" && selectedPath) {
        layout[selectedPath] = { ...(layout[selectedPath] || {}), locked: false };
        saveLayout();
        const element = findByPath(selectedPath);
        element?.classList.remove("quiz-layout-locked");
        updateOverlay();
        if (element) sendSelection(element, selectedPath);
        return;
      }

      if ((message.action === "layer-forward" || message.action === "layer-backward") && selectedPath) {
        const current = layout[selectedPath] || {};
        if (current.locked) return;
        const element = findByPath(selectedPath);
        if (!element) return;

        const styles = window.getComputedStyle(element);
        const currentLayer = Number.isFinite(Number(current.zIndex))
          ? Number(current.zIndex)
          : (styles.zIndex === "auto" ? 0 : Number(styles.zIndex) || 0);
        const delta = message.action === "layer-forward" ? 1 : -1;

        layout[selectedPath] = {
          ...current,
          zIndex: Math.round(currentLayer + delta),
        };
        saveLayout();
        applyRecord(element, layout[selectedPath]);
        updateOverlay();
        sendSelection(element, selectedPath);
        return;
      }

      if (message.action === "center-selected" && selectedPath) {
        const current = layout[selectedPath] || {};
        if (current.locked) return;
        const element = findByPath(selectedPath);
        if (!element) return;

        const rootRect = root.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const currentX = Number(current.x || 0);
        const deltaX = (rootRect.left + rootRect.width / 2) - (elementRect.left + elementRect.width / 2);

        layout[selectedPath] = {
          ...current,
          x: Math.round((currentX + deltaX) * 10) / 10,
        };
        saveLayout();
        applyRecord(element, layout[selectedPath]);
        updateOverlay();
        sendSelection(element, selectedPath);
        return;
      }

      if (message.action === "lock-all") {
        Object.keys(layout).forEach((path) => {
          layout[path] = { ...layout[path], locked: true };
        });
        saveLayout();
        applyAll();
        if (selectedPath) {
          const element = findByPath(selectedPath);
          if (element) sendSelection(element, selectedPath);
        }
        return;
      }

      if (message.action === "unlock-all") {
        Object.keys(layout).forEach((path) => {
          layout[path] = { ...layout[path], locked: false };
        });
        saveLayout();
        applyAll();
        if (selectedPath) {
          const element = findByPath(selectedPath);
          if (element) sendSelection(element, selectedPath);
        }
        return;
      }

      if (message.action === "reset-selected" && selectedPath) {
        const element = findByPath(selectedPath);
        clearRecordStyles(element);
        delete layout[selectedPath];
        saveLayout();
        if (element) {
          element.classList.add("quiz-layout-selected");
          sendSelection(element, selectedPath);
        }
        return;
      }

      if (message.action === "reset-page") {
        Object.keys(layout).forEach((path) => clearRecordStyles(findByPath(path)));
        layout = {};
        selectedPath = "";
        saveLayout();
        clearSelectionClasses();
        window.parent?.postMessage({ type: "quiz-layout-selection-cleared" }, window.location.origin);
        return;
      }

      if (message.action === "export") {
        const rootRect = root.getBoundingClientRect();
        const elements = Array.from(root.querySelectorAll("*"))
          .filter((element) => {
            if (!(element instanceof HTMLElement || element instanceof SVGElement)) return false;
            if (element.closest(".quiz-layout-overlay")) return false;
            if (element instanceof SVGElement && element.tagName.toLowerCase() !== "svg") return false;
            const styles = window.getComputedStyle(element);
            if (styles.display === "none" || styles.visibility === "hidden") return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 2 && rect.height > 2;
          })
          .map((element) => {
            const path = elementPath(element);
            const rect = element.getBoundingClientRect();
            const styles = window.getComputedStyle(element);
            const record = layout[path] || {};
            return {
              path,
              label: describeElement(element),
              left: Math.round((rect.left - rootRect.left) * 10) / 10,
              top: Math.round((rect.top - rootRect.top) * 10) / 10,
              width: Math.round(rect.width * 10) / 10,
              height: Math.round(rect.height * 10) / 10,
              fontSize: Math.round((parseFloat(styles.fontSize) || 0) * 10) / 10,
              zIndex: Number.isFinite(Number(record.zIndex))
                ? Math.round(Number(record.zIndex))
                : (styles.zIndex === "auto" ? 0 : Math.round(Number(styles.zIndex) || 0)),
              x: Number(record.x || 0),
              y: Number(record.y || 0),
              locked: Boolean(record.locked),
              edited: Boolean(layout[path]),
            };
          });

        window.parent?.postMessage({
          type: "quiz-layout-export",
          version: 2,
          stage: teamToken || "preview",
          viewport: {
            width: Math.round(rootRect.width),
            height: Math.round(rootRect.height),
          },
          modified: layout,
          elements,
        }, window.location.origin);
      }
    };

    document.documentElement.classList.add("quiz-preview-mode");
    root.addEventListener("pointerdown", onEditorPointerDown, true);
    const timerMessageElement = root.querySelector(".team-timer-message");
    const timerClockElement = root.querySelector(".team-timer-clock");
    timerMessageElement?.addEventListener("pointerdown", onTimerPartPointerDown);
    timerClockElement?.addEventListener("pointerdown", onTimerPartPointerDown);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
    window.addEventListener("resize", updateOverlay);
    window.addEventListener("scroll", updateOverlay, true);
    overlay.querySelectorAll(".quiz-layout-handle").forEach((handle) => {
      handle.addEventListener("pointerdown", onHandlePointerDown);
    });
    window.addEventListener("message", onMessage);

    const observer = new MutationObserver(() => window.requestAnimationFrame(applyAll));
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    applyAll();

    window.parent?.postMessage({ type: "quiz-preview-ready" }, window.location.origin);

    return () => {
      observer.disconnect();
      root.removeEventListener("pointerdown", onEditorPointerDown, true);
      timerMessageElement?.removeEventListener("pointerdown", onTimerPartPointerDown);
      timerClockElement?.removeEventListener("pointerdown", onTimerPartPointerDown);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      window.removeEventListener("resize", updateOverlay);
      window.removeEventListener("scroll", updateOverlay, true);
      overlay.querySelectorAll(".quiz-layout-handle").forEach((handle) => {
        handle.removeEventListener("pointerdown", onHandlePointerDown);
      });
      window.removeEventListener("message", onMessage);
      overlay.remove();
      document.documentElement.classList.remove("quiz-preview-mode", "quiz-layout-editing", "quiz-layout-dragging");
      clearSelectionClasses();
      document.documentElement.style.removeProperty("--preview-waiting-bulb-size");
      document.documentElement.style.removeProperty("--preview-waiting-fact-width");
      document.documentElement.style.removeProperty("--preview-waiting-fact-x");
      document.documentElement.style.removeProperty("--preview-waiting-fact-y");
    };
  }, [sessionCode, teamToken]);

  const [viewIndex, setViewIndex] = useState(0);
  const [drafts, setDrafts] = useState(()=>Object.fromEntries(Object.entries(pendingAnswers).map(([id,entry])=>[id,entry.text])));
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [newQuestionWaiting, setNewQuestionWaiting] = useState(false);
  const teamAudioRef = useRef(null);
  const lastPlayNonceRef = useRef(0);
  const viewIndexRef = useRef(0);
  const previousRoundIdRef = useRef("");
  const previousHostQuestionRef = useRef(-1);
  const countdownTick = useCountdown(snapshot?.live?.timerEndsAt, snapshot?.live?.timerActive);
  const timerEndsAt = Number(snapshot?.live?.timerEndsAt ?? 0);
  const countdown = snapshot?.live?.timerActive && countdownTick <= 0 && timerEndsAt > Date.now()
    ? Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000))
    : countdownTick;
  const timerDurationSeconds = Math.max(1, Number(snapshot?.live?.timerDurationSeconds ?? countdown ?? 1));
  const timerOverlayRef = useRef(null);

  useEffect(() => {
    const element = timerOverlayRef.current;
    if (!element) return undefined;

    const active = Boolean(snapshot?.live?.timerActive);
    const endsAt = Number(snapshot?.live?.timerEndsAt ?? 0);
    const durationMs = Math.max(1, Number(snapshot?.live?.timerDurationSeconds ?? 0)) * 1000;

    if (!active || !endsAt || !durationMs) {
      element.style.setProperty("--timer-fill-angle", "0deg");
      return undefined;
    }

    let frame = 0;
    const updateFill = () => {
      const remainingMs = Math.max(0, endsAt - Date.now());
      const progress = Math.max(0, Math.min(1, 1 - (remainingMs / durationMs)));
      element.style.setProperty("--timer-fill-angle", `${progress * 360}deg`);

      if (remainingMs > 0) {
        frame = window.requestAnimationFrame(updateFill);
      }
    };

    updateFill();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [snapshot?.live?.timerActive, snapshot?.live?.timerEndsAt, snapshot?.live?.timerDurationSeconds]);

  const questions = snapshot?.round?.questions ?? [];
  const rawHostQuestionIndex = Number(snapshot?.live?.questionIndex ?? -1);
  const hostQuestionIndex = rawHostQuestionIndex >= 0
    ? Math.min(Math.max(0, rawHostQuestionIndex), Math.max(0, questions.length - 1))
    : -1;
  const question = hostQuestionIndex >= 0
    ? (questions[viewIndex] ?? questions[hostQuestionIndex] ?? null)
    : null;
  const roundLocked = Boolean(
    snapshot?.round?.forceLocked ||
    snapshot?.round?.teamLocked ||
    (snapshot?.live?.timerActive && countdown <= 0)
  );
  const questionLocked = roundLocked || Boolean(question?.revealed);
  const screen = snapshot?.live?.teamScreen ?? "lobby";
  const reviewQuestionMode = Boolean(roundLocked && screen === "question" && !question?.revealed);
  const isMultipleChoice = Boolean(question?.type === "Multiple choice" && question.options?.length);
  const isTextEntry = Boolean(question && !isMultipleChoice);

  useEffect(() => {
    viewIndexRef.current = viewIndex;
    if (viewIndex >= hostQuestionIndex) setNewQuestionWaiting(false);
  }, [viewIndex, hostQuestionIndex]);

  useEffect(() => {
    if (!snapshot) return;
    setDrafts((current) => {
      const next = { ...current };
      for (const [questionId, answer] of Object.entries(snapshot.teamAnswers ?? {})) {
        if (!(questionId in next)) next[questionId] = answer.text ?? "";
      }
      return next;
    });
  }, [snapshot]);

  useEffect(() => {
    if (!questions.length) return;
    const roundId = snapshot?.round?.id ?? "";
    const previousRoundId = previousRoundIdRef.current;
    const previousHostQuestion = previousHostQuestionRef.current;
    const latestAvailable = Math.min(hostQuestionIndex, questions.length - 1);

    if (roundId !== previousRoundId) {
      setViewIndex(latestAvailable);
      setNewQuestionWaiting(false);
      previousRoundIdRef.current = roundId;
      previousHostQuestionRef.current = hostQuestionIndex;
      return;
    }

    if (hostQuestionIndex > previousHostQuestion) {
      const wasReviewingOlderQuestion = previousHostQuestion >= 0 && viewIndexRef.current < previousHostQuestion;
      if (wasReviewingOlderQuestion) {
        setNewQuestionWaiting(true);
      } else {
        setViewIndex(latestAvailable);
        setNewQuestionWaiting(false);
      }
    } else if (hostQuestionIndex < previousHostQuestion) {
      setViewIndex(latestAvailable);
      setNewQuestionWaiting(false);
    }

    previousHostQuestionRef.current = hostQuestionIndex;
  }, [hostQuestionIndex, questions.length, snapshot?.round?.id]);

  useEffect(() => {
    const audio = teamAudioRef.current;
    const control = snapshot?.live?.audio ?? {};
    const nonce = Number(control.playNonce ?? 0);
    if (!audio || !question?.audio || control.questionId !== question.id || !nonce) return;
    if (nonce <= lastPlayNonceRef.current) return;
    lastPlayNonceRef.current = nonce;

    audio.pause();
    try { audio.currentTime = 0; } catch { /* media may still be loading */ }
    audio.play().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
  }, [question?.id, question?.audio, snapshot?.live?.audio?.questionId, snapshot?.live?.audio?.playNonce]);

  const savedAnswer = question ? snapshot?.teamAnswers?.[question.id] : null;
  const savedText = String(savedAnswer?.text ?? "");
  const draft = question ? drafts[question.id] ?? savedText : "";
  const draftMatchesSaved = draft.trim() === savedText.trim() && (Boolean(savedAnswer) || !draft.trim());
  const answerSaving = Boolean(question && !questionLocked && draft.trim() !== savedText.trim());
  const submitted = Boolean(savedAnswer && draftMatchesSaved);
  const revealedAnswerStatus = question?.revealed
    ? (savedText.trim() ? String(savedAnswer?.status ?? "") : "incorrect")
    : "";
  const answerResultClass = revealedAnswerStatus === "correct"
    ? "answer-correct"
    : revealedAnswerStatus === "incorrect"
      ? "answer-incorrect"
      : "";

  const answeredCount = useMemo(
    () => questions.filter((item) => String(snapshot?.teamAnswers?.[item.id]?.text ?? "").trim()).length,
    [questions, snapshot?.teamAnswers],
  );
  const totalRoundQuestions = Number(snapshot?.round?.totalQuestions ?? 0);

  function setDraft(value) {
    if (!question || questionLocked) return;
    setDrafts((current) => ({ ...current, [question.id]: value }));
    send({ type: "save-answer", questionId: question.id, text: value });
  }

  function chooseAnswer(option) {
    if (!question || questionLocked) return;
    setDrafts((current) => ({ ...current, [question.id]: option }));
    send({ type: "save-answer", questionId: question.id, text: option });
  }

  function replayAudio() {
    const audio = teamAudioRef.current;
    if (!audio) return;
    audio.pause();
    try { audio.currentTime = 0; } catch { /* ignored */ }
    audio.play().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
  }

  if (!snapshot) return <ConnectionScreen status={status} error={error} retryConnection={retryConnection} />;
  if (screen === "finished") return <SessionFinishedScreen status={status} />;
  if (!snapshot.team) return <ConnectionScreen status="error" error="This team QR code is no longer valid." retryConnection={retryConnection} />;
  if (!snapshot.team.nameLocked) return <TeamNameScreen snapshot={snapshot} send={send} status={status} legacy={sessionCode==="__PREVIEW__" && teamToken==="team-name-editor"} />;
  if (screen === "tie_breaker") return <TeamChrome status={status}><TeamTieBreaker key={snapshot.tieBreaker?.id || "waiting"} tie={snapshot.tieBreaker} team={snapshot.team} status={status} send={send} /></TeamChrome>;
  if (screen === "leaderboard") return <LeaderboardScreen snapshot={snapshot} status={status} />;
  if (screen === "final") return <FinalScreen snapshot={snapshot} status={status} />;
  if (screen === "lobby" || screen === "round_locked" || !question) {
    return <WaitingScreen snapshot={snapshot} status={status} />;
  }

  const correctAnswer = String(question.answer ?? "").trim();
  const questionText = String(question.text ?? "").trim();
  const hasQuestionImage = Boolean(question.image);
  const hasQuestionText = Boolean(questionText);
  const isPictureRound = question?.type === "Picture";
  const pictureAnswerEditorPreview = Boolean(isPictureRound && question.editorAnswerPreview);
  const pictureLayoutClass = isPictureRound ? "picture-round-question-layout" : "";
  const hasAnswerImage = Boolean(question.hasAnswerImage || question.answerImage);
  const hasAnswerAudio = Boolean(question.hasAnswerAudio || question.answerAudio);
  const hasAnswerText = Boolean(question.hasAnswerText || correctAnswer);
  const pictureAnswerInSharedFrame = Boolean(isPictureRound && question.answerImage);
  const hasAnswerPanelMedia = Boolean((hasAnswerImage && !pictureAnswerInSharedFrame) || hasAnswerAudio);
  const hasAnswerReveal = hasAnswerImage || hasAnswerAudio || hasAnswerText;
  const showPictureCorrectAnswerOverlay = Boolean(
    isPictureRound
    && pictureAnswerInSharedFrame
    && (question.revealed || pictureAnswerEditorPreview)
    && hasAnswerReveal
  );
  const answerRevealClasses = [
    hasAnswerImage && !pictureAnswerInSharedFrame ? "has-answer-image" : "",
    hasAnswerAudio ? "has-answer-audio" : "",
    hasAnswerText ? "has-answer-text" : "",
  ].filter(Boolean).join(" ");
  const canGoBack = viewIndex > 0;
  const canGoForward = viewIndex < questions.length - 1;
  const showNewQuestionAlert = Boolean(newQuestionWaiting && viewIndex < hostQuestionIndex && canGoForward);

  // Production gameplay uses one fluid document layout. Keep the legacy
  // pixel-position editor isolated to its explicitly named editor previews.
  const legacyEditor = sessionCode === "__PREVIEW__" && /-editor$/.test(teamToken);
  if (!legacyEditor) {
    const pending = pendingAnswers[question.id];
    const answerStatus = pending?.failed ? "Not received before the round closed" : pending || answerSaving ? (status==="online" ? "Sending…" : "Saved on this phone · waiting for connection") : submitted ? "Answer received" : questionLocked ? "Answers locked" : " ";
    const displayedImage = (question.revealed && question.answerImage) || question.image;
    return <TeamChrome status={status} pageClass="quiz-flow-v2">
      <section className="quiz-flow-card">
        <div className="quiz-flow-team"><strong>{snapshot.team.name}</strong><span>{answeredCount}/{totalRoundQuestions || questions.length} saved</span></div>
        <div className="quiz-flow-round" data-layout-label="Round title">{snapshot.round?.title || "Round"}</div>
        <nav className="quiz-flow-nav" aria-label="Questions">
          <button type="button" disabled={!canGoBack} onClick={()=>setViewIndex(i=>Math.max(0,i-1))} aria-label="Previous question"><ArrowLeft size={22}/><span>Prev</span></button>
          <strong>Question {question.number ?? viewIndex+1} of {totalRoundQuestions || questions.length}</strong>
          <button type="button" disabled={!canGoForward} onClick={()=>setViewIndex(i=>Math.min(questions.length-1,i+1))} aria-label="Next question"><span>{showNewQuestionAlert?"New":"Next"}</span><ArrowRight size={22}/></button>
        </nav>
        {snapshot.live?.timerActive ? <div className={`quiz-flow-timer ${countdown<=10?"urgent":""}`} role="timer"><span>Round ends in</span><b>{countdown}s</b></div> : null}
        {status!=="online" && !questionLocked ? <div className="quiz-flow-connection-warning"><span>Connection interrupted. Your answer stays on this phone.</span><button onClick={retryConnection}>Retry</button></div> : null}
        <div className={`quiz-flow-question ${displayedImage?"with-image":""}`}>
          {hasQuestionText ? <h1 data-layout-label="Question text">{question.text}</h1> : null}
          {displayedImage ? <div className="quiz-flow-image" data-layout-label="Question image box">
            <img src={displayedImage} alt={question.revealed&&question.answerImage?question.answerImageName||"Answer image":question.imageName||"Question image"}/>
          </div> : null}
          {question.audio ? <div className="quiz-flow-audio"><Volume2 size={18}/><strong>{question.audioName||"Audio question"}</strong><audio ref={teamAudioRef} preload="metadata" src={question.audio}/><button type="button" onClick={replayAudio}>{audioBlocked?"Play":"Replay"}</button></div> : null}
        </div>
        <div className="quiz-flow-answers">
          {isMultipleChoice ? <div className="quiz-flow-choices">{question.options.map((option,index)=>{
            const item=option && typeof option==="object"?option:{text:String(option??"")};
            const value=String(item.text??"").trim()||`Option ${String.fromCharCode(65+index)}`;
            if(!item.image&&!String(item.text??"").trim())return null;
            return <button type="button" key={index} disabled={questionLocked} aria-pressed={draft===value} className={`${draft===value?"selected":""} ${question.revealed && value===correctAnswer?"correct":""}`} onClick={()=>chooseAnswer(value)}><span>{String.fromCharCode(65+index)}</span><div>{item.image?<img src={item.image} alt={item.imageName||value}/>:null}{item.text?<strong>{item.text}</strong>:null}</div></button>;
          })}</div> : <label className="quiz-flow-answer-label" data-layout-label="Your answer box"><span>Your answer</span><textarea className="quiz-flow-answer-input" value={draft} onChange={e=>setDraft(e.target.value)} disabled={questionLocked} rows={2} maxLength={500} placeholder="Type your answer…" enterKeyHint="done" onFocus={e=>{const field=e.currentTarget;window.setTimeout(()=>{if(document.activeElement===field)field.scrollIntoView({block:"nearest",behavior:"instant"});},250);}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();}}}/></label>}
          <div className={`quiz-flow-answer-status ${pending?.failed?"failed":submitted?"received":""}`} role="status">{answerStatus}</div>
          {question.revealed && hasAnswerReveal ? <div className={`quiz-flow-correct ${answerResultClass}`} data-layout-label="Correct answer panel"><span>Correct answer</span>{correctAnswer?<strong>{correctAnswer}</strong>:null}{question.answerAudio?<audio controls preload="metadata" src={question.answerAudio}/>:null}</div>:null}
        </div>
      </section>
    </TeamChrome>;
  }

  return (
    <TeamChrome
      status={status}
      rail={<LeaderboardRail leaderboard={snapshot.leaderboard} ownId={snapshot.team?.id} />}
      pageClass={isPictureRound ? "picture-round-team-page" : ""}
    >
      {snapshot.live?.timerActive ? (
        <div
          className={`team-timer-overlay team-timer-clock-wrap ${countdown <= 10 ? "urgent" : ""}`}
          ref={timerOverlayRef}
          role="timer"
          aria-label={`${countdown} seconds remaining before the round ends`}
        >
          <div className="team-timer-clock" aria-hidden="true">
            <i className="team-timer-clock-knob" />
            <strong>{countdown}</strong>
          </div>
        </div>
      ) : null}

      <section className={`team-card live-team-card question-team-card ${snapshot.live?.timerActive ? "timer-running" : ""}`}>
        <div className="team-question-topline" data-layout-label="Team header">
          <div className="team-question-team-name"><span>TEAM</span><strong>{snapshot.team.name}</strong></div>
          <div className="team-question-progress">{answeredCount}/{totalRoundQuestions || questions.length} answered</div>
        </div>

        <div className="team-current-round-title" data-layout-label="Round title">{snapshot.round?.title || "Round"}</div>

        <div className="team-question-nav">
          <button className="question-nav-button previous" data-layout-label="Previous button" disabled={!canGoBack} onClick={() => setViewIndex((index) => Math.max(0, index - 1))}>
            <ArrowLeft size={24} />
            <span>Previous</span>
          </button>
          <div className="question-number-display" data-layout-label="Question number"><strong>{question.number ?? viewIndex + 1}</strong><small>QUESTION {question.number ?? viewIndex + 1} of {totalRoundQuestions || questions.length}</small></div>
          <button className={`question-nav-button next ${showNewQuestionAlert ? "new-question-waiting" : ""}`} data-layout-label="Next button" disabled={!canGoForward} onClick={() => setViewIndex((index) => Math.min(questions.length - 1, index + 1))}>
            <span>Next</span>
            <ArrowRight size={24} />
            {showNewQuestionAlert ? <b>NEW</b> : null}
          </button>
        </div>

        <div data-layout-label="Question content area" className={`team-question-stage ${questionLocked ? "is-locked" : ""} ${reviewQuestionMode ? "is-review" : ""} ${question.revealed ? "is-revealed" : ""} ${submitted ? "answer-submitted" : ""} ${hasQuestionImage ? "has-question-image" : ""} ${hasQuestionImage && !hasQuestionText ? "image-only-question" : ""} ${hasAnswerPanelMedia ? "has-answer-media" : ""} ${pictureLayoutClass} ${pictureAnswerEditorPreview ? "picture-answer-editor-preview" : ""} ${answerResultClass}`}>

          <div className="team-question-core lockable-zone">
            {question.image ? (
              <div
                className={`team-media-frame live-team-image ${isPictureRound ? "picture-shared-image-frame" : ""}`}
                data-layout-label="Question image box"
              >
                <img
                  className={isPictureRound ? "picture-question-image" : ""}
                  src={question.image}
                  alt={question.imageName || "Question"}
                />
                {pictureAnswerInSharedFrame ? (
                  <img
                    className="picture-answer-image"
                    src={question.answerImage}
                    alt={question.answerImageName || "Answer"}
                    aria-hidden={!question.revealed && !pictureAnswerEditorPreview}
                  />
                ) : null}
                {showPictureCorrectAnswerOverlay ? (
                  <div
                    className="picture-correct-answer-overlay"
                    data-layout-label="Correct answer overlay"
                    aria-live={question.revealed ? "polite" : undefined}
                  >
                    <span>CORRECT ANSWER</span>
                    {correctAnswer ? (
                      <strong data-layout-label="Correct answer text">{correctAnswer}</strong>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {question.audio ? (
              <div className="team-audio-frame compact-team-audio">
                <Volume2 size={17} />
                <strong>{question.audioName || "Audio question"}</strong>
                <audio ref={teamAudioRef} preload="auto" src={question.audio} />
                <button type="button" className="audio-replay-button" onClick={replayAudio}>
                  <RotateCcw size={15} /> {audioBlocked ? "Play audio" : "Replay"}
                </button>
              </div>
            ) : null}

            {hasQuestionText ? <h1 className="team-question-text" data-layout-label="Question text">{question.text}</h1> : null}
          </div>

          <div className="team-answer-zone lockable-zone">
            {isMultipleChoice ? (
              <div className="team-choice-list live-choice-list">
                {question.options.map((option, index) => {
                  const record = option && typeof option === "object" && !Array.isArray(option)
                    ? { text: String(option.text ?? ""), image: String(option.image ?? ""), imageName: String(option.imageName ?? "") }
                    : { text: String(option ?? ""), image: "", imageName: "" };
                  if (!record.text.trim() && !record.image) return null;
                  const letter = String.fromCharCode(65 + index);
                  const value = record.text.trim() || `Option ${letter}`;
                  const selected = draft === value;
                  const correct = question.revealed && correctAnswer === value;
                  return (
                    <button
                      type="button"
                      key={index}
                      disabled={questionLocked}
                      className={`${selected ? "selected" : ""} ${submitted && selected ? "submitted-choice" : ""} ${correct ? "correct-reveal" : ""} ${record.image ? "has-choice-image" : ""}`}
                      onClick={() => chooseAnswer(value)}
                    >
                      <span>{letter}</span>
                      <div className="live-choice-content">
                        {record.image ? <img src={record.image} alt={record.imageName || `Option ${letter}`} /> : null}
                        {record.text.trim() ? <strong>{record.text}</strong> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {isTextEntry ? (
              <div className="answer-input-shell">
                <div data-layout-label="Your answer box" className={`your-answer-section ${reviewQuestionMode ? "is-review" : ""} ${question.revealed ? "is-revealed" : ""}`}>
                  {isPictureRound || reviewQuestionMode || question.revealed ? <span className="your-answer-label">YOUR ANSWER</span> : null}
                  <textarea
                    className={`${draft.trim() ? "has-answer" : ""} ${submitted ? "submitted-answer" : ""}`}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") return;
                      event.preventDefault();
                      event.currentTarget.blur();
                    }}
                    enterKeyHint="done"
                    disabled={questionLocked}
                    maxLength={500}
                    placeholder={question.type === "Picture" ? "Type what you think the picture is…" : "Type your answer…"}
                  />
                </div>
              </div>
            ) : null}

            {reviewQuestionMode && hasAnswerReveal ? (
              <div className={`revealed-answer-slot ${answerRevealClasses}`} aria-hidden="true" />
            ) : (question.revealed || pictureAnswerEditorPreview) && hasAnswerReveal && !showPictureCorrectAnswerOverlay ? (
              <div data-layout-label="Correct answer panel" className={`revealed-answer-pill ${answerRevealClasses} ${isPictureRound ? "picture-correct-answer-panel" : ""}`}>
                <span>CORRECT ANSWER</span>
                {((question.answerImage && !pictureAnswerInSharedFrame) || question.answerAudio) ? (
                  <div className="revealed-answer-media" data-layout-label="Answer media box">
                    {question.answerImage && !pictureAnswerInSharedFrame ? (
                      <img src={question.answerImage} alt={question.answerImageName || "Answer"} />
                    ) : null}
                    {question.answerAudio ? (
                      <div className="revealed-answer-audio">
                        <Volume2 size={16} aria-hidden="true" />
                        <strong>{question.answerAudioName || "Answer audio"}</strong>
                        <audio controls preload="metadata" src={question.answerAudio} />
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {correctAnswer ? <strong className="revealed-answer-text" data-layout-label="Correct answer text">{correctAnswer}</strong> : null}
              </div>
            ) : null}

          </div>
        </div>

      </section>
    </TeamChrome>
  );
}

import { CalendarDays, Home, Radio, Download, CheckCircle2, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { navItems } from "../data/seed.js";
import { useLiveHostNetwork } from "../hooks/useLiveHostNetwork.js";
import { getSelectedQuiz } from "../utils/quiz.js";
import { exportRecovery, parseRecoveryFile } from "../utils/quizRecovery.js";
import DocxQuizImport from "./DocxQuizImport.jsx";
import GitHubLibraryStatus from "./GitHubLibraryStatus.jsx";
import SimpleDashboard from "./SimpleDashboard.jsx";
import SimpleLiveQuiz from "./SimpleLiveQuiz.jsx";
import SimpleQuizBuilder from "./SimpleQuizBuilder.jsx";

const QUIZ_IN_LOGO_SOURCE = "/QuizPro/Quiz%20In%20Logo.png";

function QuizInSidebarLogo() {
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

  return <canvas ref={canvasRef} className="quiz-in-sidebar-logo" role="img" aria-label="Quiz In" />;
}


const iconMap = {
  Dashboard: Home,
  Quizzes: CalendarDays,
  "Live Quiz": Radio,
};

function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar simple-sidebar">
      <div className="brand-lockup sidebar-brand">
        <QuizInSidebarLogo />
      </div>
      <nav className="side-nav" aria-label="Host navigation">
        {navItems.map((item) => {
          const Icon = iconMap[item];
          return (
            <button key={item} className={item === activePage ? "nav-item active" : "nav-item"} onClick={() => setActivePage(item)}>
              <Icon size={18} /><span>{item}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function TopBar({ state }) {
  const quiz = getSelectedQuiz(state);
  return (
    <header className="topbar simple-topbar">
      <div className="topbar-title">
        <strong>{quiz?.title?.trim() || "Quiz In"}</strong>
        {state.live?.sessionActive ? <span className="live-pill">LIVE</span> : null}
      </div>
    </header>
  );
}

export default function HostShell({ state, updateState, sharedLibrary, storageError, backupStatus, recovered }) {
  const [activePage, setActivePage] = useState(state.live?.sessionActive ? "Live Quiz" : "Quizzes");
  const restoreInput=useRef(null);
  const [restoreError,setRestoreError]=useState("");
  async function restoreFile(event){
    const file=event.target.files?.[0];
    event.target.value="";
    if(!file)return;
    try{
      const recoveredState=parseRecoveryFile(await file.text());
      if(state.live?.sessionActive)throw new Error("Finish or back up the current active session first.");
      if(!window.confirm("Restore this QuizPro backup on this device? Your current local quiz state will be replaced."))return;
      updateState(recoveredState);
      setActivePage(recoveredState.live?.sessionActive?"Live Quiz":"Quizzes");
      setRestoreError("");
    }catch(error){setRestoreError(error.message || "Could not restore this backup.");}
  }
  const network = useLiveHostNetwork(state, updateState);

  const page = useMemo(() => {
    const props = { state, updateState, setActivePage, network };
    if (activePage === "Dashboard") return <SimpleDashboard {...props} />;
    if (activePage === "Live Quiz") return <SimpleLiveQuiz {...props} />;
    return (
      <>
        <GitHubLibraryStatus library={sharedLibrary} />
        {sharedLibrary.remoteLoaded ? (
          <>
            <DocxQuizImport updateState={updateState} />
            <SimpleQuizBuilder {...props} />
          </>
        ) : (
          <div className="shared-library-loading">Loading your shared quizzes from GitHub…</div>
        )}
      </>
    );
  }, [activePage, network, sharedLibrary, state, updateState]);

  return (
    <div className="host-app simple-host-app">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <div className="host-main">
        <TopBar state={state} />
        {state.live?.sessionActive || state.teams?.length ? <div className="host-recovery-bar" role="status">
          <span className={backupStatus === "saved" ? "recovery-ok" : "recovery-pending"}>
            {backupStatus === "saved" ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
            {backupStatus === "saved" ? (recovered ? "Session restored · recovery saved" : "Session recovery saved") : backupStatus === "saving" ? "Saving recovery…" : backupStatus === "disk-only" ? "Device backup saved" : "Backup needs attention"}
          </span>
          <button type="button" className="host-backup-button" onClick={() => exportRecovery(state)}><Download size={15} /> Download backup</button>
        </div> : null}
        {!state.live?.sessionActive ? <div className="host-recovery-bar"><button type="button" className="host-backup-button" onClick={()=>restoreInput.current?.click()}>Restore recovery file</button><input ref={restoreInput} type="file" accept=".json,application/json" hidden onChange={restoreFile}/>{restoreError?<span role="alert">{restoreError}</span>:null}</div>:null}
        {storageError ? <div className="storage-warning">{storageError}</div> : null}
        {page}
      </div>
    </div>
  );
}

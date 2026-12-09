import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import RecordingTimer from "./RecordingTimer";

export interface RecordingContext {
  recording: boolean;
  setRecording: React.Dispatch<React.SetStateAction<boolean>>;
  recordingTransitioning: boolean;
  setRecordingTransitioning: React.Dispatch<React.SetStateAction<boolean>>;
  paused: boolean;
  setPaused: React.Dispatch<React.SetStateAction<boolean>>;
  selectedPid: number | null;
  setSelectedPid: React.Dispatch<React.SetStateAction<number | null>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  elapsedMs: number;
  clearElapsed: () => void;
}

function AppLayout() {
  const location = useLocation();
  const [recording, setRecording] = useState(false);
  const [recordingTransitioning, setRecordingTransitioning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [selectedPid, setSelectedPid] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const elapsedBeforeStartRef = useRef(0);
  const recordingStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!recording || paused) return;

    recordingStartedAtRef.current = Date.now();
    const updateElapsed = () => {
      if (recordingStartedAtRef.current !== null) {
        setElapsedMs(
          elapsedBeforeStartRef.current +
            Date.now() -
            recordingStartedAtRef.current,
        );
      }
    };
    const intervalId = setInterval(updateElapsed, 200);
    updateElapsed();

    return () => {
      clearInterval(intervalId);
      if (recordingStartedAtRef.current === null) return;
      elapsedBeforeStartRef.current +=
        Date.now() - recordingStartedAtRef.current;
      recordingStartedAtRef.current = null;
      setElapsedMs(elapsedBeforeStartRef.current);
    };
  }, [recording, paused]);

  const clearElapsed = () => {
    elapsedBeforeStartRef.current = 0;
    recordingStartedAtRef.current = null;
    setElapsedMs(0);
  };

  const recordingContext: RecordingContext = {
    recording,
    setRecording,
    recordingTransitioning,
    setRecordingTransitioning,
    paused,
    setPaused,
    selectedPid,
    setSelectedPid,
    isLoading,
    setIsLoading,
    elapsedMs,
    clearElapsed,
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="sidebar-brand" to="/" aria-label="Dewey home">
          Dewey
        </NavLink>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <NavLink to="/" end className="sidebar-link">
            Recording
          </NavLink>
          <NavLink to="/transcript" className="sidebar-link">
            Transcript
          </NavLink>
          <NavLink to="/api-page" className="sidebar-link">
            API
          </NavLink>
        </nav>
      </aside>
      <div className="workspace">
        <Outlet context={recordingContext} />
      </div>
      {recording && location.pathname !== "/" && (
        <aside className="recording-popup" aria-label="Recording status">
          <div className="recording-popup-label">
            <span
              className={`recording-live-dot${paused ? " is-paused" : ""}`}
              aria-hidden="true"
            />
            <span>{paused ? "Paused" : "Recording"}</span>
          </div>
          <RecordingTimer
            recording={recording}
            setRecording={setRecording}
            setRecordingTransitioning={setRecordingTransitioning}
            clearElapsed={clearElapsed}
            paused={paused}
            setPaused={setPaused}
            isPidSelected={selectedPid !== null}
            isLoading={isLoading}
            elapsedMs={elapsedMs}
            compact
          />
        </aside>
      )}
    </div>
  );
}

export default AppLayout;

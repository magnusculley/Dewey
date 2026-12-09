import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import RecordingTimer from "./RecordingTimer";

export interface RecordingContext {
  recording: boolean;
  setRecording: React.Dispatch<React.SetStateAction<boolean>>;
  isPidSelected: boolean;
  setIsPidSelected: React.Dispatch<React.SetStateAction<boolean>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  elapsedMs: number;
  resetElapsed: () => void;
}

export interface ApiSettingsContext {
  apiProvider: string;
  setApiProvider: React.Dispatch<React.SetStateAction<string>>;
  apiKey: string;
  setApiKey: React.Dispatch<React.SetStateAction<string>>;
  apiVerified: boolean;
  setApiVerified: React.Dispatch<React.SetStateAction<boolean>>;
  selectedModel: string;
  setSelectedModel: React.Dispatch<React.SetStateAction<string>>;
  models: string[];
  setModels: React.Dispatch<React.SetStateAction<string[]>>;
}

function AppLayout() {
  const location = useLocation();
  const [recording, setRecording] = useState(false);
  const [isPidSelected, setIsPidSelected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [apiProvider, setApiProvider] = useState("OpenAI");
  const [apiKey, setApiKey] = useState("");
  const [apiVerified, setApiVerified] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const elapsedBeforeStartRef = useRef(0);
  const recordingStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!recording) return;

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
  }, [recording]);

  const resetElapsed = () => {
    elapsedBeforeStartRef.current = 0;
    if (recording) recordingStartedAtRef.current = Date.now();
    setElapsedMs(0);
  };

  const recordingContext: RecordingContext = {
    recording,
    setRecording,
    isPidSelected,
    setIsPidSelected,
    isLoading,
    setIsLoading,
    elapsedMs,
    resetElapsed,
  };

  const apiSettingsContext: ApiSettingsContext = {
    apiProvider,
    setApiProvider,
    apiKey,
    setApiKey,
    apiVerified,
    setApiVerified,
    selectedModel,
    setSelectedModel,
    models,
    setModels,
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
        <Outlet context={{ ...recordingContext, ...apiSettingsContext }} />
      </div>
      {recording && location.pathname !== "/" && (
        <aside className="recording-popup" aria-label="Recording status">
          <div className="recording-popup-label">
            <span className="recording-live-dot" aria-hidden="true" />
            <span>Recording</span>
          </div>
          <RecordingTimer
            recording={recording}
            setRecording={setRecording}
            isPidSelected={isPidSelected}
            isLoading={isLoading}
            elapsedMs={elapsedMs}
            resetElapsed={resetElapsed}
            compact
          />
        </aside>
      )}
    </div>
  );
}

export default AppLayout;

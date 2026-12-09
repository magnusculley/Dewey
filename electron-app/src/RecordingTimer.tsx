import { useState, useRef } from "react";
import throbberUrl from "./assets/throbber.gif";


function RecordingTimer({
  recording,
  setRecording,
  setRecordingTransitioning,
  clearElapsed,
  paused,
  setPaused,
  isPidSelected,
  isLoading,
  elapsedMs,
  compact = false,
}: {
  recording: boolean;
  setRecording: React.Dispatch<React.SetStateAction<boolean>>;
  setRecordingTransitioning: React.Dispatch<React.SetStateAction<boolean>>;
  clearElapsed: () => void;
  paused: boolean;
  setPaused: React.Dispatch<React.SetStateAction<boolean>>;
  isPidSelected: boolean;
  isLoading: boolean;
  elapsedMs: number;
  compact?: boolean;
}) {
  const transitionRef = useRef(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isThrobbing, setIsThrobbing] = useState(false);
  const hours = Math.floor(elapsedMs / 3600000);
  const minutes = Math.floor((elapsedMs % 3600000) / 60000);
  const seconds = Math.floor((elapsedMs % 60000) / 1000);
  const startAndStop = async () => {
    if (transitionRef.current) return;
    transitionRef.current = true;
    setIsTransitioning(true);
    setRecordingTransitioning(true);


    const isStarting = !recording;
    if (isStarting) setIsThrobbing(true);


    try {
      const command = recording ? "stop-recording" : "start-recording";
      const result = await window.ipcRenderer.invoke(command);
      if (result.error) {
        console.error(result.error);
        return;
      }
      if (!recording) clearElapsed();
      setRecording(!recording);
      setPaused(false);
    } finally {
      if (isStarting) setIsThrobbing(false);
      transitionRef.current = false;
      setIsTransitioning(false);
      setRecordingTransitioning(false);
    }
  };

  const togglePause = async () => {
    if (transitionRef.current) return;
    transitionRef.current = true;
    setIsTransitioning(true);
    setRecordingTransitioning(true);
    const isResuming = paused;
    if (isResuming) setIsThrobbing(true);

    try {
      const command = isResuming ? "start-recording" : "pause-recording";
      const result = await window.ipcRenderer.invoke(command);
      if (result.error) {
        console.error(result.error);
        return;
      }
      setPaused(!paused);
    } finally {
      if (isResuming) setIsThrobbing(false);
      transitionRef.current = false;
      setIsTransitioning(false);
      setRecordingTransitioning(false);
    }
  };

  return (
    <div className={`stopwatch-container${compact ? " is-compact" : ""}`}>
      {isThrobbing && <img src={throbberUrl} alt="" className="stopwatch-throbber throbbing" />}
      <p className="stopwatch-time" aria-label="Elapsed recording time">
        {hours}:{minutes.toString().padStart(2, "0")}:{seconds.toString().padStart(2, "0")}
      </p>
      <div className="stopwatch-buttons">
        <button
          className="stopwatch-button"
          type="button"
          disabled={(!recording && (!isPidSelected || isLoading)) || isTransitioning}
          onClick={startAndStop}
        >
          {recording ? "Stop" : "Start"}
        </button>
        <button
          className="stopwatch-button"
          type="button"
          disabled={!recording || isTransitioning}
          onClick={togglePause}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
    </div>
  );
}


export default RecordingTimer;



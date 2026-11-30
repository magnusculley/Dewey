import { useState, useRef } from "react";
import throbberUrl from "./assets/throbber.gif";


function RecordingTimer({
  recording,
  setRecording,
  isPidSelected,
  isLoading,
  elapsedMs,
  resetElapsed,
  compact = false,
}: {
  recording: boolean;
  setRecording: React.Dispatch<React.SetStateAction<boolean>>;
  isPidSelected: boolean;
  isLoading: boolean;
  elapsedMs: number;
  resetElapsed: () => void;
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


    const isStarting = !recording;
    if (isStarting) setIsThrobbing(true);


    try {
      const result = await window.ipcRenderer.invoke(recording ? "stop-recording" : "start-recording");
      if (result.error) {
        console.error(result.error);
        return;
      }
      setRecording(!recording);
    } finally {
      if (isStarting) setIsThrobbing(false);
      transitionRef.current = false;
      setIsTransitioning(false);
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
        {!compact && (
          <button
            className="stopwatch-button"
            type="button"
            disabled={isTransitioning}
            onClick={resetElapsed}
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}


export default RecordingTimer;



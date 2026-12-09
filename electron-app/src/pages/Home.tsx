import { useOutletContext } from "react-router-dom";

import RecordingIcon from "../assets/recording.svg?react";
import RecordingTimer from "../RecordingTimer";
import AudioCaptureSelect from "../AudioCaptureSelect";
import GoogleConnect from "../GoogleConnect";
import type { RecordingContext } from "../AppLayout";
import SuggestToDoc from "../SendSuggestion";

function Home() {
  const {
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
  } = useOutletContext<RecordingContext>();

  return (
    <main className="page home-page">
      <header className="page-header">
        <p className="eyebrow">DEWEY / RECORDING</p>
        <h1>Record a conversation</h1>
        <p className="page-description">
          Choose what to capture, then start your recording.
        </p>
      </header>

      <section className="recording-panel" aria-label="Recording controls">
        <div className="recording-selectors">
          <AudioCaptureSelect
            recording={recording}
            recordingTransitioning={recordingTransitioning}
            selectedPid={selectedPid}
            setSelectedPid={setSelectedPid}
            setIsLoading={setIsLoading}
            isLoading={isLoading}
          />
        </div>
        <div className="recording-status">
          <div
            className={`recording-icon${recording && !paused ? " is-recording" : ""}`}
          >
            <RecordingIcon
              width="64"
              height="64"
              fill={recording && !paused ? "#c0392b" : "currentColor"}
              aria-hidden="true"
            />
          </div>
          <p className="recording-prompt">
            {recording
              ? paused
                ? "Recording paused"
                : "Currently recording"
              : "Ready when you are"}
          </p>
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
          />
        </div>
      </section>
      <GoogleConnect />
      <SuggestToDoc text="This is a test of SendSuggestion button"></SuggestToDoc>
    </main>
  );
}

export default Home;

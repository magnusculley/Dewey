import { useOutletContext } from "react-router-dom";

import RecordingIcon from "../assets/recording.svg?react";
import RecordingTimer from "../RecordingTimer";
import AudioCaptureSelect from "../AudioCaptureSelect";
import type { RecordingContext } from "../AppLayout";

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

        <RecordingTimer
          recording={recording}
          setRecording={setRecording}
          isPidSelected={isPidSelected}
          isLoading={isLoading}
        />
      </div>
      <div className="card">
        <AudioCaptureSelect
          setIsPidSelected={setIsPidSelected}
          setIsLoading={setIsLoading}
          isLoading={isLoading}
        />
      </div>
      <button onClick={() => navigate("/transcript")}>
        Open Transcript Page (blank for now)
      </button>
      <button onClick={() => navigate("/api-page")}>
        Open API Dummy Page (blank for now)
      </button>
      <GoogleConnect />
    </>
  );
}
export default Home;

import { useState } from "react";

import RecordingIcon from "../assets/recording.svg?react";
import RecordingTimer from "../RecordingTimer";
import AudioCaptureSelect from "../AudioCaptureSelect";

function Home() {
  const [recording, setRecording] = useState(false);
  const [isPidSelected, setIsPidSelected] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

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
            setIsPidSelected={setIsPidSelected}
            setIsLoading={setIsLoading}
            isLoading={isLoading}
          />
        </div>
        <div className="recording-status">
          <div className={`recording-icon${recording ? " is-recording" : ""}`}>
            <RecordingIcon
              width="64"
              height="64"
              fill={recording ? "#c0392b" : "currentColor"}
              aria-hidden="true"
            />
          </div>
          <p className="recording-prompt">
            {recording ? "Currently recording" : "Ready when you are"}
          </p>
          <RecordingTimer
            recording={recording}
            setRecording={setRecording}
            isPidSelected={isPidSelected}
            isLoading={isLoading}
          />
        </div>
      </section>
    </main>
  );
}
export default Home;

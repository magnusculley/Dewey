import { useRef, useState } from "react";
import SuggestToDoc from "../SendSuggestion";

function TranscriptPage() {
  const [transcriptLines, setTranscriptLines] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [response, setResponse] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<"transcript" | "notes">(
    "transcript",
  );
  const requestIdRef = useRef(0);

  const loadTranscript = async (file: File | undefined) => {
    if (!file) return;

    const requestId = ++requestIdRef.current;
    setError("");
    setResponse("");
    setIsGenerating(false);

    let contents: string;
    try {
      contents = await file.text();
    } catch (readError) {
      if (requestId !== requestIdRef.current) return;
      console.error("Failed to read transcript file:", readError);
      setError(
        "The selected file could not be read. Please try another text file.",
      );
      setTranscriptLines([]);
      setFileName("");
      return;
    }

    if (requestId !== requestIdRef.current) return;
    setFileName(file.name);
    if (!contents.trim()) {
      setTranscriptLines([]);
      setError("The selected transcript is empty.");
      return;
    }

    setTranscriptLines(
      contents.split(/\r?\n/).filter((line) => line.trim().length > 0),
    );
    setIsGenerating(true);
    try {
      const result = await window.ipcRenderer.invoke(
        "generate-response",
        contents,
      );
      if (requestId !== requestIdRef.current) return;
      if (typeof result.response !== "string") {
        throw new Error("The response service returned an invalid response.");
      }
      setResponse(result.response);
    } catch (generationError) {
      if (requestId !== requestIdRef.current) return;
      console.error("Failed to generate transcript notes:", generationError);
      setError(
        generationError instanceof Error
          ? generationError.message
          : "The transcript could not be processed. Please try again.",
      );
    } finally {
      if (requestId === requestIdRef.current) setIsGenerating(false);
    }
  };

  return (
    <main className="transcript-page">
      <header className="page-header">
        <p className="eyebrow">DEWEY / TRANSCRIPT</p>
        <h1>Transcripts &amp; Notes</h1>
        <p className="page-description">
          Upload a transcript to generate notes and review the original text.
        </p>
      </header>

      <section className="transcript-controls" aria-label="Transcript file">
        <div className="transcript-file-control">
          <input
            className="transcript-file-input"
            id="transcript-file"
            type="file"
            accept=".txt,text/plain"
            onChange={(event) => void loadTranscript(event.target.files?.[0])}
          />
          <label
            className="button button-secondary transcript-file-button"
            htmlFor="transcript-file"
          >
            Choose a transcript file
          </label>
        </div>
      </section>

      {error && (
        <p className="transcript-error" role="alert">
          {error}
        </p>
      )}

      <article className="transcript-content">
        <div
          className="transcript-tabs"
          role="tablist"
          aria-label="Transcript and notes"
        >
          <button
            className={`transcript-tab${activeTab === "transcript" ? " is-active" : ""}`}
            id="transcript-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "transcript"}
            aria-controls="transcript-panel"
            onClick={() => setActiveTab("transcript")}
          >
            Transcript
          </button>
          <button
            className={`transcript-tab${activeTab === "notes" ? " is-active" : ""}`}
            id="notes-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "notes"}
            aria-controls="notes-panel"
            onClick={() => setActiveTab("notes")}
          >
            Notes
          </button>
        </div>
        <div
          id={activeTab === "transcript" ? "transcript-panel" : "notes-panel"}
          className="transcript-panel"
          role="tabpanel"
          aria-labelledby={
            activeTab === "transcript" ? "transcript-tab" : "notes-tab"
          }
        >
          <div className="transcript-content-header">
            <h2>
              {activeTab === "transcript" ? "Transcript" : "Generated notes"}
            </h2>
            {fileName && <p className="transcript-filename">{fileName}</p>}
          </div>
          <div className="transcript-panel-content">
            {activeTab === "transcript" && transcriptLines.length > 0 ? (
              <div className="transcript-lines">
                {transcriptLines.map((line, index) => (
                  <p className="transcript-line" key={`${index}-${line}`}>
                    {line}
                  </p>
                ))}
              </div>
            ) : activeTab === "notes" && isGenerating ? (
              <p className="transcript-empty" role="status">
                Generating notes...
              </p>
            ) : activeTab === "notes" && response ? (
              <>
                <p className="transcript-line transcript-response">
                  {response}
                </p>
                <SuggestToDoc
                  text={response}
                  disabled={isGenerating}
                ></SuggestToDoc>
              </>
            ) : activeTab === "transcript" ? (
              <p className="transcript-empty">
                Choose a text file to display its transcript, one line at a
                time.
              </p>
            ) : (
              <p className="transcript-empty">
                Upload a transcript to generate notes.
              </p>
            )}
          </div>
        </div>
      </article>
    </main>
  );
}

export default TranscriptPage;

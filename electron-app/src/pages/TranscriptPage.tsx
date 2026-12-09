import { useState } from "react";

function TranscriptPage() {
  const [transcriptLines, setTranscriptLines] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const loadTranscript = async (file: File | undefined) => {
    if (!file) return;

    setError("");
    try {
      const response = await fetch("http://localhost:8000/api/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ audio_file_path: file.name }),
      });
      const contents = await response.text();
      setTranscriptLines(contents.split(/\r?\n/).filter((line) => line.trim().length > 0));
      setFileName(file.name);
    } catch (readError) {
      console.error("Failed to read transcript file:", readError);
      setError("The selected file could not be read. Please try another text file.");
      setTranscriptLines([]);
      setFileName("");
    }
  };

  return (
    <main className="transcript-page">
      <header className="page-header">
        <p className="eyebrow">DEWEY / TRANSCRIPT</p>
        <h1>Transcripts &amp; Notes</h1>
        <p className="page-description">
          Open a transcript text file to review its contents.
        </p>
      </header>

      <section className="transcript-controls" aria-label="Transcript file">
        <div className="transcript-file-control">
          <input
            className="transcript-file-input"
            id="transcript-file"
            type="file"
            accept=".wav,.txt,text/plain"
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

      {error && <p className="transcript-error" role="alert">{error}</p>}

      <article className="transcript-content">
        <div className="transcript-content-header">
          <h2>Transcript</h2>
          {fileName && <p className="transcript-filename">{fileName}</p>}
        </div>
        {transcriptLines.length > 0 ? (
          <div className="transcript-lines">
            {transcriptLines.map((line, index) => (
              <p className="transcript-line" key={`${index}-${line}`}>{line}</p>
            ))}
          </div>
        ) : (
          <p className="transcript-empty">Choose a text file to display its transcript, one line at a time.</p>
        )}
      </article>
    </main>
  );
}

export default TranscriptPage;
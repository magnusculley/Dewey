import { useNavigate } from "react-router-dom";
import { useState } from "react";

function TranscriptPage() {
  const navigate = useNavigate();
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");
    setTranscript("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("http://localhost:8000/transcribe", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const data: { text: string } = await res.json();
      setTranscript(data.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transcription failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button> </button>
      <button onClick={() => navigate(-1)}>Back</button>
      <h1>Transcript</h1>

      <input type="file" accept="audio/*" onChange={handleFileChange} disabled={loading} />

      {loading && <p>Transcribing...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
      <p>{transcript}</p>
    </div>
  );
}

export default TranscriptPage;
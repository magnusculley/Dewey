import { useState } from "react";

export default function SuggestToDoc({
  text,
  disabled,
}: {
  text: string;
  disabled?: boolean;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  const handleSuggest = async () => {
    setStatus("sending");
    setError(null);
    try {
      await window.ipcRenderer.invoke("google-suggest-text", text); //later can replace this with google-suggest-file and pass in a path
      setStatus("done");
    } catch (err) {
      console.error("Failed to insert suggestion", err);
      setError(
        "Couldn't add the suggestion. Check your connection to Google Docs.",
      );
      setStatus("error");
    }
  };

  return (
    <div>
      <button
        onClick={handleSuggest}
        disabled={disabled || status === "sending" || !text.trim()}
      >
        {status === "sending"
          ? "Adding suggestion…"
          : status === "done"
            ? "Suggestion added! Add again"
            : "Add summary to Google Doc"}
      </button>
      {error && <p>{error}</p>}
    </div>
  );
}

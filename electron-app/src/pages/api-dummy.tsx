import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { ApiSettingsContext } from "../AppLayout";

function ApiDummyPage() {
  const {
    apiProvider: provider,
    setApiProvider: setProvider,
    apiKey,
    setApiKey,
    apiVerified: verified,
    setApiVerified: setVerified,
    selectedModel,
    setSelectedModel,
    models,
    setModels,
  } = useOutletContext<ApiSettingsContext>();
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");

  const providers = ["OpenAI", "Anthropic", "Gemini"];

  const verifyApiKey = async () => {
    setIsVerifying(true);
    setError("");
    setVerified(false);
    setModels([]);
    setSelectedModel("");

    try {
      const APIresponse = await window.ipcRenderer.invoke(
        "verify-api-key",
        provider,
        apiKey.trim(),
      );
      console.log("API key verification response:", APIresponse);
      if (APIresponse.verified !== true) {
        setError("The API key could not be verified.");
        return;
      }

      setVerified(true);
      const modelResponse = await window.ipcRenderer.invoke(
        "get-models"
      );
      const modelNames = modelResponse.map((model: { id: string }) => model.id);
      setModels(modelNames);
    } catch (verifyError) {
      console.error("Failed to load models:", verifyError);
      setError(
        verifyError instanceof Error
          ? verifyError.message
          : "Could not load models.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const selectProvider = (nextProvider: string) => {
    setProvider(nextProvider);
    setApiKey("");
    setVerified(false);
    setModels([]);
    setSelectedModel("");
    setError("");
  };

  return (
    <main className="api-page">
      <header className="page-header">
        <p className="eyebrow">DEWEY / SETTINGS</p>
        <h1>API settings</h1>
        <p className="page-description">
          Connect a provider and choose the model for your transcripts.
        </p>
      </header>
      <section className="api-settings" aria-label="API provider settings">
        <label className="api-field" htmlFor="api-provider">
          Provider
          <select
            id="api-provider"
            value={provider}
            onChange={(event) => selectProvider(event.target.value)}
          >
            {providers.map((providerName) => (
              <option key={providerName} value={providerName}>
                {providerName}
              </option>
            ))}
          </select>
        </label>

        <div className="api-field">
          <label htmlFor="api-key">API key</label>
          <div className="api-key-row">
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              placeholder="Enter your API key"
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value);
                setVerified(false);
                setModels([]);
                setSelectedModel("");
                setError("");
              }}
            />
            <button
              className="button button-secondary"
              type="button"
              onClick={() => void verifyApiKey()}
              disabled={!apiKey.trim() || isVerifying}
            >
              {isVerifying ? "Verifying..." : "Verify key"}
            </button>
          </div>
          <span
            className={`api-key-status${verified ? " is-verified" : ""}`}
            role="status"
          >
            {verified ? "Key verified" : "Key has not been verified"}
          </span>
          {error && (
            <span className="api-key-error" role="alert">
              {error}
            </span>
          )}
        </div>

        <label className="api-field" htmlFor="api-model">
          Model
          <select
            id="api-model"
            value={selectedModel}
            onChange={async (event) => {
              const model = event.target.value;
              setError("");
              try {
                await window.ipcRenderer.invoke("set-model", model);
                setSelectedModel(model);
              } catch (modelError) {
                console.error("Failed to set model:", modelError);
                setError(
                  modelError instanceof Error
                    ? modelError.message
                    : "Could not set the selected model.",
                );
              }
            }}
            disabled={!verified}
          >
            {!verified && <option value="">Verify your API key first</option>}
            {verified && (
              <option value="" disabled>
                {models.length ? "Choose a model" : "No available models"}
              </option>
            )}
            {verified &&
              models.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
          </select>
        </label>
      </section>
    </main>
  );
}

export default ApiDummyPage;

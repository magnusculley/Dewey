import { useState, useEffect } from "react";

interface SystemProcess {
  pid: number;
  name: string;
}

function AudioCaptureSelect({ 
  recording,
  recordingTransitioning,
  setIsPidSelected,
  setIsLoading,
  isLoading
}: {
  recording: boolean;
  recordingTransitioning: boolean;
  setIsPidSelected: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  isLoading: boolean;
}) {
  const [processList, setProcessList] = useState<SystemProcess[]>([]);

  const fetchProcesses = async () => {
    setIsLoading(true);
    try {
      // Call the API in main.ts through preload.ts
      const process_list = await window.ipcRenderer.invoke(
        "get-running-processes",
      );
      setProcessList(process_list);
    } catch (error) {
      console.error("Failed to load processes", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProcesses();
  }, []);

  const handlePidChange = async (pid: number) => {
    if (recording || recordingTransitioning) return;
    if (!pid) {
      setIsPidSelected(false);
      return;
    }
    setIsLoading(true);
    setIsPidSelected(false);
    // send selected PID to electron backend
    try {
      const response = await window.ipcRenderer.invoke("set-active-pid", pid);
      console.log("Set active PID response:", response);
      setIsPidSelected(true);
    } catch (error) {
      console.error("Failed to set active PID", error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <label className="select-field" htmlFor="audio-process">
      <span>Select audio input</span>
      <select
        id="audio-process"
        onChange={(e) => handlePidChange(Number(e.target.value))}
        disabled={isLoading || recording || recordingTransitioning}
      >
        <option value="" key="default">--Select an audio source--</option>
        {processList.map((p) => (
          <option value={p.pid} key={p.pid}>
            {p.name} (PID: {p.pid})
          </option>
        ))}
      </select>
      {isLoading && <span className="field-hint" role="status">Loading audio sources...</span>}
    </label>
  );
}

export default AudioCaptureSelect;

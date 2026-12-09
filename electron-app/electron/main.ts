import "dotenv/config";
import { app, BrowserWindow, ipcMain } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { spawn, ChildProcess } from "node:child_process";
import path from "node:path";
import {
  signInWithGoogle,
  getSavedClient,
  saveSelectedFileId,
  getSelectedFileId,
  signOutGoogle,
} from "./google/oauth";
import { appendSuggestion, suggestFromFile } from "./google/googleDocs";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, "..");

export const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
export const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
export const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, "public")
  : RENDERER_DIST;

let win: BrowserWindow | null;
let pythonProcess: ChildProcess | null = null;

function startFastAPIServer() {
  const scriptPath = path.join(process.env.APP_ROOT, "..", "audio", "main.py");
  const audioDir = path.join(process.env.APP_ROOT, "..", "audio");
  const pythonCommand = process.platform === "win32" ? "python" : "python3";

  pythonProcess = spawn(pythonCommand, [scriptPath], {
    stdio: "inherit",
    cwd: audioDir,
  });
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    show: false,
    minWidth: 600,
    minHeight: 400,
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
    },
  });

  win.once("ready-to-show", () => {
    win?.show();
  });

  win.webContents.on("did-finish-load", () => {
    win?.webContents.send("main-process-message", new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
}

// 1. Start Python backend and open window on launch
app.whenReady().then(() => {
  startFastAPIServer();
  createWindow();
});

// 2. Terminate the Python server when Electron quits to avoid orphaned processes
app.on("will-quit", () => {
  if (pythonProcess) {
    // change this later so sign-in persists
    signOutGoogle();
    console.log("Signed out");

    pythonProcess.kill();
    pythonProcess = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handler
ipcMain.handle("get-running-processes", async () => {
  //need retried because of race condition between electron and fastapi server booting up
  const maxRetries = 6;
  const retryDelayMs = 500;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch("http://127.0.0.1:8000/audio-pids", {
        method: "GET",
      });

      return await response.json();
    } catch (error) {
      if (attempt === maxRetries) {
        console.error("FastAPI unreachable after retries:", error);
        return [];
      }
      // Wait before retrying while the server finishes booting
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
});

async function sendRecordingCommand(command: string, body: object = {}) {
  try {
    const response = await fetch(`http://127.0.0.1:8000/recording/${command}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    // If response is okay, return data (or empty if no data), otherwise return error
    return response.ok ? (data ?? {}) : { error: data.detail };
  } catch (error) {
    console.error(`Recording command "${command}" failed:`, error);
    return { error: "Couldn't reach the audio server" };
  }
}

ipcMain.handle("start-recording", (_event, pid: number) =>
  sendRecordingCommand("start", { pid }),
);

ipcMain.handle("pause-recording", () => sendRecordingCommand("pause"));
ipcMain.handle("stop-recording", () => sendRecordingCommand("stop"));
ipcMain.handle("save-recording", () => sendRecordingCommand("save"));

ipcMain.handle(
  "verify-api-key",
  async (_event, provider: string, apiKey: string) => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/processing/verify-api-key",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, api_key: apiKey }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `API key verification failed (${response.status}): ${await response.text()}`,
        );
      }
      return await response.json();
    } catch (error) {
      console.error("Error verifying API key:", error);
      throw error;
    }
  },
);

ipcMain.handle("get-models", async () => {
  try {
    const response = await fetch(
      "http://127.0.0.1:8000/processing/get-models",
      {
        method: "GET",
      },
    );
    if (!response.ok) {
      throw new Error(
        `Fetching models failed (${response.status}): ${await response.text()}`,
      );
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching models:", error);
    throw error;
  }
});

ipcMain.handle("set-model", async (_event, model: string) => {
  try {
    const response = await fetch("http://127.0.0.1:8000/processing/set-model", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model }),
    });
    if (!response.ok) {
      throw new Error(
        `Setting model failed (${response.status}): ${await response.text()}`,
      );
    }
    return await response.json();
  } catch (error) {
    console.error("Error setting model:", error);
    throw error;
  }
});

ipcMain.handle("generate-response", async (_event, transcript: string) => {
  try {
    const response = await fetch("http://127.0.0.1:8000/processing/generate-response", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    });
    if (!response.ok) {
      throw new Error(`Generating response failed (${response.status}): ${await response.text()}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Error generating response:", error);
    throw error;
  }
});

ipcMain.handle("set-active-pid", async (_event, pid: number) => {
  try {
    // Post PID to FastAPI backend to start audio capture
    const response = await fetch("http://127.0.0.1:8000/set-selected-pid", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pid }),
    });

    return await response.json();
  } catch (error) {
    console.error("Error setting active PID:", error);
    throw error;
  }
});

ipcMain.handle("google-status", () => getSavedClient() !== null);
ipcMain.handle("google-connect", async () => {
  const { fileId } = await signInWithGoogle();
  if (fileId) saveSelectedFileId(fileId);
  return { fileId };
});
ipcMain.handle("google-suggest-text", async (_e, text: string) => {
  const id = getSelectedFileId();
  if (!id) throw new Error("No document selected yet");
  await appendSuggestion(id, text);
});

// Use the text read from the AI output file as the suggestion
ipcMain.handle("google-suggest-file", async (_e, filePath: string) => {
  await suggestFromFile(filePath);
});

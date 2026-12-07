import uvicorn
import threading
from capture import pids_capture
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from capture.app_capture import AppCapture
from capture.mic_capture import MicCapture
from processing.byok import LLM

class SelectedProcess(BaseModel):
    pid: int

class VerifyApiKeyRequest(BaseModel):
    provider: str
    api_key: str

class SetModelRequest(BaseModel):
    model: str

app = FastAPI()
app_capture = AppCapture()
mic_capture = MicCapture()
LLM_instance = LLM()
selected_pid: int | None = None
recording_lock = threading.Lock()
recording_chunk_index = 0




@app.get("/audio-pids")
def get_audio_pids():
    return pids_capture.get_active_audio_pids()


@app.post("/set-selected-pid")
def set_selected_pid(request: SelectedProcess):
    app_capture.set_active_pid(request.pid)
    return {"pid": request.pid, "status": "selected"}


@app.post("/recording/start")
def start_recording():
    global recording_chunk_index
    with recording_lock:
        next_chunk_index = recording_chunk_index + 1
        app_capture.start_capture(next_chunk_index)
        mic_capture.start_capture(next_chunk_index)
        recording_chunk_index = next_chunk_index
    print(f"Start recording chunk {recording_chunk_index}")
    return {"status": "recording started", "chunk": recording_chunk_index}


@app.post("/recording/pause")
def pause_recording():
    with recording_lock:
        app_capture.stop_capture()
        mic_capture.stop_capture()
    print("Pause recording")
    return {"status": "recording paused"}


@app.post("/recording/stop")
def stop_recording():
    global recording_chunk_index
    with recording_lock:
        app_capture.stop_capture()
        mic_capture.stop_capture()
        recording_chunk_index = 0
    print("Stop recording")
    return {"status": "recording stopped"}

@app.post("/processing/verify-api-key")
def verify_api_key(request: VerifyApiKeyRequest):
    verified = LLM_instance.set_and_verify_api_key(request.api_key, request.provider)
    print(verified)
    return {"verified": verified}

@app.get("/processing/get-models")
def get_models():
    try:
        models = LLM_instance.list_models()
        return models
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e
    
@app.post("/processing/set-model")
def set_model(request: SetModelRequest):
    try:
        LLM_instance.set_model(request.model)
        return {"status": "model set", "model": request.model}
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

#has to be guarded and at the end of file
if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)



import os
import time

import uvicorn
import threading
import tempfile, shutil
from capture import pids_capture
from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor
from processing.processing import load_transcribe_models, transcribe_audio
from capture.app_capture import AppCapture
from capture.mic_capture import MicCapture
    
from capture.app_capture import AppCapture
from capture.mic_capture import MicCapture
from processing.processing import load_transcribe_models, transcribe_audio
from processing import chunk_queue
from processing.byok import LLM

class SelectedProcess(BaseModel):
    pid: int

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_transcribe_models(2)
    yield

app = FastAPI(lifespan=lifespan)
CHUNK_SECONDS = 80000  # length of each audio piece sent for transcription
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")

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
chunk_queue.start_worker() # transcribes finished chunks in the background while recording continues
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
    # outputs to output/<date>/app_0000.wav, mic_0000.wav, ...
    session_dir = os.path.join(OUTPUT_DIR, time.strftime("%Y%m%d-%H%M%S"))
    with recording_lock:
        # Mic capture has to start first
        mic_capture.start_capture(session_dir, CHUNK_SECONDS, chunk_queue.enqueue_chunk)
        try:
            app_capture.start_capture(session_dir, CHUNK_SECONDS, chunk_queue.enqueue_chunk)
        except Exception:
            # Stop mic if app capture fails
            mic_capture.stop_capture()
            raise
    print("Start recording")
    return {"status": "recording started"}


@app.post("/recording/pause")
def pause_recording():
    with recording_lock:
        app_capture.stop_capture()
        mic_capture.stop_capture()
    print("Pause recording")
    return {"status": "recording paused"}

@app.post("/transcribe")
def transcribe(audio: UploadFile = File(...)):
    suffix = os.path.splitext(audio.filename or "")[1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(audio.file, tmp)
        tmp_path = tmp.name
    try:
        return {"text": transcribe_audio(tmp_path)}
    finally:
        os.remove(tmp_path)

@app.post("/recording/stop")
def stop_recording():
    global recording_chunk_index
    with recording_lock:
        app_capture.stop_capture()
        mic_capture.stop_capture()
        recording_chunk_index = 0
    print("Stop recording")
    """
    app_path = app_capture.get_audio_file_path()
    mic_path = mic_capture.get_audio_file_path()
    with ThreadPoolExecutor(max_workers=2) as pool:
        app_future = pool.submit(transcribe_audio, app_path, 0)
        mic_future = pool.submit(transcribe_audio, mic_path, 1)
        app_text = app_future.result()
        mic_text = mic_future.result()
    """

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



import uvicorn
from capture import pids_capture
from fastapi import FastAPI
from pydantic import BaseModel
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor
from processing.processing import load_transcribe_models, transcribe_audio
from capture.app_capture import AppCapture
from capture.mic_capture import MicCapture
    
from capture.app_capture import AppCapture
from capture.mic_capture import MicCapture
from processing.processing import load_transcribe_model, transcribe_audio

class SelectedProcess(BaseModel):
    pid: int

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_transcribe_models(2)
    yield

app = FastAPI(lifespan=lifespan)
app_capture = AppCapture()
mic_capture = MicCapture()
selected_pid: int | None = None


@app.get("/audio-pids")
def get_audio_pids():
    return pids_capture.get_active_audio_pids()

@app.post("/set-selected-pid")
def set_selected_pid(request: SelectedProcess):
    app_capture.set_active_pid(request.pid)
    return {"pid": request.pid, "status": "selected"}

@app.post("/recording/start")
def start_recording():
    app_capture.start_capture()
    mic_capture.start_capture()
    print("Start recording")
    return {"status": "recording started"}


@app.post("/recording/stop")
def stop_recording():
    app_capture.stop_capture()
    mic_capture.stop_capture()
    print("Stop recording")
    app_path = app_capture.get_audio_file_path()
    mic_path = mic_capture.get_audio_file_path()
    with ThreadPoolExecutor(max_workers=2) as pool:
        app_future = pool.submit(transcribe_audio, app_path, 0)
        mic_future = pool.submit(transcribe_audio, mic_path, 1)
        app_text = app_future.result()
        mic_text = mic_future.result()

    return {"status": "recording stopped", "app_text": app_text, "mic_text": mic_text}

#has to be guarded and at the end of file
if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)

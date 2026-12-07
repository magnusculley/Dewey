import time
from nemo.collections.asr.models import ASRModel

asr_models = []

def load_transcribe_models(count=2):
    start = time.perf_counter()
    for _ in range(count):
        asr_models.append(ASRModel.from_pretrained(model_name="nvidia/canary-1b-v2"))
    print(f"Loaded {count} models in {time.perf_counter() - start:.2f}s")

def transcribe_audio(audio_file_path, model_index=0):
    output = asr_models[model_index].transcribe(
        [audio_file_path],
        source_lang="en",
        target_lang="en",
        timestamps=True,
        batch_size=1,
        num_workers=0,
    )
    return output[0].text

import time
"""
WhisperX: A library for speech recognition, alignment, and speaker diarization.


import whisperx
from whisperx.diarize import DiarizationPipeline

# Example usage to be customized
device = "cpu"

audio_file = "audio/processing/17-530.mp3" 
batch_size = 16 # reduce if low on GPU mem
compute_type = "float16" # change to "int8" if low on GPU mem (may reduce accuracy)

# 1. Transcribe with original whisper (batched)
model = whisperx.load_model("large-v2", device, compute_type=compute_type)

# save model to local path (optional)
# model_dir = "/path/"
# model = whisperx.load_model("large-v2", device, compute_type=compute_type, download_root=model_dir)

audio = whisperx.load_audio(audio_file)

result = model.transcribe(audio, batch_size=batch_size, interleaved_context=True)
print(result["segments"]) # before alignment

# delete model if low on GPU resources
# import gc; import torch; gc.collect(); torch.cuda.empty_cache(); del model

# 2. Align whisper output
model_a, metadata = whisperx.load_align_model(language_code=result["language"], device=device)
result = whisperx.align(result["segments"], model_a, metadata, audio, device, return_char_alignments=False)

print(result["segments"]) # after alignment

# delete model if low on GPU resources
# import gc; import torch; gc.collect(); torch.cuda.empty_cache(); del model_a

# add min/max number of speakers if known
# diarize_model(audio, min_speakers=min_speakers, max_speakers=max_speakers)


# 2. Align whisper output
model_a, metadata = whisperx.load_align_model(language_code=result["language"], device=device)
result = whisperx.align(result["segments"], model_a, metadata, audio, device, return_char_alignments=False)

print(result["segments"]) # after alignment

# delete model if low on GPU resources
# import gc; import torch; gc.collect(); torch.cuda.empty_cache(); del model_a

# 3. Assign speaker labels
diarize_model = DiarizationPipeline(token=YOUR_HF_TOKEN, device=device)

# add min/max number of speakers if known
diarize_segments = diarize_model(audio)
# diarize_model(audio, min_speakers=min_speakers, max_speakers=max_speakers)

result = whisperx.assign_word_speakers(diarize_segments, result)
print(diarize_segments)
print(result["segments"]) # segments are now assigned speaker IDs

"""

from nemo.collections.asr.models import ASRModel
 
start_time = time.perf_counter()
asr_ast_model = ASRModel.from_pretrained(model_name="nvidia/canary-1b-v2")

output = asr_ast_model.transcribe(['audio/processing/17-530.wav'], source_lang='en', target_lang='en', TimeStamps=True, pin_memory=False, batch_size=1, num_workers=4)
# word_timestamps = output[0].timestamp['word'] # word level timestamps for first sample
# segment_timestamps = output[0].timestamp['segment']

# for stamp in segment_timestamps:
#     print(f"{stamp['start']}s - {stamp['end']}s : {stamp['segment']}")
print(output[0].text)



elapsed_time = time.perf_counter() - start_time
print(f"Processing completed in {elapsed_time:.2f} seconds")
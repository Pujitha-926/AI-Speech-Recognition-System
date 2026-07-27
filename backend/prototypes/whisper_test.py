import whisper
import time

print("Loading Whisper model...")

start = time.time()

model = whisper.load_model("base")

print("Model loaded successfully!")

audio_file = "audio/ttsmaker-file-2026-7-5-13-37-48.wav"

print("Transcribing...")

result = model.transcribe(audio_file)

end = time.time()

print("\n========== TRANSCRIPT ==========\n")
print(result["text"])

print("\n===============================")
print(f"Time Taken: {end-start:.2f} seconds")
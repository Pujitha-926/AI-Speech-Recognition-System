import speech_recognition as sr
from pydub import AudioSegment
from pydub.utils import make_chunks
import os

recognizer = sr.Recognizer()
full_transcript = ""

audio = AudioSegment.from_wav("audio/ttsmaker-file-2026-7-5-13-37-48.wav")

chunk_length_ms = 30000
chunks = make_chunks(audio, chunk_length_ms)

print(f"Total Chunks: {len(chunks)}")

os.makedirs("audio_chunks", exist_ok=True)

for i, chunk in enumerate(chunks):
    chunk_name = f"audio_chunks/chunk_{i+1}.wav"

    chunk.export(chunk_name, format="wav")

    print(f"Processing {chunk_name}...")

    try:
        with sr.AudioFile(chunk_name) as source:
            audio_data = recognizer.record(source)

        text = recognizer.recognize_google(audio_data)

        print(f"Chunk {i+1}: {text}")

        full_transcript += text + "\n"

    except sr.UnknownValueError:
        print(f"Could not understand Chunk {i+1}")

    except sr.RequestError as e:
        print(f"Google API Error: {e}")

with open("output/long_audio_transcript.txt", "w", encoding="utf-8") as file:
    file.write(full_transcript)

print("\nTranscript saved successfully!")
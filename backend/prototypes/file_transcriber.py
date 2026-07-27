import speech_recognition as sr  # type: ignore[import-not-found]

recognizer = sr.Recognizer()

audio_file = "audio/ttsmaker-file-2026-7-5-13-37-48.wav"

with sr.AudioFile(audio_file) as source:
    audio = recognizer.record(source)

try:
    text = recognizer.recognize_google(audio)

    print("Recognized Text:\n")
    print(text)

    with open("output/transcript.txt", "w", encoding="utf-8") as file:
        file.write(text)

    print("\nTranscript saved to output/transcript.txt")

except sr.UnknownValueError:
    print("Could not understand audio.")

except sr.RequestError:
    print("Google Speech Recognition service unavailable.")
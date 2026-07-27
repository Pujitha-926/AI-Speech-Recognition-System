import speech_recognition as sr
import os

recognizer = sr.Recognizer()

audio_file = input("Enter the path of the WAV file: ")

if not os.path.exists(audio_file):
    print("❌ File does not exist.")
    exit()

try:
    with sr.AudioFile(audio_file) as source:
        print("Loading audio...")
        audio = recognizer.record(source)

    print("Recognizing speech...")
    text = recognizer.recognize_google(audio)

    print("\nRecognized Text:\n")
    print(text)

    with open("output/dynamic_transcript.txt", "w", encoding="utf-8") as file:
        file.write(text)

    print("\n✅ Transcript saved successfully!")

except sr.UnknownValueError:
    print("Could not understand the audio.")

except sr.RequestError as e:
    print(f"Google Speech Recognition service error: {e}")

except Exception as e:
    print(f"Error: {e}")
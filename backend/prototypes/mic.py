import speech_recognition as sr

recognizer = sr.Recognizer()

try:
    with sr.Microphone() as source:
        print("🎤 Microphone is ready.")
        print("Please speak...")

        # Adjust for background noise
        recognizer.adjust_for_ambient_noise(source, duration=1)

        audio = recognizer.listen(source)

        print("Processing...")

    text = recognizer.recognize_google(audio)

    print("\nRecognized Text:")
    print(text)

    with open("output/mic_transcript.txt", "w", encoding="utf-8") as file:
        file.write(text)

    print("\nTranscript saved successfully!")

except sr.UnknownValueError:
    print("Sorry, I couldn't understand what you said.")

except sr.RequestError as e:
    print(f"Google Speech Recognition service error: {e}")

except Exception as e:
    print(f"Error: {e}")
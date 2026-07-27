import whisper

# Load the model only once
model = whisper.load_model("small")


def transcribe_audio(audio_path, language=None):
    """
    Transcribe an audio file using Whisper.

    Parameters:
        audio_path (str): Path to the audio file

    Returns:
        str: Transcribed text
    """

    transcribe_kwargs = {
        "fp16": False,
    }

    if language and language.lower() != "auto":
        transcribe_kwargs["language"] = language

    result = model.transcribe(audio_path, **transcribe_kwargs)

    return {
        "text": result["text"],
        "language": result["language"]
    }
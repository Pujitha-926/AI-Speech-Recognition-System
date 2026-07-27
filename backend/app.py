from transcriber.whisper_engine import transcribe_audio
from styles import load_css
from components import info_card

import streamlit as st
import os
import time

# -------------------------------
# Page Configuration
# -------------------------------
st.set_page_config(
    page_title="AI Speech Recognition",
    page_icon="🎤",
    layout="wide",
    initial_sidebar_state="expanded"
)

load_css()

# -------------------------------
# Sidebar
# -------------------------------

with st.sidebar:

    st.title("🎤 Whisper AI")

    st.markdown("---")

    st.write(
        """
        Convert speech into text using
        **OpenAI Whisper**.
        """
    )

    st.markdown("### Supported Formats")

    st.write("• WAV")
    st.write("• MP3")
    st.write("• FLAC")
    st.write("• M4A")

    st.markdown("---")

    st.caption("Version 1.0")

# -------------------------------
# Header
# -------------------------------

st.title("🎤 AI Speech Recognition")

st.markdown(
    """
Fast • Accurate • Offline

Upload an audio file and generate high-quality transcripts using **OpenAI Whisper**.
"""
)

st.markdown("---")

# -------------------------------
# Upload
# -------------------------------

uploaded_file = st.file_uploader(
    "Upload Audio File",
    type=["wav", "mp3", "flac", "m4a"]
)

# -------------------------------
# Layout
# -------------------------------

left_col, right_col = st.columns([1, 2], gap="large")

transcript = None
language = ""
processing_time = 0
word_count = 0
character_count = 0

# ==========================
# LEFT PANEL
# ==========================

with left_col:

    if uploaded_file:

        os.makedirs("uploads", exist_ok=True)

        file_path = os.path.join("uploads", uploaded_file.name)

        with open(file_path, "wb") as f:
            f.write(uploaded_file.getbuffer())

        file_size = uploaded_file.size / (1024 * 1024)

        file_extension = uploaded_file.name.split(".")[-1].upper()

        info_card(
            "📁 File Information",
            [
                ("File Name", uploaded_file.name),
                ("File Size", f"{file_size:.2f} MB"),
                ("Format", file_extension),
            ],
        )

    transcribe_clicked = st.button(
        "🚀 Transcribe",
        use_container_width=True
    )

# ==========================
# TRANSCRIBE
# ==========================

if transcribe_clicked:

    if uploaded_file is None:

        st.warning("Please upload an audio file.")

    else:

        start = time.time()

        with st.spinner("Transcribing..."):

            result = transcribe_audio(file_path)

        end = time.time()

        transcript = result["text"]

        language = result["language"]

        processing_time = end - start

        word_count = len(transcript.split())

        character_count = len(transcript)

        st.toast("✅ Transcription completed!")

# ==========================
# LEFT PANEL (Statistics)
# ==========================

with left_col:

    if transcript:

        info_card(
            "📊 Statistics",
            [
                ("Language", language.upper()),
                ("Processing Time", f"{processing_time:.2f} sec"),
                ("Words", word_count),
                ("Characters", character_count),
            ],
        )

# ==========================
# RIGHT PANEL
# ==========================

with right_col:

    st.subheader("📝 Transcript")

    if transcript:

        st.text_area(
            "",
            transcript,
            height=500,
            label_visibility="collapsed",
        )

        st.download_button(
            "📥 Download Transcript",
            transcript,
            file_name="transcript.txt",
            mime="text/plain",
            use_container_width=True,
        )

        with st.expander("ℹ About this transcription"):

            st.write(
                """
- Generated using OpenAI Whisper
- Processed locally
- Supports WAV, MP3, FLAC and M4A
- Download as TXT
"""
            )

    else:

        st.info("Upload an audio file and click **Transcribe** to generate the transcript.")
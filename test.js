require('dotenv').config();
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
const fs = require('fs');
const { Readable } = require('stream');

// Initialize ElevenLabs client
const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

const voiceId = process.env.ELEVENLABS_VOICE_ID; // e.g., your custom voice ID

async function generateAudio() {
  try {
    // Example text (you can include audio tags like [happy], [whispering], etc.)
    const text = "Hello [happy], Rachit Venkatesh! Congratulations on completing your project!";

    // Generate the audio stream
    const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
      model_id: "eleven_v3", // the expressive model that supports audio tags
      text,
      voice_settings: {
        stability: 0.5,      // 0 = more expressive, 1 = more stable
        similarity_boost: 0.8,
      },
      output_format: "mp3_44100_128", // optional, controls bitrate/quality
    });

    // Save the audio to file
    const writeStream = fs.createWriteStream("output.mp3");
    Readable.fromWeb(audioStream).pipe(writeStream);

    writeStream.on("finish", () => console.log("✅ Saved to output.mp3"));
  } catch (error) {
    console.error("Error generating audio:", error);
  }
}

generateAudio();

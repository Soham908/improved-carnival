import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import "dotenv/config";
import { writeFile } from "fs/promises";

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

// Lock these settings for consistency
const VOICE_SETTINGS = {
  stability: 0.90,
  similarity_boost: 0.92,
  style: 0.0,
  use_speaker_boost: false,
};

const FIXED_SEED = 12345;
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID;
console.log(VOICE_ID);

async function generateVO() {
  // Screen 2: Static intro
  const screen2 = await elevenlabs.textToDialogue.convert({
    inputs: [
      {
        text: "[indian accent][professional][excited] Hello Shirish Vora, Welcome to your quarter 2 performace review",
        voiceId: VOICE_ID!,
        voice_settings: VOICE_SETTINGS,
      },
    ],
  });
  await writeFile("./sohamVO/screen2_intro.mp3", screen2);
  console.log("✅ Generated: screen2_intro.mp3");



  console.log("\n🎉 All VOs generated successfully!");
}

generateVO().catch(console.error);
// cartesia, eleven labs, inworld
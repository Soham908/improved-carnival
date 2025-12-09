import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import "dotenv/config";
import { writeFile } from "fs/promises";
import { join } from "path";

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

type VoiceSettings = {
  stability?: number;
  similarity_boost?: number;
  style?: number;
  use_speaker_boost?: boolean;
};

async function generateMultilingualV2Speech({
  text,
  voiceId,
  voice_settings,
}: {
  text: string;
  voiceId: string;
  voice_settings?: VoiceSettings;
}) {
  // Using textToSpeech.convert (single voice, simpler, no audio tags support)
  const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
    text,
    modelId: "eleven_multilingual_v2",
    voice_settings,
  });
  return audioStream;
}

async function generateV3DialogueSpeech({
  inputs,
}: {
  inputs: {
    text: string;
    voiceId: string;
    voice_settings?: VoiceSettings;
  }[];
}) {
  // Using textToDialogue.convert (supports audio tags, expressive, multi-voice)
  const audioBuffer = await elevenlabs.textToDialogue.convert({
    inputs,
  });
  return audioBuffer;
}

/**
 * Main dispatcher to generate speech audio using requested model/version
 * @param options
 * @param options.mode 'multilingual_v2' | 'eleven_v3_dialogue'
 * @param options.text Text to synthesize (for multilingual_v2)
 * @param options.inputs Inputs array (for dialogue mode)
 * @param options.voiceId voiceId (for multilingual_v2)
 * @param options.voice_settings voiceSettings for either mode
 */
async function generateSpeech({
  mode,
  text,
  inputs,
  voiceId,
  voice_settings,
}: {
  mode: "multilingual_v2" | "eleven_v3_dialogue" | "eleven_turbo_v2_5" | "eleven_v3";
  text?: string;
  inputs?: {
    text: string;
    voiceId: string;
    voice_settings?: VoiceSettings;
  }[];
  voiceId?: string;
  voice_settings?: VoiceSettings;
}) {
  if (mode === "multilingual_v2" || mode === 'eleven_turbo_v2_5') {
    console.log(text, voiceId);
    
    if (!text || !voiceId) throw new Error("text and voiceId are required for multilingual_v2 mode");
    return generateMultilingualV2Speech({ text, voiceId, voice_settings });
  } else if (mode === "eleven_v3_dialogue") {
    if (!inputs || inputs.length === 0) throw new Error("inputs are required for eleven_v3_dialogue mode");
    return generateV3DialogueSpeech({ inputs });
  } else {
    throw new Error(`Unsupported mode: ${mode}`);
  }
}

// Example usage:

async function main() {
  // Multilingual v2 example
//   const audioV2 = await generateSpeech({
//     mode: "multilingual_v2",
//     text: "Hello Trishal Iyyer",
//     voiceId: process.env.ELEVENLABS_VOICE_ID!,
//     voice_settings: {
//       stability: 0.85,
//       similarity_boost: 0.9,
//     },
//   });
//   await writeFile(join(process.cwd(), "output_multilingual_v2.mp3"), audioV2);
//   console.log("Saved multilingual_v2 output");

  // const audioV2_5 = await generateSpeech({
  //   mode: "eleven_turbo_v2_5",
  //   text: "[indian accent] Hello Trishal Iyyer",
  //   voiceId: process.env.ELEVENLABS_VOICE_ID!,
  //   voice_settings: {
  //     stability: 0.85,
  //     similarity_boost: 0.9,
  //   },
  // });
  // await writeFile(join(process.cwd(), "output_multilingual_v2_5.mp3"), audioV2_5);
  // console.log("Saved multilingual_v2_5 output");


  // Eleven v3 dialogue example
  const audioV3 = await generateSpeech({
    mode: "eleven_v3_dialogue",
    inputs: [
      {
        text: "[indian accent][friendly] Welcome to your Quarter Two performance review. [pause: 0.3s] [cheerful] Let's unpack your numbers and spot new growth opportunities together.",
        voiceId: process.env.ELEVENLABS_VOICE_ID!,
        voice_settings: {
          stability: 0.85,
          similarity_boost: 0.9,
        },
      },
    ],
  });
  await writeFile(join(process.cwd(), "output_eleven_v3_dialogue.mp3"), audioV3);
  console.log("Saved eleven_v3_dialogue output");

}

main().catch(console.error);

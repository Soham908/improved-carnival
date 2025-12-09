// server.js
require('dotenv').config();
const xlsx = require('xlsx');
const axios = require('axios');
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
const { S3Client, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');

// Import Modules
const { determineAudioAssets, AWS_S3_CONFIG } = require('./new_audio_mapping');
const { getCalculatedTextAssets, getArticleAssets, getProductAssets } = require('./new_data_processor');

// Configs
const NEXRENDER_CONFIG = {
    apiUrl: "https://api.nexrender.com/api/v2/jobs",
    apiKey: process.env.NEXRENDER_API_KEY
};

const s3Client = new S3Client({
    region: AWS_S3_CONFIG.region,
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY
    }
});

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

// --- Helper: Generate Name Audio ---
// --- Helper: Generate Name Audio (Using Dialogue / Studio Endpoint) ---
async function generateAndUploadName(customerName) {
    const filename = `eleven_labs_name_callout/${customerName.replace(/\s+/g, '-')}.mp3`;
    const fullUrl = `https://${process.env.S3_BUCKET}.s3.${process.env.S3_REGION}.amazonaws.com/${filename}`;

    try {
        await s3Client.send(new HeadObjectCommand({ Bucket: AWS_S3_CONFIG.bucket, Key: filename }));
        console.log("⚡ Audio cached:", fullUrl);
        return fullUrl;
    } catch (e) { /* Not found, proceed */ }

    console.log("🎙️ Generating name callout (Dialogue Endpoint)...");
    try {
        // Using textToDialogue (Speech-to-Speech / Studio logic)
        const audioStream = await elevenlabs.textToDialogue.convert({
            inputs: [
                {
                    // Adding prompt tags for specific accent/tone
                    text: `[professional] Hello ${customerName}!`,
                    voiceId: process.env.ELEVENLABS_VOICE_ID,
                    // You can pass specific settings if needed, defaulting to standard
                    // voice_settings: { stability: 0.9, similarity_boost: 0.85 } 
                },
            ],
            // Removed fixed seed as requested
        });

        const upload = new Upload({
            client: s3Client,
            params: {
                Bucket: AWS_S3_CONFIG.bucket,
                Key: filename,
                Body: audioStream,
                ContentType: 'audio/mpeg',
                ACL: 'public-read'
            }
        });

        const result = await upload.done();
        return result.Location;
    } catch (error) {
        console.error("❌ Audio generation failed:", error.message);
        throw error;
    }
}


async function pollJobStatus(jobId) {
    const maxAttempts = 60;
    let attempts = 0;
    console.log("🔄 Polling job status...");

    while (attempts < maxAttempts) {
        try {
            const response = await axios.get(`${NEXRENDER_CONFIG.apiUrl}/${jobId}`, {
                headers: { 'Authorization': `Bearer ${NEXRENDER_CONFIG.apiKey}` }
            });
            const job = response.data;
            console.log(`Status: ${job.status} (${attempts + 1}/${maxAttempts})`);

            if (job.status === 'finished') {
                console.log("🎉 Video rendered successfully!");
                console.log("Download URL:", job.result?.outputUrl);
                return;
            } else if (job.status === 'error') {
                console.log("❌ Job failed:", job.error);
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 4000));
            attempts++;
        } catch (error) {
            console.error("Error checking status:", error.message);
            break;
        }
    }
}

// --- Main Function ---
async function generatePersonalizedVideo() {
    try {
        const workbook = xlsx.readFile('test.xlsx');
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = xlsx.utils.sheet_to_json(worksheet);
        const testData = jsonData[0];

        console.log("📊 Processing for:", testData.Distributor_Name);

        // 1. Logic & Audio
        const audioLogic = determineAudioAssets(testData);
        const helloUrl = await generateAndUploadName(testData.Distributor_Name);

        const assets = [];

        // 2. Push Audio Layers
        assets.push(
            { type: "audio", layerName: "audio_name_callout", src: helloUrl },
            { type: "audio", layerName: "audio_section_2_case", src: audioLogic.screen3_result },
            { type: "audio", layerName: "audio_section_3_case", src: audioLogic.screen4_result },
            { type: "audio", layerName: "audio_section_4_case", src: audioLogic.screen5_result },
            { type: "audio", layerName: "audio_section_5_case", src: audioLogic.screen6_result },
            { type: "audio", layerName: "audio_section_6_product1", src: audioLogic.screen7_result },
            { type: "audio", layerName: "audio_section_6_product2", src: audioLogic.screen8_result },
            { type: "audio", layerName: "audio_section_8_case", src: audioLogic.screen9_result }
        );

        // 3. Push Calculated Text Layers (New Variables)
        assets.push(...getCalculatedTextAssets(testData));

        // 4. Push Articles
        assets.push(...getArticleAssets(testData.article_category || 'Global'));

        // 5. Push Products
        assets.push(...getProductAssets(testData.product_1, testData.product_2));

        // 6. Submit Job
        const jobPayload = {
            template: {
                // id: "01KC0T95VB1A9ABC42KGECAMP4", 
                // id: "01KC0Z0D4SJZ3H4EPEXYYFY83X", 
                // id: "01KC111H0WYJQFTN6K9CPXGFB8", 
                // id: "01KC14VJWQ1SEF4CZ5AXMHTXS2",
                // id: "01KC1DVS9S1J543HV0CEH4BE63",
                id: "01KC1FKBX14AEK9AG1QXRK6QR2",
                composition: "Main Comp 1"
            },
            settings: { type: "video", codec: "h264_vbr_1mbps" },
            fonts: [
                "Roboto-BoldItalic.ttf", "Roboto-Bold.ttf",
                "Montserrat-Bold.ttf", "Montserrat-Medium.ttf", "Montserrat-SemiBold.ttf"
            ],
            assets: assets
        };

        console.log("📦 Submitting job to Nexrender...");
        const response = await axios.post(NEXRENDER_CONFIG.apiUrl, jobPayload, {
            headers: { 'Authorization': `Bearer ${NEXRENDER_CONFIG.apiKey}`, 'Content-Type': 'application/json' }
        });

        console.log("✅ Job submitted! ID:", response.data.id);
        await pollJobStatus(response.data.id);

    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);
    }
}

generatePersonalizedVideo();

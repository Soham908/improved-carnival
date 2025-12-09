const ElevenLabs = require('elevenlabs-node');
const AWS = require('aws-sdk');
const stream = require('stream');
const { promisify } = require('util');

// Configure S3
const s3 = new AWS.S3({
    endpoint: AWS_S3_CONFIG.endpoint,
    region: AWS_S3_CONFIG.region,
    credentials: {
        accessKeyId: AWS_S3_CONFIG.accessKeyId,
        secretAccessKey: AWS_S3_CONFIG.accessKeySecret
    }
});

async function generateAndUploadAudio(customerName) {
    // 1. Generate audio with ElevenLabs
    const voice = new ElevenLabs({ apiKey: "your-key" });
    const text = `Hello ${customerName}`;
    
    const audioStream = await voice.textToSpeech({
        voiceId: "your-voice-id",
        text: text,
        modelId: "eleven_monolingual_v1"
    });
    
    // 2. Upload stream directly to S3 (no local file needed!)
    const filename = `audio/${customerName}-${Date.now()}.mp3`;
    
    const uploadParams = {
        Bucket: AWS_S3_CONFIG.bucket,
        Key: filename,
        Body: audioStream,
        ContentType: 'audio/mpeg',
        ACL: 'public-read'
    };
    
    const uploadResult = await s3.upload(uploadParams).promise();
    
    console.log("Audio uploaded:", uploadResult.Location);
    
    // 3. Return public URL for Nexrender
    return uploadResult.Location; 
    // Returns: https://your-bucket.s3.region.amazonaws.com/audio/john-doe-123.mp3
}

// Then in your Nexrender job:
const audioUrl = await generateAndUploadAudio(testData.customer_name);

assets.push({
    type: "audio",
    layerName: "Welcome_Audio",
    src: audioUrl
});

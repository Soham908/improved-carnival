// ===================================
// DEPENDENCIES & CONFIGURATION
// ===================================
require('dotenv').config();
const xlsx = require('xlsx');
const axios = require('axios');
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
const { S3Client } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');

// Nexrender Config
const NEXRENDER_CONFIG = {
    apiUrl: "https://api.nexrender.com/api/v2/jobs",
    apiKey: process.env.NEXRENDER_API_KEY
};

// AWS S3 Config
const AWS_S3_CONFIG = {
    region: process.env.S3_REGION || 'ap-south-1',
    bucket: process.env.S3_BUCKET,
    accessKeyId: process.env.S3_ACCESS_KEY,
    accessKeySecret: process.env.S3_SECRET_KEY
};

// S3 Client
const s3Client = new S3Client({
    region: AWS_S3_CONFIG.region,
    credentials: {
        accessKeyId: AWS_S3_CONFIG.accessKeyId,
        secretAccessKey: AWS_S3_CONFIG.accessKeySecret
    }
});

// ElevenLabs Client
const elevenlabs = new ElevenLabsClient({
    apiKey: process.env.ELEVENLABS_API_KEY
});

// ===================================
// DATA - ARTICLES & PRODUCTS
// ===================================
const globalArticles = [
    "AI-powered banking solutions surge 340% globally as financial institutions accelerate digital transformation to improve risk assessment and customer experience across emerging markets.",
    "Central banks worldwide pivot toward measured monetary easing as inflation stabilizes near target levels, with Fed rate cuts boosting investor confidence in developing economies.",
    "Embedded finance integration reaches $230 billion market value as non-banking platforms seamlessly incorporate payment solutions, lending services, and investment tools into everyday applications.",
    "ESG-compliant investment flows hit record $45 trillion globally as institutional investors prioritize sustainable finance products amid growing climate risk awareness and regulatory frameworks."
];

const localArticles = [
    "Indian fintech sector attracts $8.2 billion in funding as UPI transactions exceed 15 billion monthly, driving financial inclusion across rural and semi-urban populations nationwide.",
    "Domestic mutual fund assets cross ₹60 lakh crore milestone with SIP contributions growing 25% annually as retail investors embrace systematic investment planning for wealth creation.",
    "Banking sector NPAs decline to 3.2% as digital lending platforms leverage AI-based credit scoring to expand access for MSMEs and first-time borrowers across tier-2 cities.",
    "Insurance penetration jumps to 4.2% of GDP as regulatory reforms enable innovative product launches combining health coverage with investment components for young professionals."
];

const productsData = {
    "products": [
        {
            "id": 1,
            "category": "Life Insurance",
            "name": "Term Life Shield",
            "suitable_for": ["Young Professionals", "New Parents"],
            "description_1": "High coverage, affordable premiums",
            "description_2": "Pure protection with tax benefits",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/duikmonlqburlfziqq8y.png"
        },
        {
            "id": 2,
            "category": "Life Insurance",
            "name": "Retirement Plus ULIP",
            "suitable_for": ["Business Owners", "Mid-Career Professionals"],
            "description_1": "Investment with life cover",
            "description_2": "Market-linked wealth creation",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/vllwbpemzdslo579ovua.png"
        },
        {
            "id": 3,
            "category": "Mutual Fund",
            "name": "Equity Growth Fund",
            "suitable_for": ["Young Professionals", "Risk Takers"],
            "description_1": "High growth potential, long-term",
            "description_2": "Diversified equity portfolio",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/adjojts9ajieiwxfhjpb.png"
        },
        {
            "id": 4,
            "category": "Mutual Fund",
            "name": "Balanced Hybrid Fund",
            "suitable_for": ["Conservative Investors", "Retirees"],
            "description_1": "Moderate risk, stable returns",
            "description_2": "Equity and debt combination",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/v4p9mywax05yzfn1orr8.png"
        },
        {
            "id": 5,
            "category": "Health Insurance",
            "name": "Family Health Cover",
            "suitable_for": ["Families", "Parents"],
            "description_1": "Comprehensive medical coverage",
            "description_2": "Cashless hospitalization nationwide",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/wunzyqev2zirzmudvjam.png"
        },
        {
            "id": 6,
            "category": "Health Insurance",
            "name": "Critical Care Plus",
            "suitable_for": ["Business Owners", "Senior Citizens"],
            "description_1": "Critical illness protection",
            "description_2": "Lump sum payout on diagnosis",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/u1thoxxmlfo3l0gic26m.png"
        },
        {
            "id": 7,
            "category": "Fixed Deposit",
            "name": "Senior Citizen FD",
            "suitable_for": ["Senior Citizens", "Conservative Savers"],
            "description_1": "Higher interest rates, safety",
            "description_2": "Government backed, tax efficient",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/qqmxjvahglqkjvk34kwn.png"
        },
        {
            "id": 8,
            "category": "Tax Saver",
            "name": "ELSS Tax Saver",
            "suitable_for": ["Salaried Employees", "Tax Planners"],
            "description_1": "Tax deduction under 80C",
            "description_2": "Equity linked, 3-year lock-in",
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/wsx5ptsd930te4goeysr.png"
        }
    ]
};

// ===================================
// HELPER FUNCTIONS
// ===================================
async function generateAndUploadAudio(customerName) {
    try {
        const audioStream = await elevenlabs.textToSpeech.convert(process.env.ELEVENLABS_VOICE_ID, {
            text: `Hello ${customerName}`,
            model_id: 'eleven_flash_v2_5',
            output_format: 'mp3_44100_128'
        });
        const FIXED_SEED = 12345;

        const screen2 = await elevenlabs.textToDialogue.convert({
            inputs: [
                {
                    text: `[excited]Hello ${customerName}`,
                    voiceId: process.env.ELEVENLABS_VOICE_ID,
                },
            ],
            seed: FIXED_SEED
        });

        const filename = `eleven_labs_name_callout/${customerName.replace(/\s+/g, '-')}-${Date.now()}.mp3`;

        const upload = new Upload({
            client: s3Client,
            params: {
                Bucket: AWS_S3_CONFIG.bucket,
                Key: filename,
                Body: screen2,
                ContentType: 'audio/mpeg',
                ACL: 'public-read'
            }
        });

        const result = await upload.done();
        console.log("✅ Audio uploaded:", result.Location);
        return result.Location;
    } catch (error) {
        console.error("❌ Audio generation failed:", error.message);
        throw error;
    }
}

function getSelectedArticles(category) {
    switch (category.toLowerCase()) {
        case 'global':
            return globalArticles;
        case 'local':
            return localArticles;
        case 'hybrid':
            return [globalArticles[0], globalArticles[1], localArticles[0], localArticles[1]];
        default:
            return globalArticles;
    }
}

function buildProductAssets(productIds) {
    const assets = [];

    for (let i = 0; i < 4; i++) {
        const productIndex = i + 1;

        if (i < productIds.length) {
            const product = productsData.products.find(p => p.id === productIds[i]);
            if (product) {
                assets.push(
                    { type: "data", layerName: `NewProducts_${productIndex}`, property: "Source Text", value: product.name },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Title_1`, property: "Source Text", value: product.suitable_for[0] },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Title_2`, property: "Source Text", value: product.suitable_for[1] || product.suitable_for[0] },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Desc_1`, property: "Source Text", value: `- "${product.description_1}"` },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Desc_2`, property: "Source Text", value: `- "${product.description_2}"` },
                    { type: "image", layerName: `NP_Img_${productIndex}`, src: product.image_url },
                    { type: "data", layerName: `NP${productIndex}_Visibility`, property: "Opacity", value: 100 }
                );
                console.log(`✅ Added product ${productIndex}: ${product.name}`);
            }
        } else {
            // Hide unused slots
            assets.push(
                { type: "data", layerName: `NewProducts_${productIndex}`, property: "Source Text", value: "" },
                { type: "data", layerName: `NP${productIndex}_Suitable_Title_1`, property: "Source Text", value: "" },
                { type: "data", layerName: `NP${productIndex}_Suitable_Title_2`, property: "Source Text", value: "" },
                { type: "data", layerName: `NP${productIndex}_Suitable_Desc_1`, property: "Source Text", value: "" },
                { type: "data", layerName: `NP${productIndex}_Suitable_Desc_2`, property: "Source Text", value: "" },
                { type: "data", layerName: `NP${productIndex}_Visibility`, property: "Opacity", value: 0 }
            );
        }
    }

    return assets;
}

async function pollJobStatus(jobId) {
    const maxAttempts = 30;
    let attempts = 0;

    console.log("🔄 Polling job status...");

    while (attempts < maxAttempts) {
        try {
            const response = await axios.get(`https://api.nexrender.com/api/v2/jobs/${jobId}`, {
                headers: { 'Authorization': `Bearer ${NEXRENDER_CONFIG.apiKey}` }
            });

            const job = response.data;
            console.log(`Status: ${job.status} (${attempts + 1}/${maxAttempts})`);
            console.log(job);


            if (job.status === 'finished') {
                console.log("🎉 Video rendered successfully!");
                console.log("Download URL:", job.result?.url);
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

// ===================================
// MAIN FUNCTION
// ===================================
async function generatePersonalizedVideo() {
    try {
        // Read Excel data
        const workbook = xlsx.readFile('test.xlsx');
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = xlsx.utils.sheet_to_json(worksheet);
        const testData = jsonData[0];

        console.log("📊 Excel data loaded:", testData);

        const assets = [];

        // 1. Generate personalized audio
        const audioUrl = await generateAndUploadAudio(testData.Distributor_Name);
        assets.push({ type: "audio", layerName: "Welcome_Audio", src: audioUrl });

        // 2. Map Excel columns to AE layers
        Object.keys(testData).forEach(columnName => {
            assets.push({
                type: "data",
                layerName: columnName,
                property: "Source Text",
                value: testData[columnName].toString()
            });
        });

        // 3. Add market insights articles
        const category = testData.article_category || 'Global';
        const selectedArticles = getSelectedArticles(category);
        selectedArticles.forEach((article, index) => {
            assets.push({
                type: 'data',
                layerName: `Article_${index + 1}`,
                property: 'Source Text',
                value: article
            });
        });

        // 4. Add product recommendations
        const productIds = [
            testData.product_1,
            testData.product_2,
            testData.product_3,
            testData.product_4
        ].map(id => id ? parseInt(id) : null).filter(id => id !== null);

        const productAssets = buildProductAssets(productIds);
        assets.push(...productAssets);

        // 5. Create Nexrender job
        const jobPayload = {
            template: {
                id: "01K7KGV3WK389379YEF1QW5KF1",
                composition: "Main Comp 1"
            },
            settings: {
                type: "video",
                codec: "h264_vbr_1mbps",
            },
            fonts: [
                "Roboto-BoldItalic.ttf",
                "Roboto-Bold.ttf",
                "Montserrat-Bold.ttf",
                "Montserrat-Medium.ttf",
                "Montserrat-SemiBold.ttf"
            ],
            assets: [
                ...assets,
                {
                    type: "data",
                    layerName: "Market_Insights_Title",
                    property: "Source Text",
                    value: `Top 4 ${category} Market Insights`
                }
            ],
            preview: false
        };

        console.log("📦 Submitting job to Nexrender...");

        const response = await axios.post(NEXRENDER_CONFIG.apiUrl, jobPayload, {
            headers: {
                'Authorization': `Bearer ${NEXRENDER_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            }
        });

        console.log("✅ Job submitted successfully!");
        console.log("Job ID:", response.data.id);

        await pollJobStatus(response.data.id);

    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);
    }
}

// ===================================
// RUN
// ===================================
generatePersonalizedVideo();

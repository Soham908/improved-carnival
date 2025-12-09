// ===================================
// DEPENDENCIES & CONFIGURATION
// ===================================
require('dotenv').config();
const xlsx = require('xlsx');
const axios = require('axios');
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
const { S3Client, HeadObjectCommand } = require('@aws-sdk/client-s3');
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
    accessKeySecret: process.env.S3_SECRET_KEY,
    baseUrl: `https://${process.env.S3_BUCKET}.s3.${process.env.S3_REGION || 'ap-south-1'}.amazonaws.com`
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
// CONSTANTS - AUDIO MAP
// ===================================
// Mapped EXACTLY to your provided filenames
const AUDIO_MAP = {
    // Screen 3 Logic (Growth) -> Filenames match "section_2"
    S3_INTRO: "DVE_Test_section_2_start.mp3",
    S3_CASE_A: "DVE_Test_section_2_Case_1.mp3", // > 20%
    S3_CASE_B: "DVE_Test_section_2_Case_2.mp3", // 5-20%
    S3_CASE_C: "DVE_Test_section_2_Case_3.mp3", // -5 to 5%
    S3_CASE_D: "DVE_Test_section_2_Case_4.mp3", // < -5%

    // Screen 4 Logic (Network) -> Filenames match "section_3"
    S4_INTRO: "DVE_Test_section_3_start.mp3",
    S4_CASE_A: "DVE_Test_section_3_Case_1.mp3", // Above Avg
    S4_CASE_B: "DVE_Test_section_3_Case_2.mp3", // Around Avg
    S4_CASE_C: "DVE_Test_section_3_Case_3.mp3", // Below Avg

    // Screen 5 Logic (Top Perf) -> Filenames match "section_4"
    S5_INTRO: "DVE_Test_section_4_start.mp3",
    S5_CASE_A: "DVE_Test_section_4_Case_1.mp3", 
    S5_CASE_B: "DVE_Test_section_4_Case_2.mp3", 
    S5_CASE_C: "DVE_Test_section_4_Case_3.mp3", 

    // Screen 6 Logic (News) -> Filenames match "section_5"
    S6_GLOBAL: "DVE_Test_section_5_Case1_Global.mp3",
    S6_LOCAL: "DVE_Test_section_5_Case1_Local.mp3",
    S6_HYBRID: "DVE_Test_section_5_Case1_Hybrid.mp3",

    // Screen 7/8 Logic (Products) -> Filenames match "section_6"
    S7_INTRO: "DVE_Test_section_6_Start1.mp3",
    S7_FIRSTLY: "DVE_Test_section_6_Firstly.mp3",
    S7_NEXT: "DVE_Test_section_6_Next.mp3",
    // Note: Product files named "Product_1", "Product_2" etc.
    
    // Screen 9 Logic (Targets) -> Filenames match "section_8"
    S9_INTRO: "DVE_Test_section_8_Start.mp3",
    S9_CASE_A: "DVE_Test_section_8_Case_1.mp3", // < 20%
    S9_CASE_B: "DVE_Test_section_8_Case_2.mp3", // 20-35%
    S9_CASE_C: "DVE_Test_section_8_Case_3.mp3", // 35-50%
    S9_CASE_D: "DVE_Test_section_8_Case_4.mp3", // 50-70%
    S9_CASE_E: "DVE_Test_section_8_Case_5.mp3", // 70-90%
    S9_CASE_F: "DVE_Test_section_8_Case_6.mp3", // 90-100%

    // Screen 10 (Closing)
    S10_THANKYOU: "DVE_Test_section_8_Ending.mp3"
};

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
            "name": "SmartTerm Pro", 
            // Matching VO: "Ideal for Young Professionals and New Parents. It offers secure, high coverage at an affordable premium."
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/duikmonlqburlfziqq8y.png", 
            "suitable_for": ["Young Professionals", "New Parents"], 
            "description_1": "Secure, high coverage", 
            "description_2": "Affordable premium" 
        },
        { 
            "id": 2, 
            "name": "WealthBuilder Plus", 
            // Matching VO: "Ideal for Business Owners and Investors. It maximizes returns while securing the family’s future."
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/vllwbpemzdslo579ovua.png", 
            "suitable_for": ["Business Owners", "Investors"], 
            "description_1": "Maximizes returns", 
            "description_2": "Secures family future" 
        },
        { 
            "id": 3, 
            "name": "RetireEasy Pension", 
            // Matching VO: "Ideal for Seniors and Late Career Professionals. It guarantees a steady income for their golden years."
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/adjojts9ajieiwxfhjpb.png", 
            "suitable_for": ["Seniors", "Late Career Pros"], 
            "description_1": "Guaranteed steady income", 
            "description_2": "Golden years security" 
        },
        { 
            "id": 4, 
            "name": "LegacyShield Life", 
            // Matching VO: "Ideal for Estate Planners and Families. It provides lifelong protection and a tax-free legacy."
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/v4p9mywax05yzfn1orr8.png", 
            "suitable_for": ["Estate Planners", "Families"], 
            "description_1": "Lifelong protection", 
            "description_2": "Tax-free legacy" 
        }
    ]
};


// ===================================
// LOGIC FUNCTIONS
// ===================================

function determineAudioAssets(data) {
    const assets = {};
    const baseUrl = `${AWS_S3_CONFIG.baseUrl}/DVE_Test_static_VO`;

    // --- 1. CALCULATE TOTALS ---
    // User Q1 Total
    const q1_total = (data.p1q1 || 0) + (data.p2q1 || 0) + (data.p3q1 || 0);
    // User Q2 Total
    const q2_total = (data.p1q2 || 0) + (data.p2q2 || 0) + (data.p3q2 || 0);
    // Network Average Q2 Total
    const net_avg_total = (data.p1q2_avg || 0) + (data.p2q2_avg || 0) + (data.p3q2_avg || 0);
    // Top Achiever Q2 Total
    const top_achiever_total = (data.p1q2_ta || 0) + (data.p2q2_ta || 0) + (data.p3q2_ta || 0);

    // --- 2. LOGIC MAPPING ---

    // A. Growth Logic (Screen 3) -> 'audio_section_2_Case'
    const growth = q1_total === 0 ? 0 : ((q2_total - q1_total) / q1_total) * 100;

    if (growth > 20) assets.screen3_result = AUDIO_MAP.S3_CASE_A;
    else if (growth > 5) assets.screen3_result = AUDIO_MAP.S3_CASE_B;
    else if (growth >= -5) assets.screen3_result = AUDIO_MAP.S3_CASE_C;
    else assets.screen3_result = AUDIO_MAP.S3_CASE_D;
console.log("growth " + growth);

    // B. Network Comparison Logic (Screen 4) -> 'audio_section_3_case'
    const netDiff = net_avg_total === 0 ? 0 : ((q2_total - net_avg_total) / net_avg_total) * 100;
console.log("netDiff " + netDiff);

    if (netDiff > 5) assets.screen4_result = AUDIO_MAP.S4_CASE_A;
    else if (netDiff >= -5) assets.screen4_result = AUDIO_MAP.S4_CASE_B;
    else assets.screen4_result = AUDIO_MAP.S4_CASE_C;

    // C. Top Performer Logic (Screen 5) -> 'audio_section_4_case'
    // Check if user is close to Top Achiever numbers
    const topDiff = top_achiever_total === 0 ? 0 : ((q2_total - top_achiever_total) / top_achiever_total) * 100;

    if (q2_total >= top_achiever_total) assets.screen5_result = AUDIO_MAP.S5_CASE_A; // Beat the top avg
    else if (topDiff >= -20) assets.screen5_result = AUDIO_MAP.S5_CASE_B; // Within 20%
    else assets.screen5_result = AUDIO_MAP.S5_CASE_C; // Below
console.log("topDiff " + topDiff);

    // D. Market Insights (Screen 6) -> 'audio_section_5_case'
    const category = (data.article_category || "").toLowerCase();
    if (category === "global") assets.screen6_result = AUDIO_MAP.S6_GLOBAL;
    else if (category === "local") assets.screen6_result = AUDIO_MAP.S6_LOCAL;
    else assets.screen6_result = AUDIO_MAP.S6_HYBRID;

    // E. Products (Screen 7/8) -> 'audio_section_6_product1/2'
    const prod1_id = data.product_1 || 1;
    const prod2_id = data.product_2 || 2;
    assets.screen7_result = `DVE_Test_section_6_Product_${prod1_id}.mp3`;
    assets.screen8_result = `DVE_Test_section_6_Product_${prod2_id}.mp3`;

    // F. Targets (Screen 9) -> 'audio_section_8_case'
    // Note: Your Excel doesn't have a 'Target' column. 
    // Assuming 'Top Achiever' numbers act as the target here, OR you can add a 'target' column.
    // For now, I will calculate achievement based on (Q2 Total / Top Achiever Total) * 100
    const achievementPercent = top_achiever_total === 0 ? 0 : (q2_total / top_achiever_total) * 100;

    if (achievementPercent < 20) assets.screen9_result = AUDIO_MAP.S9_CASE_A;
    else if (achievementPercent < 35) assets.screen9_result = AUDIO_MAP.S9_CASE_B;
    else if (achievementPercent < 50) assets.screen9_result = AUDIO_MAP.S9_CASE_C;
    else if (achievementPercent < 70) assets.screen9_result = AUDIO_MAP.S9_CASE_D;
    else if (achievementPercent < 90) assets.screen9_result = AUDIO_MAP.S9_CASE_E;
    else assets.screen9_result = AUDIO_MAP.S9_CASE_F;

    // Convert all to Full URLs
    Object.keys(assets).forEach(key => {
        if (!assets[key].startsWith("http")) {
            assets[key] = `${baseUrl}/${assets[key]}`;
        }
    });

    return assets;
}

async function generateAndUploadName(customerName) {
    const filename = `eleven_labs_name_callout/${customerName.replace(/\s+/g, '-')}.mp3`;
    const fullUrl = `${AWS_S3_CONFIG.baseUrl}/${filename}`;

    try {
        await s3Client.send(new HeadObjectCommand({ Bucket: AWS_S3_CONFIG.bucket, Key: filename }));
        console.log("⚡ Audio cached:", fullUrl);
        return fullUrl;
    } catch (e) {
        // Not found, generate
    }

    console.log("🎙️ Generating name callout...");
    try {
        const audioStream = await elevenlabs.textToSpeech.convert(process.env.ELEVENLABS_VOICE_ID, {
            text: `Hello ${customerName}!`,
            model_id: 'eleven_turbo_v2_5',
            voice_settings: { stability: 0.9, similarity_boost: 0.85 }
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

function getSelectedArticles(category) {
    switch (category.toLowerCase()) {
        case 'global': return globalArticles;
        case 'local': return localArticles;
        case 'hybrid': return [globalArticles[0], globalArticles[1], localArticles[0], localArticles[1]];
        default: return globalArticles;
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
                    { type: "data", layerName: `NP${productIndex}_Suitable_Title_2`, property: "Source Text", value: product.suitable_for[1] || "" },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Desc_1`, property: "Source Text", value: `- "${product.description_1}"` },
                    { type: "data", layerName: `NP${productIndex}_Suitable_Desc_2`, property: "Source Text", value: `- "${product.description_2}"` },
                    { type: "image", layerName: `NP_Img_${productIndex}`, src: product.image_url },
                    { type: "data", layerName: `NP${productIndex}_Visibility`, property: "Opacity", value: 100 }
                );
            }
        } else {
            assets.push(
                { type: "data", layerName: `NewProducts_${productIndex}`, property: "Source Text", value: " " },
                { type: "data", layerName: `NP${productIndex}_Visibility`, property: "Opacity", value: 0 }
            );
        }
    }
    return assets;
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
        const workbook = xlsx.readFile('test.xlsx');
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = xlsx.utils.sheet_to_json(worksheet);
        const testData = jsonData[0];

        console.log("📊 Excel data loaded for:", testData.Distributor_Name);

        const assets = [];
        
        // 1. Generate Logic-Based Audio URLs
        const audioLogic = determineAudioAssets(testData);

        // 2. Generate Name Callout
        const helloUrl = await generateAndUploadName(testData.Distributor_Name);

        // 3. Push Audio Layers (Mapped to exact AE Layer Names)
        assets.push(
            // Dynamic Name
            { type: "audio", layerName: "audio_name_callout", src: helloUrl },

            // Screen 3: Growth (Q1 vs Q2) -> Mapped to 'audio_section_2_Case'
            { type: "audio", layerName: "audio_section_2_Case", src: audioLogic.screen3_result },

            // Screen 4: Network Avg -> Mapped to 'audio_section_3_case'
            { type: "audio", layerName: "audio_section_3_case", src: audioLogic.screen4_result },

            // Screen 5: Top Perf -> Mapped to 'audio_section_4_case'
            { type: "audio", layerName: "audio_section_4_case", src: audioLogic.screen5_result },

            // Screen 6: News -> Mapped to 'audio_section_5_case'
            { type: "audio", layerName: "audio_section_5_case", src: audioLogic.screen6_result },

            // Screen 7: Product 1 -> Mapped to 'audio_section_6_product1'
            { type: "audio", layerName: "audio_section_6_product1", src: audioLogic.screen7_result },
            
            // Screen 8: Product 2 -> Mapped to 'audio_section_6_product2'
            { type: "audio", layerName: "audio_section_6_product2", src: audioLogic.screen8_result },

            // Screen 9: Targets -> Mapped to 'audio_section_8_case'
            { type: "audio", layerName: "audio_section_8_case", src: audioLogic.screen9_result }
        );

        // 4. Map Excel columns
        Object.keys(testData).forEach(columnName => {
            assets.push({
                type: "data",
                layerName: columnName,
                property: "Source Text",
                value: testData[columnName].toString()
            });
        });

        // 5. Add Market Insights Text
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

        // 6. Add Products (Images + Text)
        const productIds = [testData.product_1, testData.product_2, testData.product_3, testData.product_4]
            .map(id => id ? parseInt(id) : null)
            .filter(id => id !== null);
        
        assets.push(...buildProductAssets(productIds));

        // 7. Submit Job
        const jobPayload = {
            template: {
                id: "01KC0T95VB1A9ABC42KGECAMP4", 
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
            assets: assets
        };

        console.log("📦 Submitting job to Nexrender...");
        const response = await axios.post(NEXRENDER_CONFIG.apiUrl, jobPayload, {
            headers: {
                'Authorization': `Bearer ${NEXRENDER_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            }
        });

        console.log("✅ Job submitted! ID:", response.data.id);
        await pollJobStatus(response.data.id);

    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);
    }
}

// ===================================
// RUN
// ===================================
generatePersonalizedVideo();

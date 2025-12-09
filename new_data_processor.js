// dataProcessor.js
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

// In dataProcessor.js

const S3_PERSONA_BASE = "https://zeist-dynamic-video-engine.s3.ap-south-1.amazonaws.com/Product_Persona_Img";

var productsData = {
    "products": [
        { 
            "id": 1, 
            "name": "SmartTerm Pro", 
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451763/duikmonlqburlfziqq8y.png", 
            "suitable_for": ["Young Professionals", "New Parents"], 
            "description_1": "Secure, high coverage", 
            "description_2": "Affordable premium",
            // NEW: 3 Persona Images
            "persona_images": [
                `${S3_PERSONA_BASE}/Business-owner-2.png`,
                `${S3_PERSONA_BASE}/30s-female.png`,
                `${S3_PERSONA_BASE}/30s-male.png`
            ]
        },
        { 
            "id": 2, 
            "name": "WealthBuilder Plus", 
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/vllwbpemzdslo579ovua.png", 
            "suitable_for": ["Business Owners", "Investors"], 
            "description_1": "Maximizes returns", 
            "description_2": "Secures family future",
            // NEW: 3 Persona Images
            "persona_images": [
                `${S3_PERSONA_BASE}/Business-owner-1.png`,
                `${S3_PERSONA_BASE}/Young-Professional-1.png`,
                `${S3_PERSONA_BASE}/Business-owner-2.png`
            ]
        },
        { 
            "id": 3, 
            "name": "RetireEasy Pension", 
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/adjojts9ajieiwxfhjpb.png", 
            "suitable_for": ["Seniors", "Late Career Pros"], 
            "description_1": "Guaranteed steady income", 
            "description_2": "Golden years security",
            // NEW: 3 Persona Images
            "persona_images": [
                `${S3_PERSONA_BASE}/retired-male-1.png`,
                `${S3_PERSONA_BASE}/50s-male.png`,
                `${S3_PERSONA_BASE}/50s-female.png`
            ]
        },
        { 
            "id": 4, 
            "name": "LegacyShield Life", 
            "image_url": "https://res.cloudinary.com/dzg9xgmrv/image/upload/v1760451764/v4p9mywax05yzfn1orr8.png", 
            "suitable_for": ["Estate Planners", "Families"], 
            "description_1": "Lifelong protection", 
            "description_2": "Tax-free legacy",
            // NEW: 3 Persona Images
            "persona_images": [
                `${S3_PERSONA_BASE}/Business-owner-1.png`,
                `${S3_PERSONA_BASE}/Young-Professional-2.png`,
                `${S3_PERSONA_BASE}/teenage-1.png`
            ]
        }
    ]
};


// Helper: Format values as Lakhs or Crores
function formatCurrencyLabel(value) {
    if (!value && value !== 0) return "0";

    // If value is 100 or more, convert to Crores (e.g., 125 -> 1.25 Crores)
    if (value >= 100) {
        const crores = value / 100;
        // Use up to 2 decimal places, remove trailing zeros (e.g., 1.50 -> 1.5)
        return `₹${parseFloat(crores.toFixed(2))} Cr`;
    }

    // Otherwise keep as Lakhs (e.g., 45 -> 45 Lakhs)
    return `₹${Math.round(value)} L`;
}


function getCalculatedTextAssets(data) {
    const assets = [];

    // Calculations
    const q1_total = (data.p1q1 || 0) + (data.p2q1 || 0) + (data.p3q1 || 0);
    const q2_total = (data.p1q2 || 0) + (data.p2q2 || 0) + (data.p3q2 || 0);
    const net_avg = (data.p1q2_avg || 0) + (data.p2q2_avg || 0) + (data.p3q2_avg || 0);
    const top_avg = (data.p1q2_ta || 0) + (data.p2q2_ta || 0) + (data.p3q2_ta || 0);
    const target_val = data.target_sales || 100000;

    const growth_percent = q1_total === 0 ? 0 : ((q2_total - q1_total) / q1_total) * 100;
    const progress_percent = parseInt((q2_total / target_val) * 100);
    const rank = Math.floor(Math.random() * 2 + 45) + 1; // Logic placeholder

    assets.push(
        { type: "data", layerName: "intro_hello_name", property: "Source Text", value: data.Distributor_Name },
        { type: "data", layerName: "growth_last_quarter_percent", property: "Source Text", value: `${parseInt(growth_percent)}` },


        { type: "data", layerName: "sales_last_quarter", property: "Source Text", value: `₹${q1_total.toLocaleString('en-IN')}` },
        { type: "data", layerName: "sales_this_quarter", property: "Source Text", value: `₹${q2_total.toLocaleString('en-IN')}` },
        { type: "data", layerName: "competitor_average_Q2", property: "Source Text", value: `₹${net_avg.toLocaleString('en-IN')}` },
        { type: "data", layerName: "top_achiever_average_Q2", property: "Source Text", value: `₹${top_avg.toLocaleString('en-IN')}` },


        { type: "data", layerName: "sales_last_quarter", property: "Source Text", value: formatCurrencyLabel(q1_total) },
        { type: "data", layerName: "sales_this_quarter", property: "Source Text", value: formatCurrencyLabel(q2_total) },
        { type: "data", layerName: "competitor_average_Q2", property: "Source Text", value: formatCurrencyLabel(net_avg) },
        { type: "data", layerName: "top_achiever_average_Q2", property: "Source Text", value: formatCurrencyLabel(top_avg) },


        { type: "data", layerName: "rank_among_distributors", property: "Source Text", value: `${rank}` },
        { type: "data", layerName: "target_progress_percent", property: "Source Text", value: `${Math.min(progress_percent, 100)}` }
    );
    console.log(progress_percent, rank);

    // Map raw Excel columns to AE layers (fallback/extra)
    Object.keys(data).forEach(columnName => {
        assets.push({ type: "data", layerName: columnName, property: "Source Text", value: data[columnName].toString() });
    });

    return assets;
}

function getArticleAssets(category) {
    let articles = globalArticles;
    if (category.toLowerCase() === 'local') articles = localArticles;
    else if (category.toLowerCase() === 'hybrid') articles = [globalArticles[0], globalArticles[1], localArticles[0], localArticles[1]];

    return articles.map((text, idx) => ({
        type: 'data',
        layerName: `article_${idx + 1}`,
        property: 'Source Text',
        value: text
    }));
}

function getProductAssets(prod1_id, prod2_id) {
    const assets = [];
    const ids = [prod1_id, prod2_id];

    ids.forEach((id, idx) => {
        const pNum = idx + 1;
        const product = productsData.products.find(p => p.id === id);

        if (product) {
            assets.push(
                { type: "data", layerName: `product${pNum}_productName`, property: "Source Text", value: product.name },
                { type: "data", layerName: `product${pNum}_suitable_target_1`, property: "Source Text", value: product.suitable_for[0] },
                { type: "data", layerName: `product${pNum}_suitable_desc_1`, property: "Source Text", value: product.description_1 },
                { type: "data", layerName: `product${pNum}_suitable_target_2`, property: "Source Text", value: product.suitable_for[1] || "" },
                { type: "data", layerName: `product${pNum}_suitable_desc_2`, property: "Source Text", value: product.description_2 },
                { type: "image", layerName: `NP_Img_${pNum}`, src: product.image_url },
                { type: "data", layerName: `NewProducts_${pNum}`, property: "Source Text", value: product.name }
            );

             if (product.persona_images && product.persona_images.length >= 3) {
                assets.push(
                    { 
                        type: "image", 
                        layerName: `product${pNum}_persona1`, 
                        src: product.persona_images[0] 
                    },
                    { 
                        type: "image", 
                        layerName: `product${pNum}_persona2`, 
                        src: product.persona_images[1] 
                    },
                    { 
                        type: "image", 
                        layerName: `product${pNum}_persona3`, 
                        src: product.persona_images[2] 
                    }
                );
            }


        }
    });
    return assets;
}

module.exports = { getCalculatedTextAssets, getArticleAssets, getProductAssets };

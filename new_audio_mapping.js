// audioMapping.js
const AWS_S3_CONFIG = {
    bucket: process.env.S3_BUCKET,
    region: process.env.S3_REGION || 'ap-south-1',
    baseUrl: `https://${process.env.S3_BUCKET}.s3.${process.env.S3_REGION || 'ap-south-1'}.amazonaws.com/DVE_Test_static_VO`
};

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

function determineAudioAssets(data) {
    const assets = {};
    const baseUrl = AWS_S3_CONFIG.baseUrl;

    // --- 1. CALCULATE TOTALS ---
    const q1_total = (data.p1q1 || 0) + (data.p2q1 || 0) + (data.p3q1 || 0);
    const q2_total = (data.p1q2 || 0) + (data.p2q2 || 0) + (data.p3q2 || 0);
    const net_avg_total = (data.p1q2_avg || 0) + (data.p2q2_avg || 0) + (data.p3q2_avg || 0);
    const top_achiever_total = (data.p1q2_ta || 0) + (data.p2q2_ta || 0) + (data.p3q2_ta || 0);

    // --- 2. LOGIC MAPPING ---

    // A. Growth Logic (Screen 3)
    const growth = q1_total === 0 ? 0 : ((q2_total - q1_total) / q1_total) * 100;
    if (growth > 20) assets.screen3_result = AUDIO_MAP.S3_CASE_A;
    else if (growth > 5) assets.screen3_result = AUDIO_MAP.S3_CASE_B;
    else if (growth >= -5) assets.screen3_result = AUDIO_MAP.S3_CASE_C;
    else assets.screen3_result = AUDIO_MAP.S3_CASE_D;

    // B. Network Comparison (Screen 4)
    const netDiff = net_avg_total === 0 ? 0 : ((q2_total - net_avg_total) / net_avg_total) * 100;
    if (netDiff > 5) assets.screen4_result = AUDIO_MAP.S4_CASE_A;
    else if (netDiff >= -5) assets.screen4_result = AUDIO_MAP.S4_CASE_B;
    else assets.screen4_result = AUDIO_MAP.S4_CASE_C;

    // C. Top Performer (Screen 5)
    // Check if user is close to Top Achiever numbers
    const topDiff = top_achiever_total === 0 ? 0 : ((q2_total - top_achiever_total) / top_achiever_total) * 100;

    if (q2_total >= top_achiever_total) assets.screen5_result = AUDIO_MAP.S5_CASE_A; // Beat the top avg
    else if (topDiff >= -20) assets.screen5_result = AUDIO_MAP.S5_CASE_B; // Within 20%
    else assets.screen5_result = AUDIO_MAP.S5_CASE_C; // Below

    // D. Market Insights (Screen 6)
    const category = (data.article_category || "").toLowerCase();
    if (category === "global") assets.screen6_result = AUDIO_MAP.S6_GLOBAL;
    else if (category === "local") assets.screen6_result = AUDIO_MAP.S6_LOCAL;
    else assets.screen6_result = AUDIO_MAP.S6_HYBRID;

    // E. Products (Screen 7/8)
    const prod1_id = data.product_1 || 1;
    const prod2_id = data.product_2 || 2;
    assets.screen7_result = `DVE_Test_section_6_Product_${prod1_id}.mp3`;
    assets.screen8_result = `DVE_Test_section_6_Product_${prod2_id}.mp3`;
    console.log(prod1_id, prod2_id, category);

    // F. Targets (Screen 9)
    // Assuming Top Achiever total acts as the "Target" benchmark if no target column exists
    // const achievementPercent = top_achiever_total === 0 ? 0 : (q2_total / top_achiever_total) * 100;

    const target_val = data.target_sales || 100000;
    const achievementPercent = parseInt((q2_total / target_val) * 100);


    if (achievementPercent < 20) assets.screen9_result = AUDIO_MAP.S9_CASE_A;
    else if (achievementPercent < 35) assets.screen9_result = AUDIO_MAP.S9_CASE_B;
    else if (achievementPercent < 50) assets.screen9_result = AUDIO_MAP.S9_CASE_C;
    else if (achievementPercent < 70) assets.screen9_result = AUDIO_MAP.S9_CASE_D;
    else if (achievementPercent < 90) assets.screen9_result = AUDIO_MAP.S9_CASE_E;
    else assets.screen9_result = AUDIO_MAP.S9_CASE_F;
    console.log(achievementPercent);

    // Convert all to Full URLs
    Object.keys(assets).forEach(key => {
        if (!assets[key].startsWith("http")) {
            assets[key] = `${baseUrl}/${assets[key]}`;
        }
    });

    return assets;
}

module.exports = { determineAudioAssets, AWS_S3_CONFIG };

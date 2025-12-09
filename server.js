const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Nexrender configuration
const NEXRENDER_API_BASE = 'https://api.nexrender.com/api/v2';
const NEXRENDER_API_KEY = process.env.NEXRENDER_API_KEY;
const AWS_S3_CONFIG = {
  endpoint: process.env.S3_ENDPOINT || 'https://s3.ap-south-1.amazonaws.com',
  region: process.env.S3_REGION || 'ap-south-1',
  bucket: process.env.S3_BUCKET,
  accessKeyId: process.env.S3_ACCESS_KEY,
  accessKeySecret: process.env.S3_SECRET_KEY
};

// Helper function to make requests to nexrender
const nexrenderRequest = async (path, options = {}) => {
  const response = await fetch(`${NEXRENDER_API_BASE}${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${NEXRENDER_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed: ${response.status}`);
  }
  return data;
};

// Convert S3 URI to public HTTPS URL
const convertS3UriToHttps = (s3Uri, region = 'ap-south-1') => {
  if (!s3Uri || !s3Uri.startsWith('s3://')) return s3Uri;

  const parts = s3Uri.replace('s3://', '').split('/');
  const bucket = parts[0];
  const key = parts.slice(1).join('/');

  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
};

// Calculate maturity amounts (moved from frontend)
const calculateMaturity = (premium, term) => {
  const horizon = 50;
  const NET = { r8: 0.0599227506, r4: 0.0253346954 };
  const FACTORS = { 15: 2.5, 20: 1.0, 27: 2.5 };

  const withdrawals = {};
  for (const y in FACTORS) {
    withdrawals[y] = premium * FACTORS[y];
  }

  const maturityFV = (rate) => {
    let v = 0;

    // Premiums invested
    for (let y = 1; y <= term; y++) {
      v += premium * Math.pow(1 + rate, horizon - y);
    }

    // Withdrawals deducted
    for (const y in withdrawals) {
      v -= withdrawals[y] * Math.pow(1 + rate, horizon - Number(y));
    }

    return Math.round(v);
  };

  return {
    premium,
    term,
    withdrawals,
    maturityAt8: maturityFV(NET.r8),
    maturityAt4: maturityFV(NET.r4)
  };
};

// Build nexrender job payload from form data
const buildJobPayload = (formData) => {
  const { userName, amount, tenure, childName, clientAge } = formData;

  const testUser = {
    parentName: userName,
    premiumAmount: amount,
    termTenure: tenure,
    childName,
    parentAge: parseInt(clientAge.toString()),
    childAge: 5
  };

  const maturityAmounts = calculateMaturity(testUser.premiumAmount, testUser.termTenure);

  return {
    template: {
      id: "01K38JV0SPGZJ8RH6RJ44Y57GW",
      composition: "MainComp"
    },
    settings: {
      type: "video",
      quality: "draft",
      codec: "h264_vbr_1mbps"
    },
    fonts: [
      "Roboto_Condensed-Bold.ttf",
      "Roboto-BoldItalic.ttf",
      "Roboto-Bold.ttf"
    ],
    assets: [
      {
        type: "function",
        name: "nx:comp-duration-set",
        params: {
          composition: "MainComp",  // Match your template composition name
          value: 45  // Test: Set to 30 seconds (change this to test)
        }
      },
      {
        type: "data",
        layerName: "AnnualPremiumAmount",
        property: "Source Text",
        value: `₹${testUser.premiumAmount.toLocaleString('en-IN')} p.a.`
      },
      {
        type: "data",
        layerName: "PremiumTerm",
        property: "Source Text",
        value: `${testUser.termTenure} years`
      },
      // Age fields
      {
        type: "data",
        layerName: "ParentAge1",
        property: "Source Text",
        value: `${testUser.parentAge + 15} years`
      },
      {
        type: "data",
        layerName: "ParentAge2",
        property: "Source Text",
        value: `${testUser.parentAge + 20} years`
      },
      {
        type: "data",
        layerName: "ParentAge3",
        property: "Source Text",
        value: `${testUser.parentAge + 27} years`
      },
      {
        type: "data",
        layerName: "ParentAge4",
        property: "Source Text",
        value: `${testUser.parentAge + 35} years`
      },
      {
        type: "data",
        layerName: "ChildAge1",
        property: "Source Text",
        value: `${testUser.childAge + 15} years`
      },
      {
        type: "data",
        layerName: "ChildAge2",
        property: "Source Text",
        value: `${testUser.childAge + 20} years`
      },
      {
        type: "data",
        layerName: "ChildAge3",
        property: "Source Text",
        value: `${testUser.childAge + 27} years`
      },
      {
        type: "data",
        layerName: "ChildAge4",
        property: "Source Text",
        value: `${testUser.childAge + 35} years`
      },
      // Name fields
      {
        type: "data",
        layerName: "ParentName1",
        property: "Source Text",
        value: `${testUser.parentName} age:`
      },
      {
        type: "data",
        layerName: "ParentName2",
        property: "Source Text",
        value: `${testUser.parentName} age:`
      },
      {
        type: "data",
        layerName: "ParentName3",
        property: "Source Text",
        value: `${testUser.parentName} age:`
      },
      {
        type: "data",
        layerName: "ParentName4",
        property: "Source Text",
        value: `${testUser.parentName} age:`
      },
      {
        type: "data",
        layerName: "ChildName1",
        property: "Source Text",
        value: `${testUser.childName} age:`
      },
      {
        type: "data",
        layerName: "ChildName2",
        property: "Source Text",
        value: `${testUser.childName} age:`
      },
      {
        type: "data",
        layerName: "ChildName3",
        property: "Source Text",
        value: `${testUser.childName} age:`
      },
      {
        type: "data",
        layerName: "ChildName4",
        property: "Source Text",
        value: `${testUser.childName} age:`
      },
      // Withdrawal amounts
      {
        type: "data",
        layerName: "Withdraw_1",
        property: "Source Text",
        value: `₹${(testUser.premiumAmount * 2.5).toLocaleString('en-IN')}`
      },
      {
        type: "data",
        layerName: "Withdraw_2",
        property: "Source Text",
        value: `₹${(testUser.premiumAmount * 1).toLocaleString('en-IN')}`
      },
      {
        type: "data",
        layerName: "Withdraw_3",
        property: "Source Text",
        value: `₹${(testUser.premiumAmount * 2.5).toLocaleString('en-IN')}`
      },
      // Maturity benefit amounts
      {
        type: "data",
        layerName: "MB_8per",
        property: "Source Text",
        value: `₹${maturityAmounts.maturityAt8.toLocaleString('en-IN')}`
      },
      {
        type: "data",
        layerName: "MB_4per",
        property: "Source Text",
        value: `₹${maturityAmounts.maturityAt4.toLocaleString('en-IN')}`
      }
    ],
    // S3 Upload configuration
    upload: {
      provider: "s3",
      prefix: "videos/",
      params: {
        endpoint: AWS_S3_CONFIG.endpoint,
        region: AWS_S3_CONFIG.region,
        bucket: AWS_S3_CONFIG.bucket,
        acl: "public-read",
        accessKeyId: AWS_S3_CONFIG.accessKeyId,
        accessKeySecret: AWS_S3_CONFIG.accessKeySecret
      }
    }
  };
};


const buildModularJob = (products) => {
  const productCount = products.length;
  const comp2Duration = 1 + (productCount * 3); // 3s base + 3s per product
  const comp3StartTime = 5 + comp2Duration;     // Start after Comp_1 + Comp_2
  const totalDuration = comp3StartTime + 5;     // + Comp_3 duration

  return {
    template: {
      id: "01K76EAT5H58QP5SQHER4W2VDA",
      composition: "AssemblerComp"
    },
    settings: {
      type: "video",
      quality: "draft",
      codec: "h264_vbr_1mbps"
    },
    upload: {
      provider: "s3",
      prefix: "videos/",
      params: {
        endpoint: AWS_S3_CONFIG.endpoint,
        region: AWS_S3_CONFIG.region,
        bucket: AWS_S3_CONFIG.bucket,
        acl: "public-read",
        accessKeyId: AWS_S3_CONFIG.accessKeyId,
        accessKeySecret: AWS_S3_CONFIG.accessKeySecret
      }
    },
    assets: [
      // 1. Set Comp_2's internal duration
      {
        type: "function",
        name: "nx:layer-duration-set",
        params: {
          layerName: "Comp_2",
          value: comp2Duration
        }
      },

      // 2. Move Comp_3 LAYER to start at the right time
      // {
      //   type: "function",
      //   name: "nx:layer-property-set", // TEST IF THIS EXISTS
      //   params: {
      //     composition: "AssemblerComp",
      //     layerName: "Comp_3",
      //     property: "inPoint",
      //     value: comp3StartTime
      //   }
      // },

      // 3. Set AssemblerComp total duration
      {
        type: "function",
        name: "nx:comp-duration-set",
        params: {
          composition: "AssemblerComp",
          value: totalDuration
        }
      },

      {
        "type": "function",
        "name": "nx:layer-start-set",
        "params": {
          "layerName": "Comp_3",
          "value": comp3StartTime
        }
      }

    ]
  };
};


// API Routes

// Create render job
app.post('/api/render/create', async (req, res) => {
  try {
    const { formData } = req.body;

    if (!formData.userName || !formData.clientAge) {
      return res.status(400).json({
        error: 'Missing required fields: userName and clientAge are required'
      });
    }

    // const jobPayload = buildJobPayload(formData);
    const jobPayload = buildModularJob([1]);
    const job = await nexrenderRequest('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobPayload)
    });

    res.json({
      jobId: job.id,
      status: job.status,
      message: 'Job created successfully'
    });

  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({
      error: 'Failed to create render job',
      details: error.message
    });
  }
});

// Get job status
app.get('/api/render/status/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await nexrenderRequest(`/jobs/${jobId}`);

    // Convert S3 URI to HTTPS URL if job is finished
    let videoUrl = job.outputUrl;
    if (job.status === 'finished' && videoUrl && videoUrl.startsWith('s3://')) {
      videoUrl = convertS3UriToHttps(videoUrl, AWS_S3_CONFIG.region);
    }

    res.json({
      id: job.id,
      status: job.status,
      progress: job.progress || 0,
      outputUrl: videoUrl,
      createdAt: job.stats?.createdAt,
      finishedAt: job.stats?.finishedAt,
      error: job.stats?.error
    });

  } catch (error) {
    console.error('Get job status error:', error);
    res.status(500).json({
      error: 'Failed to get job status',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    s3Configured: !!AWS_S3_CONFIG.bucket
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
  console.log(`📡 S3 Bucket: ${AWS_S3_CONFIG.bucket}`);
  console.log(`🌍 S3 Region: ${AWS_S3_CONFIG.region}`);
});

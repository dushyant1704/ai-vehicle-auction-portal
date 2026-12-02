/**
 * ═══════════════════════════════════════════════════════════════════
 * GROQ AI DOCUMENT VERIFICATION SERVICE
 * 
 * Provides high-speed multi-modal AI document verification using Groq:
 * 1. Groq Vision (qwen/qwen3.8-27b): Inspects document images,
 *    extracts RTO/RC/Chassis/Engine data, and detects digital tampering.
 * 2. Groq Deep Reasoning (openai/gpt-oss-120b / qwen/qwen3.8-27b):
 *    Cross-references document data against vehicle listings, verifies
 *    MoRTH syntax, decodes ISO 3779 VINs, and checks lender accreditation.
 * 3. Deterministic Heuristic Engine Fallback:
 *    Ensures 100% platform uptime and zero failure even if Groq limits hit.
 * ═══════════════════════════════════════════════════════════════════
 */

const axios = require("axios");
const {
  verifyVehicleDocument: fallbackVerify,
  calculateContentHash,
  maskRegistrationPlate,
  maskVIN,
  maskName,
  REGISTRATION_PLATE_REGEX,
  VIN_CHASSIS_REGEX,
  RECOGNIZED_LENDERS
} = require("../utils/documentVerificationEngine");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_VISION_MODEL = "qwen/qwen3.8-27b";
const GROQ_REASONING_MODELS = [
  process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b"
];

/**
 * Safely parse JSON from LLM output, extracting from markdown codeblocks if necessary.
 */
function safeParseJson(rawContent) {
  if (!rawContent || typeof rawContent !== "string") return null;
  try {
    return JSON.parse(rawContent.trim());
  } catch (e) {
    const codeBlockMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch && codeBlockMatch[1]) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch (innerErr) {
        const braceMatch = rawContent.match(/\{[\s\S]*\}/);
        if (braceMatch) {
          try {
            return JSON.parse(braceMatch[0]);
          } catch {}
        }
      }
    }
  }
  return null;
}

/**
 * Helper to ensure image is formatted as a reliable data URL (base64)
 */
async function resolveImageAsDataUrl(imageBase64, imageUrl) {
  if (imageBase64) {
    return imageBase64.startsWith("data:")
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;
  }
  if (imageUrl && (imageUrl.startsWith("http://") || imageUrl.startsWith("https://"))) {
    try {
      const resp = await axios.get(imageUrl, {
        responseType: "arraybuffer",
        timeout: 6000,
        headers: { "User-Agent": "AIAuctionPortal/1.0" }
      });
      const contentType = resp.headers["content-type"] || "image/jpeg";
      const b64 = Buffer.from(resp.data).toString("base64");
      return `data:${contentType};base64,${b64}`;
    } catch (e) {
      return imageUrl;
    }
  }
  return null;
}

/**
 * 1. AI VISION OCR: Inspect document image and extract compliance fields using Groq Vision.
 */
async function scanDocumentWithGroqVision({ imageBase64, imageUrl, documentType = "rcBook", vehicle = {} }) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.includes("your_groq_key")) {
    return { success: false, reason: "GROQ_API_KEY not configured" };
  }

  const imagePayloadUrl = await resolveImageAsDataUrl(imageBase64, imageUrl);

  if (!imagePayloadUrl) {
    return { success: false, reason: "No valid image provided for AI vision scan" };
  }

  const prompt = `You are a Senior Automotive Compliance & Forensic Document Auditor.
Inspect the provided document image for a vehicle auction listing:
- Target Expected Document: ${documentType} (e.g. RC Book, Bank Repossession Notice, Form 35 NOC, Insurance Policy)
- Listing Vehicle: ${vehicle.brand || "Unknown"} ${vehicle.model || ""} (${vehicle.year || "N/A"}), Fuel: ${vehicle.fuel || "N/A"}

Carefully inspect the visual scan and extract all available legal details.
Check if this is an authentic vehicle compliance document or an unrelated image (e.g., logo, meme, random photo).
Detect any visible tampering (digital erasure, misaligned fonts, photo editing, whiteout).

Respond STRICTLY with a valid JSON object matching this exact schema:
{
  "isAuthenticDocument": true | false,
  "detectedDocumentType": "rcBook" | "repossessionNotice" | "form35Noc" | "insurancePolicy" | "inspectionCertificate" | "other",
  "documentConfidence": number between 0 and 100,
  "tamperRisk": "LOW" | "MEDIUM" | "HIGH",
  "extractedFields": {
    "registrationNumber": "clean string like MH02AB1234 or null",
    "chassisNumber": "17-digit VIN or null",
    "engineNumber": "string or null",
    "ownerName": "string or null",
    "bankName": "string or null",
    "loanAccountNumber": "string or null",
    "vehicleMakeModel": "string or null",
    "manufacturingYear": number or null,
    "fuelType": "string or null",
    "issueDate": "YYYY-MM-DD or null",
    "expiryDate": "YYYY-MM-DD or null"
  },
  "tamperIndicators": ["array of specific anomalies, or empty if clean"],
  "visualObservations": "Objective 1-2 sentence description of the image content and authenticity."
}`;

  try {
    const res = await axios.post(
      GROQ_API_URL,
      {
        model: GROQ_VISION_MODEL,
        messages: [
          {
            role: "system",
            content: "You are a professional automotive forensic document auditor. Always respond strictly in valid JSON format."
          },
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imagePayloadUrl } }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 1000
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        timeout: 12000
      }
    );

    const raw = res.data?.choices?.[0]?.message?.content;
    const parsed = safeParseJson(raw);
    if (!parsed) {
      console.warn("[GroqDocumentService] Failed to parse JSON from vision response, using fallback.");
      return { success: false, reason: "Could not parse Groq Vision response as JSON" };
    }

    return {
      success: true,
      aiProvider: "Groq Vision (qwen/qwen3.8-27b)",
      ...parsed
    };
  } catch (error) {
    const errMsg = error.response?.data?.error?.message || error.message;
    console.warn(`⚠️ [GroqDocumentService] Vision scan failed: ${errMsg.slice(0, 100)}`);
    return { success: false, reason: errMsg };
  }
}

/**
 * 2. AI DEEP REASONING AUDIT: Cross-reference extracted document data vs vehicle listing using Groq LLM.
 */
async function auditDocumentWithGroqLLM({ docPayload = {}, vehicle = {}, existingDocs = [] }) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.includes("your_groq_key")) {
    return null;
  }

  const prompt = `You are an expert AI Vehicle Document & Title Verification Auditor for an Indian vehicle auction platform.
Conduct an official compliance audit on this document record:

--- DOCUMENT SPECIFICATIONS ---
- Document Type: ${docPayload.documentType || "rcBook"}
- Registration Plate: ${docPayload.registrationNumber || docPayload.documentReference || "Not provided"}
- Chassis Number / VIN: ${docPayload.chassisNumber || "Not provided"}
- Engine Number: ${docPayload.engineNumber || "Not provided"}
- Owner Name: ${docPayload.ownerName || "Not provided"}
- Bank / Financier: ${docPayload.bankName || "Not provided"}
- Loan Account Number: ${docPayload.loanAccountNumber || "Not provided"}
- Issue Date: ${docPayload.issueDate || "Not provided"}
- Expiry Date: ${docPayload.expiryDate || "Not provided"}

--- VEHICLE LISTING DATA ---
- Vehicle Brand: ${vehicle.brand || "N/A"}
- Vehicle Model: ${vehicle.model || "N/A"}
- Listing Year: ${vehicle.year || "N/A"}
- Fuel Type: ${vehicle.fuel || "N/A"}
- Registered Location: ${vehicle.location || vehicle.ownershipHistory?.registrationCity || "N/A"}

--- AUDIT RULES (DOCUMENT-TYPE AWARE) ---
1. Registration Plate: Check Indian RTO registration plate format (MoRTH standard or BH-series) if provided.
2. VIN / Chassis Check:
   - For 'rcBook' or 'inspectionCertificate': 17-digit ISO 3779 VIN is expected. Decode 10th character to find model year and verify against vehicle listing year (${vehicle.year}).
   - For 'repossessionNotice', 'form35Noc', or 'insurancePolicy': VIN is OPTIONAL and not mandatory. Do not penalize if VIN is absent on a bank notice or NOC.
3. Institutional Authority Check:
   - For 'repossessionNotice' or 'form35Noc': Verify that issuing institution is a recognized Indian bank or NBFC (e.g. HDFC, SBI, ICICI, Axis, Kotak, PNB, BOB, Tata Capital, Mahindra Finance, Bajaj, IndusInd). If bank is accredited, pass with 0 penalty.
4. Temporal Check: Verify issue date is in the past and document is not expired.
5. Score Calibration:
   - Fully compliant document: Trust Score 85-100 ("RECOMMENDED_APPROVE").
   - Minor advisories or non-critical missing optional fields: Trust Score 70-84 ("MANUAL_REVIEW_REQUIRED").
   - Severe mismatch, expired document, or forgery: Trust Score below 50 ("FLAGGED_RISK").

Respond strictly in valid JSON format only:
{
  "trustScore": number between 0 and 100,
  "autoRecommendation": "RECOMMENDED_APPROVE" | "MANUAL_REVIEW_REQUIRED" | "FLAGGED_RISK",
  "verdictMessage": "One concise sentence summarizing the verdict.",
  "checks": [
    {
      "ruleId": "RULE_IDENTIFIER",
      "name": "Check Name",
      "passed": true | false,
      "penalty": number,
      "message": "Detailed audit observation",
      "severity": "INFO" | "WARNING" | "CRITICAL"
    }
  ],
  "aiAuditSummary": "Detailed multi-point audit findings for legal title verification."
}`;

  for (const model of GROQ_REASONING_MODELS) {
    try {
      const res = await axios.post(
        GROQ_API_URL,
        {
          model,
          messages: [
            {
              role: "system",
              content: "You are an automotive legal title and document verification auditor. Respond ONLY with a valid JSON object."
            },
            {
              role: "user",
              content: `${prompt}\n\nPlease generate the JSON audit response now.`
            }
          ],
          temperature: 0.1,
          max_tokens: 1200
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          timeout: 10000
        }
      );

      const parsed = safeParseJson(res.data?.choices?.[0]?.message?.content);
      if (parsed && typeof parsed.trustScore === "number" && Array.isArray(parsed.checks)) {
        return {
          ...parsed,
          aiProvider: `Groq Deep Reasoning (${model})`
        };
      }
    } catch (err) {
      console.warn(`⚠️ [GroqDocumentService] Model ${model} audit error: ${(err.response?.data?.error?.message || err.message).slice(0, 80)}`);
    }
  }

  return null;
}

/**
 * 3. HYBRID ORCHESTRATOR: Comprehensive end-to-end verification combining
 *    Groq Vision, Groq LLM reasoning, deduplication, and deterministic rule checks.
 */
async function verifyDocumentComprehensive({
  file = null,
  imageBase64 = null,
  docPayload = {},
  vehicle = {},
  existingDocs = []
}) {
  const mergedPayload = { ...docPayload };
  let visionScan = null;

  // 1. Content Hashing & Cryptographic Anti-Fraud Deduplication
  let contentHash = docPayload.contentHash || null;
  if (file?.buffer) {
    contentHash = calculateContentHash(file.buffer);
  } else if (imageBase64) {
    contentHash = calculateContentHash(imageBase64);
  } else if (!contentHash && (mergedPayload.documentReference || mergedPayload.chassisNumber)) {
    contentHash = calculateContentHash(
      `${mergedPayload.documentType}:${mergedPayload.documentReference || mergedPayload.chassisNumber}:${vehicle._id || ""}`
    );
  }
  mergedPayload.contentHash = contentHash;

  // 2. Run Groq Vision Scan if image data is present
  const hasImage = imageBase64 || file?.buffer || file?.path || docPayload.fileUrl;
  if (hasImage) {
    let imgData = imageBase64;
    if (!imgData && file?.buffer) {
      const mime = file.mimetype || "image/jpeg";
      imgData = `data:${mime};base64,${file.buffer.toString("base64")}`;
    } else if (!imgData && (file?.path || docPayload.fileUrl)) {
      imgData = file?.path || docPayload.fileUrl;
    }

    if (imgData) {
      visionScan = await scanDocumentWithGroqVision({
        imageBase64: imgData.startsWith("data:") ? imgData : null,
        imageUrl: !imgData.startsWith("data:") ? imgData : null,
        documentType: mergedPayload.documentType,
        vehicle
      });

      // If Vision succeeded and extracted valid fields, backfill into payload
      if (visionScan.success && visionScan.extractedFields) {
        const ef = visionScan.extractedFields;
        if (!mergedPayload.registrationNumber && ef.registrationNumber) {
          mergedPayload.registrationNumber = ef.registrationNumber;
        }
        if (!mergedPayload.chassisNumber && ef.chassisNumber) {
          mergedPayload.chassisNumber = ef.chassisNumber;
        }
        if (!mergedPayload.engineNumber && ef.engineNumber) {
          mergedPayload.engineNumber = ef.engineNumber;
        }
        if (!mergedPayload.ownerName && ef.ownerName) {
          mergedPayload.ownerName = ef.ownerName;
        }
        if (!mergedPayload.bankName && ef.bankName) {
          mergedPayload.bankName = ef.bankName;
        }
        if (!mergedPayload.loanAccountNumber && ef.loanAccountNumber) {
          mergedPayload.loanAccountNumber = ef.loanAccountNumber;
        }
        if (!mergedPayload.issueDate && ef.issueDate) {
          mergedPayload.issueDate = ef.issueDate;
        }
        if (!mergedPayload.expiryDate && ef.expiryDate) {
          mergedPayload.expiryDate = ef.expiryDate;
        }
      }
    }
  }

  // 3. Fallback rule engine calculation (provides deterministic baseline)
  const baselineResult = fallbackVerify(mergedPayload, vehicle, existingDocs);

  // 4. Groq Deep Reasoning Audit
  let groqAudit = null;
  try {
    groqAudit = await auditDocumentWithGroqLLM({
      docPayload: mergedPayload,
      vehicle,
      existingDocs
    });
  } catch (err) {
    console.warn("[GroqDocumentService] LLM audit error:", err.message);
  }

  // 5. Synthesis: Merge AI insights with deterministic rules
  let finalTrustScore = baselineResult.trustScore;
  let finalRecommendation = baselineResult.autoRecommendation;
  let finalVerdict = baselineResult.verdictMessage;
  let combinedChecks = [...baselineResult.checks];

  // If Vision detected forgery or non-document, adjust score accordingly
  if (visionScan && visionScan.success) {
    if (!visionScan.isAuthenticDocument) {
      finalTrustScore = Math.min(finalTrustScore, 30);
      finalRecommendation = "FLAGGED_RISK";
      finalVerdict = `AI Vision Alert: ${visionScan.visualObservations || "Image does not match expected compliance document standard."}`;
      combinedChecks.unshift({
        ruleId: "AI_VISION_AUTHENTICITY",
        name: "AI Visual Document Authenticity",
        passed: false,
        penalty: 50,
        message: visionScan.visualObservations || "Image appears unrelated or unauthentic for vehicle compliance.",
        severity: "CRITICAL"
      });
    } else {
      combinedChecks.unshift({
        ruleId: "AI_VISION_AUTHENTICITY",
        name: "AI Visual Document Authenticity",
        passed: true,
        penalty: 0,
        message: `Verified by Groq Vision (${visionScan.tamperRisk || "LOW"} tamper risk). ${visionScan.visualObservations || "Authentic official document structure."}`,
        severity: "INFO"
      });
    }
  }

  // If Groq LLM reasoning succeeded, harmonize scores
  if (groqAudit && typeof groqAudit.trustScore === "number") {
    finalTrustScore = Math.round(groqAudit.trustScore * 0.6 + finalTrustScore * 0.4);
    if (groqAudit.autoRecommendation === "FLAGGED_RISK" || baselineResult.autoRecommendation === "FLAGGED_RISK") {
      finalRecommendation = "FLAGGED_RISK";
    } else if (finalTrustScore >= 85) {
      finalRecommendation = "RECOMMENDED_APPROVE";
    } else {
      finalRecommendation = "MANUAL_REVIEW_REQUIRED";
    }
    finalVerdict = groqAudit.verdictMessage || finalVerdict;

    if (Array.isArray(groqAudit.checks)) {
      groqAudit.checks.forEach((aiCheck) => {
        if (!combinedChecks.some((c) => c.ruleId === aiCheck.ruleId)) {
          combinedChecks.push(aiCheck);
        }
      });
    }
  }

  // Any critical check failure strictly enforces FLAGGED_RISK
  const hasCriticalFailure = combinedChecks.some((c) => c.severity === "CRITICAL" && !c.passed);
  if (hasCriticalFailure) {
    finalRecommendation = "FLAGGED_RISK";
    finalTrustScore = Math.min(finalTrustScore, 50);
  }

  const passedChecksCount = combinedChecks.filter((c) => c.passed).length;
  const criticalCount = combinedChecks.filter((c) => !c.passed && c.severity === "CRITICAL").length;
  const warningCount = combinedChecks.filter((c) => !c.passed && c.severity === "WARNING").length;

  return {
    trustScore: finalTrustScore,
    autoRecommendation: finalRecommendation,
    verdictMessage: finalVerdict,
    checks: combinedChecks,
    extractedFields: {
      ...baselineResult.extractedFields,
      registrationNumber: mergedPayload.registrationNumber || baselineResult.extractedFields.registrationNumber,
      chassisNumber: mergedPayload.chassisNumber || baselineResult.extractedFields.chassisNumber,
      engineNumber: mergedPayload.engineNumber || baselineResult.extractedFields.engineNumber,
      ownerName: mergedPayload.ownerName || baselineResult.extractedFields.ownerName,
      bankName: mergedPayload.bankName || baselineResult.extractedFields.bankName,
      loanAccountNumber: mergedPayload.loanAccountNumber || baselineResult.extractedFields.loanAccountNumber,
      maskedPlate: maskRegistrationPlate(mergedPayload.registrationNumber || baselineResult.extractedFields.registrationNumber),
      maskedVIN: maskVIN(mergedPayload.chassisNumber || baselineResult.extractedFields.chassisNumber),
      maskedOwner: maskName(mergedPayload.ownerName || baselineResult.extractedFields.ownerName)
    },
    aiDetails: {
      groqVisionUsed: !!(visionScan && visionScan.success),
      groqReasoningUsed: !!groqAudit,
      tamperRisk: visionScan?.tamperRisk || "LOW",
      visualObservations: visionScan?.visualObservations || null,
      aiAuditSummary: groqAudit?.aiAuditSummary || null,
      aiProvider: groqAudit?.aiProvider || (visionScan?.success ? visionScan.aiProvider : "Hybrid Rule Engine")
    },
    summary: {
      totalChecks: combinedChecks.length,
      passedChecks: passedChecksCount,
      warningCount,
      criticalCount
    }
  };
}

module.exports = {
  scanDocumentWithGroqVision,
  auditDocumentWithGroqLLM,
  verifyDocumentComprehensive
};

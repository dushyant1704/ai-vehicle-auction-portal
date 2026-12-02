/**
 * ═══════════════════════════════════════════════════════════════════
 * TEST SUITE: GROQ AI DOCUMENT VERIFICATION PIPELINE
 * ═══════════════════════════════════════════════════════════════════
 */

require("dotenv").config();
const {
  scanDocumentWithGroqVision,
  auditDocumentWithGroqLLM,
  verifyDocumentComprehensive
} = require("./services/groqDocumentService");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("🚀 STARTING GROQ AI DOCUMENT VERIFICATION SUITE");
  console.log("═══════════════════════════════════════════════════════════\n");

  const sampleVehicle = {
    _id: "6ad14354f8fb0161d5cbfc3e",
    brand: "Honda",
    model: "City",
    year: 2020,
    fuel: "Petrol",
    location: "Mumbai, Maharashtra"
  };

  // ── TEST 1: Authentic Honda City RC Book ──
  console.log("--- 1. Groq AI Verification: Authentic RC Book ---");
  const validRC = {
    documentType: "rcBook",
    registrationNumber: "MH 02 AB 1234",
    chassisNumber: "MAKGM2650LL123456", // 10th char 'L' = 2020
    engineNumber: "L15Z1123456",
    ownerName: "Abhyudaya Sharma",
    issueDate: "2020-08-14",
    expiryDate: "2035-08-13"
  };

  const res1 = await verifyDocumentComprehensive({
    docPayload: validRC,
    vehicle: sampleVehicle,
    existingDocs: []
  });

  assert(res1.trustScore >= 85, `High trust score on authentic RC: ${res1.trustScore}/100`);
  assert(res1.autoRecommendation === "RECOMMENDED_APPROVE", `Approved recommendation: ${res1.autoRecommendation}`);
  assert(res1.summary.criticalCount === 0, `0 critical flags on authentic RC`);
  assert(res1.extractedFields.maskedPlate.includes("••••"), `Plate masked cleanly: ${res1.extractedFields.maskedPlate}`);

  // ── TEST 2: VIN Year Mismatch Detection ──
  console.log("\n--- 2. Groq AI Verification: VIN Year Mismatch ---");
  const mismatchRC = {
    documentType: "rcBook",
    registrationNumber: "MH 02 AB 1234",
    chassisNumber: "MAKGM2650FL123456", // 'F' = 2015 vs 2020 vehicle
    engineNumber: "L15Z1123456",
    ownerName: "Abhyudaya Sharma",
    issueDate: "2015-08-14"
  };

  const res2 = await verifyDocumentComprehensive({
    docPayload: mismatchRC,
    vehicle: sampleVehicle,
    existingDocs: []
  });

  assert(
    res2.autoRecommendation === "FLAGGED_RISK" || res2.trustScore < 70,
    `Risk flagged on manufacturing year mismatch (Trust Score: ${res2.trustScore}, Rec: ${res2.autoRecommendation})`
  );
  assert(res2.summary.criticalCount > 0, `Critical mismatch check triggered (${res2.summary.criticalCount} flags)`);

  // ── TEST 3: Duplicate Hash Anti-Fraud Check ──
  console.log("\n--- 3. Anti-Fraud Content Hash Deduplication ---");
  const fakeHash = "sha256_mock_hash_for_testing_purposes";
  const existingDocs = [{ contentHash: fakeHash, vehicleId: "different_veh_999" }];
  const res3 = await verifyDocumentComprehensive({
    docPayload: { ...validRC, contentHash: fakeHash },
    vehicle: sampleVehicle,
    existingDocs
  });

  assert(
    res3.checks.some((c) => c.ruleId === "DOC_DEDUP_UNIQUE" && !c.passed),
    "Duplicate document across different vehicle intercepted"
  );
  assert(res3.autoRecommendation === "FLAGGED_RISK", "Duplicate document marked as FLAGGED_RISK");

  // ── TEST 4: Bank Repossession Notice Authority Check ──
  console.log("\n--- 4. Institutional Lender / Hypothecation Audit ---");
  const repoNotice = {
    documentType: "repossessionNotice",
    bankName: "HDFC Bank Asset Recovery",
    loanAccountNumber: "HDFC-AUTO-2020-9988",
    registrationNumber: "MH 02 AB 1234",
    issueDate: "2024-01-15"
  };

  const res4 = await verifyDocumentComprehensive({
    docPayload: repoNotice,
    vehicle: sampleVehicle,
    existingDocs: []
  });

  assert(res4.trustScore >= 80, `Recognized bank repossession notice scores high: ${res4.trustScore}/100`);
  assert(res4.extractedFields.bankName === "HDFC Bank Asset Recovery", "Bank name preserved in extracted fields");

  console.log("\n═══════════════════════════════════════════════════════════");
  console.log(`🏁 GROQ VERIFICATION TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("═══════════════════════════════════════════════════════════");

  if (failed > 0) process.exit(1);
}

runTests();

// scripts/workflowDify.mjs
import axios from "axios";

const BASE = (process.env.DIFY_BASE_URL || "https://api.dify.ai/v1").replace(/\/+$/, "");
const TOKENS = String(process.env.DIFY_TOKENS || "")
  .split(";")
  .map(s => s.trim())
  .filter(Boolean);

// SecretsのDIFY_INPUTSは “inputsの中身だけ” を入れる（{} か {"query":"..."}）
let rawInputs = (process.env.DIFY_INPUTS || "").trim();
if (!rawInputs) rawInputs = "{}";

let inputs;
try {
  inputs = JSON.parse(rawInputs);
} catch {
  console.error("DIFY_INPUTS が正しいJSONではありません。現在の値:", rawInputs);
  process.exit(1);
}

if (TOKENS.length === 0) {
  console.error("DIFY_TOKENS が未設定です。Difyのワークフロー用APIキーを設定してください。");
  process.exit(1);
}

const payload = {
  inputs,                  // 重要：APIは {"inputs": {...}} を期待
  response_mode: "blocking",
  user: "github-actions"   // 任意
};

console.log(`POST ${BASE}/workflows/run`);
console.log("payload:", JSON.stringify(payload));

let exitCode = 0;
for (const token of TOKENS) {
  try {
    const res = await axios.post(`${BASE}/workflows/run`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      timeout: 120000
    });
    console.log("=== SUCCESS ===");
    console.log("status:", res.status);
    console.log("data:", JSON.stringify(res.data, null, 2));
  } catch (err) {
    exitCode = 1;
    const r = err.response;
    console.error("=== FAIL ===");
    console.error("status:", r?.status ?? "unknown");
    console.error("data:", JSON.stringify(r?.data ?? err.message, null, 2));
  }
}
process.exit(exitCode);

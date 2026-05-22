import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import fs from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, ".env.local");

if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    const lines = envContent.split("\n");
    for (const line of lines) {
        const [key, value] = line.split("=");
        if (key && value) {
            process.env[key.trim()] = value.trim();
        }
    }
}

const key = process.env.VITE_GEMINI_API_KEY;

if (!key) {
    console.error("VITE_GEMINI_API_KEY not found in .env.local");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(key);

async function testModel(modelName, version = 'v1') {
    try {
        console.log(`Testing ${modelName} (${version})...`);
        const model = genAI.getGenerativeModel({ model: modelName }, { apiVersion: version });
        
        // Use a tiny 1x1 black pixel base64 for vision test
        const base64Data = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
        const prompt = "What is this image?";
        const imagePart = { inlineData: { data: base64Data, mimeType: "image/png" } };

        const result = await model.generateContent([prompt, imagePart]);
        const response = await result.response;
        console.log(`Success with ${modelName}:`, response.text());
        return true;
    } catch (err) {
        console.warn(`Failed with ${modelName}:`, err.message);
        return false;
    }
}

async function runTests() {
    // Standard models from the list we found
    await testModel("gemini-flash-latest", "v1");
    await testModel("gemini-2.5-flash", "v1");
    // Also try v1beta for -latest
    await testModel("gemini-flash-latest", "v1beta");
}

runTests();

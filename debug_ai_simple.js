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

async function listModels() {
    try {
        console.log("Fetching models with key:", key.substring(0, 10) + "...");
        // This is a bit tricky since the SDK doesn't expose listModels directly in a simple way for web-focused SDK, 
        // but we can try to fetch from the raw endpoint or check common names.
        
        // Actually, let's try a very basic generateContent with 'gemini-pro' (1.0)
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        console.log("Attempting 'gemini-pro'...");
        const result = await model.generateContent("test");
        const response = await result.response;
        console.log("Success with 'gemini-pro':", response.text().substring(0, 20));
    } catch (err) {
        console.error("Failed with 'gemini-pro':", err.message);
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        console.log("Attempting 'gemini-1.5-flash'...");
        const result = await model.generateContent("test");
        const response = await result.response;
        console.log("Success with 'gemini-1.5-flash':", response.text().substring(0, 20));
    } catch (err) {
        console.error("Failed with 'gemini-1.5-flash':", err.message);
    }
}

listModels();

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, "../..");

// Load server/.env first, then fallback to workspace .env if present
dotenv.config({ path: path.join(serverRoot, ".env") });
dotenv.config({ path: path.resolve(serverRoot, "..", ".env") });

export interface ServerConfig {
  geminiApiKey: string;
  geminiModel: string;
  port: number;
  clientOrigin: string;
}

export function getConfig(): ServerConfig {
  const portRaw = Number(process.env.PORT ?? 5000);
  return {
    geminiApiKey: (process.env.GEMINI_API_KEY ?? "").trim(),
    geminiModel: (process.env.GEMINI_MODEL ?? "gemini-2.5-flash").trim() || "gemini-2.5-flash",
    port: Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 5000,
    clientOrigin: (process.env.CLIENT_ORIGIN ?? "http://localhost:5173").trim(),
  };
}

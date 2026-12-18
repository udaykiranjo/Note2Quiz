import { Router } from "express";
import { getConfig } from "../utils/env.js";
import { verifyGeminiConnection } from "../services/gemini.js";

export const healthRouter = Router();

healthRouter.get("/", async (req, res, next) => {
  try {
    const config = getConfig();
    const aiConfigured = Boolean(config.geminiApiKey);
    const shouldVerify = req.query.verify === "true";

    if (shouldVerify) {
      if (!aiConfigured) {
        return res.json({
          status: "ok",
          aiConfigured: false,
          verified: false,
          model: config.geminiModel,
          mode: "demo-only",
          message: "GEMINI_API_KEY is not set on the server. Demo Mode is active.",
        });
      }
      const verification = await verifyGeminiConnection();
      return res.json({
        status: "ok",
        aiConfigured: true,
        verified: verification.connected,
        model: verification.model,
        mode: verification.connected ? "live" : "demo-only",
        message: verification.message,
      });
    }

    return res.json({
      status: "ok",
      aiConfigured,
      model: config.geminiModel,
      mode: aiConfigured ? "live" : "demo-only",
      message: aiConfigured
        ? `Gemini API key configured (${config.geminiModel}).`
        : "Gemini API key not configured. Demo Mode is available.",
    });
  } catch (err) {
    next(err);
  }
});

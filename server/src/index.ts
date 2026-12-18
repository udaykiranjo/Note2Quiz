import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./routes/health.js";
import { quizRouter } from "./routes/quiz.js";
import { getConfig } from "./utils/env.js";

const config = getConfig();
const app = express();

app.use(
  cors({
    origin: config.clientOrigin.split(",").map((o) => o.trim()),
    methods: ["GET", "POST"],
  })
);

app.use(express.json({ limit: "2mb" }));

app.use("/api/health", healthRouter);
app.use("/api/quiz", quizRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "API route not found.",
    },
  });
});

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(
    `[Note2Quiz Server] Running on http://localhost:${config.port} | Model: ${config.geminiModel} | Gemini Key: ${
      config.geminiApiKey ? "Configured" : "Not configured (Demo Mode ready)"
    }`
  );
});

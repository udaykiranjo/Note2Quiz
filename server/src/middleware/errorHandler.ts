import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { GeminiServiceError } from "../services/gemini.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "INVALID_REQUEST",
        message: err.issues[0]?.message || "Request validation failed.",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
  }

  if (err instanceof GeminiServiceError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    return res.status(400).json({
      error: {
        code: "MALFORMED_JSON",
        message: "Request body contains invalid JSON.",
      },
    });
  }

  console.error("[Server Error]", err instanceof Error ? err.message : "Unknown error");
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred.",
    },
  });
}

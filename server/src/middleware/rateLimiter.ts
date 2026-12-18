import type { NextFunction, Request, Response } from "express";

interface WindowEntry {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory sliding/fixed-window rate limiter per client IP.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}) {
  const store = new Map<string, WindowEntry>();

  // Periodic cleanup to avoid unbounded memory growth
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }, options.windowMs).unref();

  return function rateLimiter(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = store.get(ip);

    if (!existing || existing.resetAt <= now) {
      store.set(ip, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: `Too many requests. Please wait ${retryAfterSec}s before trying again.`,
        },
      });
    }

    existing.count += 1;
    return next();
  };
}

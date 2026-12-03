import config from "./config/env.js";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "./config/passport.js";
import authRoutes from "./routes/authRoutes.js";
import favoritesRoutes from "./routes/favoritesRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import flashcardRoutes from "./routes/flashcardRoutes.js";
import learnRoutes from "./routes/learnRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import irisRoutes from "./routes/irisRoutes.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { localDay } from "./middleware/localDay.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");
if (config.isProd) app.set("trust proxy", config.trustProxyHops);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Styles and fonts only from our own files: no inline <style> or
        // style="" (React's style prop sets CSSOM properties, which CSP
        // allows). The app calls only its own API.
        "style-src": ["'self'"],
        "font-src": ["'self'"],
        "connect-src": ["'self'"],
      },
    },
  }),
);
app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

app.use(passport.initialize());

// Health checks (Render's, and the uptime monitor's) are answered before the
// rate limiter and localDay, so the pings every few seconds do no extra work.
app.get("/api/health", (req, res) => {
  res.json({ message: "Glossia API running" });
});

app.use("/api", apiLimiter);
app.use("/api", localDay);
app.use("/api/auth", authRoutes);
app.use("/api/favorites", favoritesRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/flashcards", flashcardRoutes);
app.use("/api/learn", learnRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/iris", irisRoutes);

app.use("/api", notFound);

// In production the API also serves the built React app, so the site and the
// API share one origin and the session cookie stays first-party.
const clientDist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../client/dist",
);
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      index: false,
      setHeaders(res, filePath) {
        // Vite's /assets files have a content hash in their name, so they can
        // be cached forever. Favicons, the share image, etc. keep their name
        // when they change, so they must be revalidated.
        res.setHeader(
          "Cache-Control",
          filePath.includes(`${path.sep}assets${path.sep}`)
            ? "public, max-age=31536000, immutable"
            : "public, max-age=3600, must-revalidate",
        );
      },
    }),
  );
  // Client-side routes (/learn, /flashcards/3…) all load index.html.
  app.get("/{*path}", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(errorHandler);

// The app is exported without listening so tests can drive it with
// Supertest; src/server.js is the entry point that opens the port.
export default app;

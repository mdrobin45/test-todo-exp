import express from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  // Security headers
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: config.cors.origins,
      credentials: true,
    }),
  );

  // Body parsing
  app.use(express.json());

  // Routes
  app.use(routes);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  // Global error handler (must be last)
  app.use(errorHandler);

  return app;
}

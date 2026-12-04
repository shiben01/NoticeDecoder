/**
 * @fileoverview Server entrypoint that binds the Express application to the configured HTTP port.
 */

import { config } from "./config.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";

const app = createApp({ config });

const server = app.listen(config.port, () => {
  logger.info(`[NoticeDecoder Server] Running on http://localhost:${config.port}`, {
    production: config.isProduction,
    demoMode: config.demoMode,
    model: config.geminiModel,
  });
});

server.requestTimeout = Math.max(75000, config.geminiTimeoutMs + 15000);
server.headersTimeout = 65000;

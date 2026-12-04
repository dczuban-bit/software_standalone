
import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./lib/prisma.js";
import { assessmentRoutes } from "./routes/assessment-routes.js";
import { basketRoutes } from "./routes/basket-routes.js";
import { currencyReviewRoutes } from "./routes/currency-review-routes.js";
import { secImportRoutes } from "./routes/sec-import-routes.js";
import { portfolioRoutes } from "./routes/portfolio-routes.js";

const app = Fastify({
  logger: true,
});

async function start() {
  
  await app.register(portfolioRoutes, {
    prefix: "/api",
  });

  await app.register(basketRoutes, {
    prefix: "/api",
  });

  await app.register(cors, {
    origin: "http://localhost:5173",
    // Browser deletion requests are preflighted; allow the methods exposed by
    // this API, including the draft-membership DELETE endpoint.
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  app.get("/health", async () => ({
    status: "ok",
    application: "SPDE",
    database: "connected",
  }));

  await app.register(assessmentRoutes, {
    prefix: "/api",
  });

  await app.register(currencyReviewRoutes, {
    prefix: "/api",
  });

  await app.register(secImportRoutes, {
    prefix: "/api",
  });

  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });

  try {
    await app.listen({
      port: 3000,
      host: "127.0.0.1",
    });
  } catch (error) {
    app.log.error(error);
    await app.close();
    process.exitCode = 1;
  }
}

void start();

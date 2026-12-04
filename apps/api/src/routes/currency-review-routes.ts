
import type { FastifyInstance } from "fastify";
import { getCurrencyReviewReport } from "../engine/currency-review.js";

export async function currencyReviewRoutes(app: FastifyInstance) {
  app.get("/instruments/currency-review", async (_request, reply) => {
    try {
      const report = await getCurrencyReviewReport();
      return reply.code(200).send(report);
    } catch (error) {
      app.log.error(error);

      return reply.code(500).send({
        error: "Unable to generate currency review report.",
      });
    }
  });
}

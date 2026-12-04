
import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { createSecClient } from "../providers/sec/sec-client.js";
import {
  normalizeSecExchange,
  SecCompanyService,
} from "../providers/sec/sec-company-service.js";
import { SecFactsService } from "../providers/sec/sec-facts-service.js";
import { normalizeSecQuarters } from "../providers/sec/sec-quarter-normalizer.js";
import { persistSecObservations } from "../providers/sec/sec-observation-persistence.js";

interface SecImportRequest {
  instrumentId: string;
  historyYears?: number;
}

const SUPPORTED_US_EXCHANGES = new Set([
  "NASDAQ",
  "NYSE",
  "NYSE_AMERICAN",
  "NYSE_ARCA",
  "CBOE",
]);

export async function secImportRoutes(app: FastifyInstance) {
  app.post<{ Body: SecImportRequest }>(
    "/financial-data/sec/import",
    async (request, reply) => {
      const instrumentId = request.body?.instrumentId?.trim();
      const historyYears = request.body?.historyYears ?? 5;

      if (!instrumentId) {
        return reply.code(400).send({
          error: "Instrument ID is required.",
        });
      }

      if (
        !Number.isInteger(historyYears) ||
        historyYears < 1 ||
        historyYears > 20
      ) {
        return reply.code(400).send({
          error: "History years must be an integer between 1 and 20.",
        });
      }

      try {
        const instrument = await prisma.instrument.findUnique({
          where: { id: instrumentId },
          select: {
            id: true,
            symbol: true,
            name: true,
            instrumentType: true,
            exchange: true,
            currency: true,
            isCdr: true,
            isActive: true,
          },
        });

        if (!instrument) {
          return reply.code(404).send({
            error: "Instrument was not found.",
          });
        }

        if (!instrument.isActive) {
          return reply.code(422).send({
            error: "Inactive instruments cannot be imported.",
          });
        }

        if (instrument.instrumentType.toUpperCase() !== "STOCK") {
          return reply.code(422).send({
            error: "SEC import currently supports stocks only.",
          });
        }

        if (instrument.isCdr) {
          return reply.code(422).send({
            error: "Canadian Depositary Receipts are not eligible for direct SEC ticker imports.",
          });
        }

        if (instrument.currency?.toUpperCase() !== "USD") {
          return reply.code(422).send({
            error: "SEC import requires an instrument denominated in USD.",
          });
        }

        const exchange = instrument.exchange
          ? normalizeSecExchange(instrument.exchange)
          : null;

        if (!exchange || !SUPPORTED_US_EXCHANGES.has(exchange)) {
          return reply.code(422).send({
            error: "SEC import requires a supported US stock exchange.",
          });
        }

        const ticker = instrument.symbol.trim().toUpperCase();

        if (!ticker) {
          return reply.code(422).send({
            error: "Instrument ticker is missing.",
          });
        }

        const client = createSecClient();
        const companyService = new SecCompanyService(client);
        const factsService = new SecFactsService(client);

        const company =
          await companyService.findCompanyByTickerAndExchange(
            ticker,
            exchange,
          );

        if (!company) {
          return reply.code(404).send({
            error: `Ticker ${ticker} was not found for exchange ${exchange} in the SEC ticker/exchange directory.`,
          });
        }

        const financialData =
          await factsService.getFinancialData(
            company.cik,
            historyYears
          );

        const normalized = normalizeSecQuarters(
          financialData.observations
        );

        // Persist original SEC-reported facts only.
        // Derived standalone quarters remain separate until the
        // database schema explicitly identifies derived records.
        const persistence = await persistSecObservations(
          instrument.id,
          financialData
        );

        return reply.code(200).send({
          status: "completed",
          instrument: {
            id: instrument.id,
            symbol: instrument.symbol,
            name: instrument.name,
            exchange: instrument.exchange,
            currency: instrument.currency,
          },
          secCompany: {
            cik: company.cik,
            ticker: company.ticker,
            name: company.name,
            exchange: company.exchange,
          },
          historyYears,
          persistence,
          normalization: {
            reportedObservations:
              normalized.reportedObservations.length,
            derivedQuarterObservations:
              normalized.derivedObservations.length,
            derivedQuarterPreview:
              normalized.derivedObservations,
            limitations: normalized.limitations,
          },
          unavailableMetrics: financialData.unavailableMetrics,
          limitations: financialData.limitations,
          retrievedAt: financialData.retrievedAt,
        });
      } catch (error) {
        app.log.error(error);

        const message =
          error instanceof Error
            ? error.message
            : "Unknown SEC import error.";

        if (
          message.includes("SEC_USER_AGENT") ||
          message.includes("SEC request failed")
        ) {
          return reply.code(502).send({
            error: "SEC data could not be retrieved.",
            details: message,
          });
        }

        if (
          message.includes("multiple SEC matches") ||
          message.includes("not on exchange")
        ) {
          return reply.code(422).send({
            error: message,
          });
        }

        return reply.code(500).send({
          error: "SEC financial data import failed.",
          details: message,
        });
      }
    }
  );
}

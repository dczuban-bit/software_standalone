import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { inspectInstrumentCurrency } from "../engine/currency-review.js";
import { importBasket } from "../engine/instrument-import.js";
import {
  activateBasket,
  approveBasketMembership,
  validateBasket,
} from "../engine/basket-validation.js";

const instrumentRowSchema = z.object({
  symbol: z.string().min(1),
  name: z.string().min(1),
  instrumentType: z.enum(["STOCK", "ETF"]),
  basketType: z.enum(["STOCK", "ETF"]),
  exchange: z.string().optional(),
  currency: z.string().optional(),
  shareClass: z.string().optional(),
  isCdr: z.boolean().optional(),
  assignedSector: z.string().optional(),
  assignedSubsector: z.string().optional(),
  allocationGroup: z.string().optional(),
  minimumWeight: z.number().nonnegative().optional(),
  maximumWeight: z.number().nonnegative().optional(),
});

const importSchema = z.object({
  basketName: z.string().min(1),
  version: z.number().int().positive(),
  effectiveFrom: z.coerce.date().optional(),
  notes: z.string().optional(),
  rows: z.array(instrumentRowSchema).min(1),
});

const identityConfirmationSchema = z.object({
  symbol: z.string().min(1),
  exchange: z.string().nullable(),
  currency: z.string().nullable(),
  shareClass: z.string().nullable(),
  instrumentType: z.enum(["STOCK", "ETF"]),
  isCdr: z.boolean(),
});

const BASKET_NOT_FOUND = "Basket version was not found.";

export async function basketRoutes(app: FastifyInstance) {
  // Includes every version, including archived versions, with review counts.
  app.get("/baskets", async (_request, reply) => {
    try {
      const baskets = await prisma.basketVersion.findMany({
        orderBy: [{ name: "asc" }, { version: "desc" }],
        include: { memberships: { select: { isAuthorized: true } } },
      });
      return reply.code(200).send(baskets.map((basket) => {
        const authorizedCount = basket.memberships.filter((item) => item.isAuthorized).length;
        return {
          id: basket.id,
          name: basket.name,
          version: basket.version,
          status: basket.status,
          effectiveFrom: basket.effectiveFrom,
          effectiveTo: basket.effectiveTo,
          notes: basket.notes,
          createdAt: basket.createdAt,
          membershipCount: basket.memberships.length,
          authorizedCount,
          unauthorizedCount: basket.memberships.length - authorizedCount,
        };
      }));
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: "Could not list basket versions." });
    }
  });

  // A version detail includes every membership and its identity-review diagnostics.
  app.get("/baskets/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const basket = await prisma.basketVersion.findUnique({
        where: { id },
        include: { memberships: { include: { instrument: true } } },
      });
      if (!basket) return reply.code(404).send({ error: BASKET_NOT_FOUND });

      const validation = await validateBasket(id);
      const memberships = basket.memberships.map((membership) => {
        const instrument = membership.instrument;
        const validationErrors = validation.errors.filter((message) =>
          message.startsWith(`${instrument.symbol}:`) ||
          message === "An instrument has a missing symbol."
        );
        const identityWarnings = inspectInstrumentCurrency(instrument)
          .filter((issue) => issue.severity === "REVIEW");
        return {
          ...membership,
          instrument,
          validationErrors,
          identityWarnings,
        };
      });

      return reply.code(200).send({
        id: basket.id,
        name: basket.name,
        version: basket.version,
        status: basket.status,
        effectiveFrom: basket.effectiveFrom,
        effectiveTo: basket.effectiveTo,
        notes: basket.notes,
        createdAt: basket.createdAt,
        validation,
        memberships,
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: "Could not retrieve basket version." });
    }
  });

  app.post("/baskets/import", async (request, reply) => {
    const parsed = importSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid basket import",
        details: parsed.error.issues,
      });
    }

    try {
      return reply.code(201).send(await importBasket(parsed.data));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Import failed";
      return reply.code(409).send({ error: message });
    }
  });

  app.get("/baskets/:id/validation", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const result = await validateBasket(id);
      if (result.errors.includes(BASKET_NOT_FOUND)) {
        return reply.code(404).send({ error: BASKET_NOT_FOUND });
      }
      return reply.code(200).send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Validation failed";
      return reply.code(500).send({ error: message });
    }
  });

  app.post("/baskets/:id/memberships/:membershipId/approve", async (request, reply) => {
    const { id, membershipId } = request.params as {
      id: string;
      membershipId: string;
    };
    const parsed = identityConfirmationSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Complete instrument identity confirmation is required.",
        details: parsed.error.issues,
      });
    }

    try {
      const result = await approveBasketMembership(id, membershipId, parsed.data);
      return reply.code(200).send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Approval failed";
      const statusCode =
        message === BASKET_NOT_FOUND || message === "Basket membership was not found."
          ? 404
          : 409;
      return reply.code(statusCode).send({ error: message });
    }
  });

  // Membership corrections are allowed only in a DRAFT; keep the basket version itself.
  app.delete("/baskets/:id/memberships/:membershipId", async (request, reply) => {
    const { id, membershipId } = request.params as {
      id: string;
      membershipId: string;
    };

    try {
      const membership = await prisma.basketMembership.findUnique({
        where: { id: membershipId },
        include: { basketVersion: { select: { id: true, status: true } } },
      });
      if (!membership || membership.basketVersionId !== id) {
        return reply.code(404).send({ error: "Basket membership was not found." });
      }
      if (membership.basketVersion.status !== "DRAFT") {
        return reply.code(409).send({ error: "Only memberships in a DRAFT basket can be removed." });
      }

      await prisma.basketMembership.delete({ where: { id: membershipId } });
      return reply.code(200).send({ basketVersionId: id, membershipId, removed: true });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: "Could not remove basket membership." });
    }
  });

  app.post("/baskets/:id/activate", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const result = await activateBasket(id);
      if (result.errors.includes(BASKET_NOT_FOUND)) {
        return reply.code(404).send({ error: BASKET_NOT_FOUND });
      }
      if (!result.valid) return reply.code(409).send(result);
      return reply.code(200).send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Activation failed";
      if (message.startsWith("Basket validation failed:")) {
        const validation = await validateBasket(id);
        if (!validation.errors.includes(BASKET_NOT_FOUND)) {
          return reply.code(409).send(validation);
        }
      }
      const statusCode = message === BASKET_NOT_FOUND ? 404 : 409;
      return reply.code(statusCode).send({ error: message });
    }
  });
}

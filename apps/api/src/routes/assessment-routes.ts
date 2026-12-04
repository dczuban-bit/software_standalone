import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { runAssessment } from "../engine/assessment-service.js";

const confidenceSchema = z.enum(["VERY_HIGH", "HIGH", "MODERATE", "LOW"]);

const criterionEvidenceSchema = z.object({
  score: z.number().min(0).max(100).nullable(),
  reliable: z.boolean().optional(),
  applicable: z.boolean().optional(),
  evidence: z.string().optional(),
  source: z.string().optional(),
  sourceDate: z.coerce.date().optional(),
  exclusionReason: z.string().optional(),
});

const evidenceSchema = z.record(z.string(), criterionEvidenceSchema);

const assessmentSchema = z.object({
  instrumentId: z.string().min(1),
  basketVersionId: z.string().min(1),
  methodologyVersion: z.string().min(1),
  confidenceLevels: z.object({
    "Fundamental & Quantitative": confidenceSchema,
    "Market & Technical": confidenceSchema,
    Qualitative: confidenceSchema,
    "News & Developments": confidenceSchema,
    "Forecast & Expectations": confidenceSchema,
  }),
  evidence: z.object({
    "Fundamental & Quantitative": evidenceSchema,
    "Market & Technical": evidenceSchema,
    Qualitative: evidenceSchema,
    "News & Developments": evidenceSchema,
    "Forecast & Expectations": evidenceSchema,
  }),
});

const paramsSchema = z.object({
  id: z.string().min(1),
});

export async function assessmentRoutes(app: FastifyInstance) {
  // Create and run an assessment.
  app.post("/assessments", async (request, reply) => {
    const parsed = assessmentSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid assessment input",
        details: parsed.error.issues,
      });
    }

    try {
      const result = await runAssessment(parsed.data);
      return reply.code(201).send(result);
    } catch (error) {
      if (error instanceof Error && error.message.includes("not active")) {
        return reply.code(403).send({
          error: error.message,
        });
      }

      throw error;
    }
  });

  // Retrieve an assessment and its complete scorecards.
  app.get("/assessments/:id", async (request, reply) => {
    const parsed = paramsSchema.safeParse(request.params);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid assessment ID",
      });
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id: parsed.data.id },
      include: {
        instrument: true,
        categoryScores: {
          include: {
            criteria: {
              include: {
                criterion: true,
              },
            },
          },
        },
      },
    });

    if (!assessment) {
      return reply.code(404).send({
        error: "Assessment not found",
      });
    }

    return assessment;
  });
}

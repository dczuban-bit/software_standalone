
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

const accountTypeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(z.enum(["TFSA", "RRSP"]));

const positionSchema = z
  .object({
    symbol: z.string().trim().min(1).transform((value) => value.toUpperCase()),
    name: z.string().trim().min(1),
    instrumentType: z.enum(["STOCK", "ETF"]),
    exchange: z.string().trim().min(1).transform((value) => value.toUpperCase()),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/)
      .transform((value) => value.toUpperCase()),
    shareClass: z.string().trim().optional(),
    isCdr: z.boolean().optional().default(false),
    accountType: accountTypeSchema.optional(),
    quantity: z.number().finite().optional(),
    marketValue: z.number().finite().optional(),
    portfolioWeight: z.number().finite().nonnegative().optional(),
    notes: z.string().optional(),
  })
  .superRefine((position, context) => {
    if (
      position.quantity === undefined &&
      position.marketValue === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "At least quantity or marketValue is required.",
      });
    }

    if (position.isCdr && position.currency !== "CAD") {
      context.addIssue({
        code: "custom",
        message: "CDR instruments must use CAD currency.",
      });
    }
  });

const snapshotSchema = z
  .object({
    name: z.string().trim().optional(),
    asOfDate: z.coerce.date(),
    source: z.string().trim().optional(),
    notes: z.string().optional(),
    accountType: accountTypeSchema.optional(),
    cashBalance: z.number().finite().nonnegative().optional(),
    cashCurrency: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/)
      .transform((value) => value.toUpperCase())
      .optional(),
    positions: z.array(positionSchema).min(1),
  })
  .superRefine((snapshot, context) => {
    if (
      snapshot.cashBalance !== undefined &&
      snapshot.cashCurrency === undefined
    ) {
      context.addIssue({
        code: "custom",
        path: ["cashCurrency"],
        message: "Cash currency is required when a cash balance is provided.",
      });
    }

    if (
      snapshot.cashCurrency !== undefined &&
      snapshot.cashBalance === undefined
    ) {
      context.addIssue({
        code: "custom",
        path: ["cashBalance"],
        message: "Cash balance is required when a cash currency is provided.",
      });
    }

    const positionAccountTypes = new Set(
      snapshot.positions
        .map((position) => position.accountType)
        .filter((value): value is "TFSA" | "RRSP" => value !== undefined),
    );

    if (positionAccountTypes.size > 1) {
      context.addIssue({
        code: "custom",
        path: ["positions"],
        message: "All positions in a snapshot must belong to the same account type.",
      });
    }

    const inferredAccountType = Array.from(positionAccountTypes)[0];

    if (
      snapshot.accountType &&
      inferredAccountType &&
      snapshot.accountType !== inferredAccountType
    ) {
      context.addIssue({
        code: "custom",
        path: ["accountType"],
        message: "Snapshot account type conflicts with one or more position account types.",
      });
    }

    const seen = new Set<string>();

    snapshot.positions.forEach((position, index) => {
      const key = `${position.symbol}|${position.exchange}`;

      if (seen.has(key)) {
        context.addIssue({
          code: "custom",
          path: ["positions", index],
          message: `Duplicate position: ${key}`,
        });
      }

      seen.add(key);
    });
  });

type SnapshotAccountType = "TFSA" | "RRSP" | null | "MIXED";

function getSnapshotAccountType(snapshot: {
  accountType: string | null;
  positions: Array<{ accountType: string | null }>;
}): SnapshotAccountType {
  if (snapshot.accountType) {
    return snapshot.accountType as "TFSA" | "RRSP";
  }

  const accountTypes = new Set(
    snapshot.positions
      .map((position) => position.accountType)
      .filter((value): value is string => value !== null),
  );

  if (accountTypes.size > 1) return "MIXED";

  return (Array.from(accountTypes)[0] as "TFSA" | "RRSP" | undefined) ?? null;
}

export async function portfolioRoutes(app: FastifyInstance) {
  // IMPORT A PORTFOLIO SNAPSHOT
  app.post("/portfolio/snapshots", async (request, reply) => {
    const parsed = snapshotSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid portfolio snapshot",
        details: parsed.error.issues,
      });
    }

    try {
      const input = parsed.data;

      const accountType =
        input.accountType ??
        input.positions.find((position) => position.accountType)?.accountType ??
        null;

      const result = await prisma.$transaction(async (tx) => {
        const snapshot = await tx.portfolioSnapshot.create({
          data: {
            name: input.name,
            asOfDate: input.asOfDate,
            source: input.source,
            notes: input.notes,
            accountType,
            cashBalance: input.cashBalance,
            cashCurrency: input.cashCurrency,
          },
        });

        let createdInstruments = 0;
        let existingInstruments = 0;

        for (const position of input.positions) {
          const {
            symbol,
            exchange,
            currency,
            shareClass,
            isCdr,
          } = position;

          let instrument = await tx.instrument.findFirst({
            where: { symbol, exchange },
          });

          if (instrument) {
            if (
              instrument.instrumentType !== position.instrumentType ||
              instrument.currency !== currency ||
              instrument.shareClass !== (shareClass || null) ||
              instrument.isCdr !== isCdr
            ) {
              throw new Error(
                `${symbol} (${exchange}) conflicts with existing instrument details. ` +
                  "Check currency, share class, instrument type and CDR status.",
              );
            }

            existingInstruments++;
          } else {
            instrument = await tx.instrument.create({
              data: {
                symbol,
                name: position.name,
                instrumentType: position.instrumentType,
                exchange,
                currency,
                shareClass: shareClass || null,
                isCdr,
              },
            });

            createdInstruments++;
          }

          await tx.portfolioPosition.create({
            data: {
              snapshotId: snapshot.id,
              instrumentId: instrument.id,
              accountType: accountType ?? position.accountType,
              quantity: position.quantity,
              marketValue: position.marketValue,
              portfolioWeight: position.portfolioWeight,
              currency,
              isDirectHolding: true,
              notes: position.notes,
            },
          });
        }

        return {
          snapshotId: snapshot.id,
          asOfDate: snapshot.asOfDate,
          accountType: snapshot.accountType,
          cashBalance: snapshot.cashBalance,
          cashCurrency: snapshot.cashCurrency,
          importedPositions: input.positions.length,
          createdInstruments,
          existingInstruments,
        };
      });

      return reply.code(201).send(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Portfolio import failed";

      request.log.error(error);
      return reply.code(409).send({ error: message });
    }
  });

  // COMPARE TWO PORTFOLIO SNAPSHOTS
  app.get("/portfolio/snapshots/compare", async (request, reply) => {
    const querySchema = z.object({
      from: z.string().min(1),
      to: z.string().min(1),
    });

    const parsed = querySchema.safeParse(request.query);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Both from and to snapshot IDs are required.",
      });
    }

    const { from, to } = parsed.data;

    if (from === to) {
      return reply.code(400).send({
        error: "Choose two different snapshots to compare.",
      });
    }

    try {
      const [fromSnapshot, toSnapshot] = await Promise.all([
        prisma.portfolioSnapshot.findUnique({
          where: { id: from },
          include: {
            positions: {
              include: { instrument: true },
            },
          },
        }),
        prisma.portfolioSnapshot.findUnique({
          where: { id: to },
          include: {
            positions: {
              include: { instrument: true },
            },
          },
        }),
      ]);

      if (!fromSnapshot || !toSnapshot) {
        return reply.code(404).send({
          error: "One or both portfolio snapshots were not found.",
        });
      }

      const fromAccount = getSnapshotAccountType(fromSnapshot);
      const toAccount = getSnapshotAccountType(toSnapshot);

      if (fromAccount === "MIXED" || toAccount === "MIXED") {
        return reply.code(409).send({
          error: "Cannot compare a snapshot containing multiple account types.",
        });
      }

      if (!fromAccount || !toAccount) {
        return reply.code(409).send({
          error: "Cannot compare unclassified snapshots. Account type must be TFSA or RRSP.",
        });
      }

      if (fromAccount !== toAccount) {
        return reply.code(409).send({
          error: "Cannot compare snapshots from different account types. Compare TFSA with TFSA or RRSP with RRSP.",
        });
      }

      const aggregate = (
        positions: typeof fromSnapshot.positions,
      ) => {
        const grouped = new Map<string, typeof positions>();

        for (const position of positions) {
          const key = [
            position.instrument.symbol,
            position.instrument.exchange,
          ].join("|");

          const group = grouped.get(key) ?? [];
          group.push(position);
          grouped.set(key, group);
        }

        const sumComplete = (values: Array<number | null>): number | null => {
          if (values.some((value) => value === null)) return null;

          return values.reduce<number>(
            (total, value) => total + (value ?? 0),
            0,
          );
        };

        return new Map(
          Array.from(grouped.entries()).map(([key, group]) => {
            const first = group[0]!;

            return [
              key,
              {
                symbol: first.instrument.symbol,
                name: first.instrument.name,
                exchange: first.instrument.exchange,
                instrumentType: first.instrument.instrumentType,
                quantity: sumComplete(group.map((p) => p.quantity)),
                marketValue: sumComplete(group.map((p) => p.marketValue)),
                portfolioWeight: sumComplete(
                  group.map((p) => p.portfolioWeight),
                ),
              },
            ];
          }),
        );
      };

      const previous = aggregate(fromSnapshot.positions);
      const current = aggregate(toSnapshot.positions);

      const changes = [];
      const keys = new Set([...previous.keys(), ...current.keys()]);

      for (const key of keys) {
        const before = previous.get(key);
        const after = current.get(key);

        const difference = (
          oldValue: number | null,
          newValue: number | null,
        ): number | null =>
          oldValue === null || newValue === null
            ? null
            : newValue - oldValue;

        changes.push({
          symbol: after?.symbol ?? before!.symbol,
          name: after?.name ?? before!.name,
          exchange: after?.exchange ?? before!.exchange,
          instrumentType: after?.instrumentType ?? before!.instrumentType,
          status: !before ? "ADDED" : !after ? "REMOVED" : "UNCHANGED",
          previous: before ?? null,
          current: after ?? null,
          quantityChange:
            before && after
              ? difference(before.quantity, after.quantity)
              : null,
          marketValueChange:
            before && after
              ? difference(before.marketValue, after.marketValue)
              : null,
          portfolioWeightChange:
            before && after
              ? difference(before.portfolioWeight, after.portfolioWeight)
              : null,
        });
      }

      changes.sort((a, b) => a.symbol.localeCompare(b.symbol));

      return reply.code(200).send({
        from: {
          id: fromSnapshot.id,
          asOfDate: fromSnapshot.asOfDate,
          name: fromSnapshot.name,
          accountType: fromAccount,
          cashBalance: fromSnapshot.cashBalance,
          cashCurrency: fromSnapshot.cashCurrency,
        },
        to: {
          id: toSnapshot.id,
          asOfDate: toSnapshot.asOfDate,
          name: toSnapshot.name,
          accountType: toAccount,
          cashBalance: toSnapshot.cashBalance,
          cashCurrency: toSnapshot.cashCurrency,
        },
        summary: {
          previousHoldings: previous.size,
          currentHoldings: current.size,
          added: changes.filter((item) => item.status === "ADDED").length,
          removed: changes.filter((item) => item.status === "REMOVED").length,
          unchanged: changes.filter((item) => item.status === "UNCHANGED").length,
        },
        changes,
      });
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        error: "Could not compare portfolio snapshots.",
      });
    }
  });

  // RETRIEVE PORTFOLIO SNAPSHOTS
  app.get("/portfolio/snapshots", async (_request, reply) => {
    try {
      const snapshots = await prisma.portfolioSnapshot.findMany({
        orderBy: { asOfDate: "desc" },
        include: {
          positions: {
            include: {
              instrument: true,
            },
          },
        },
      });

      return reply.code(200).send(snapshots);
    } catch (error) {
      _request.log.error(error);

      return reply.code(500).send({
        error: "Could not retrieve portfolio snapshots.",
      });
    }
  });
}

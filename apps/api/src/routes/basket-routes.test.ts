import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Fastify from "fastify";
import { basketRoutes } from "./basket-routes.js";

describe("Basket API routes", () => {
  const app = Fastify();

  beforeAll(async () => {
    await app.register(basketRoutes, { prefix: "/api" });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("imports a basket as unapproved, then reviews and activates it", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `API_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `API_${suffix}`,
          name: "API Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "NASDAQ",
          currency: "USD",
        }],
      },
    });

    expect(imported.statusCode).toBe(201);
    expect(imported.json().memberships).toBe(1);
    const basketId = imported.json().basketVersionId;

    const validation = await app.inject({
      method: "GET",
      url: `/api/baskets/${basketId}/validation`,
    });
    expect(validation.statusCode).toBe(200);
    expect(validation.json().valid).toBe(false);

    const membership = validation.json().memberships[0];
    expect(membership.isAuthorized).toBe(false);

    const approval = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/memberships/${membership.id}/approve`,
      payload: {
        symbol: membership.instrument.symbol,
        exchange: membership.instrument.exchange,
        currency: membership.instrument.currency,
        shareClass: membership.instrument.shareClass,
        instrumentType: membership.instrument.instrumentType,
        isCdr: membership.instrument.isCdr,
      },
    });
    expect(approval.statusCode).toBe(200);
    expect(approval.json().isAuthorized).toBe(true);

    const approvedValidation = await app.inject({
      method: "GET",
      url: `/api/baskets/${basketId}/validation`,
    });
    expect(approvedValidation.json().valid).toBe(true);

    const activation = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/activate`,
    });
    expect(activation.statusCode).toBe(200);
    expect(activation.json().valid).toBe(true);
  });

  it("lists basket versions and exposes reviewed identity details", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `REVIEW_LIST_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `REVIEW_${suffix.toUpperCase()}`,
          name: "Review Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "TSX",
          currency: "USD",
          shareClass: "Class A",
        }],
      },
    });
    expect(imported.statusCode).toBe(201);
    const basketId = imported.json().basketVersionId;

    const list = await app.inject({ method: "GET", url: "/api/baskets" });
    expect(list.statusCode).toBe(200);
    const listedBasket = list.json().find((item: { id: string }) => item.id === basketId);
    expect(listedBasket).toBeDefined();
    expect(listedBasket).toMatchObject({
      name: `REVIEW_LIST_TEST_${suffix}`,
      version: 1,
      status: "DRAFT",
      membershipCount: 1,
      authorizedCount: 0,
      unauthorizedCount: 1,
    });

    const detail = await app.inject({ method: "GET", url: `/api/baskets/${basketId}` });
    expect(detail.statusCode).toBe(200);
    const body = detail.json();
    expect(body.id).toBe(basketId);
    expect(body.validation.valid).toBe(false);
    expect(body.memberships).toHaveLength(1);
    const membership = body.memberships[0];
    expect(membership.isAuthorized).toBe(false);
    expect(membership.instrument).toMatchObject({
      symbol: `REVIEW_${suffix.toUpperCase()}`,
      exchange: "TSX",
      currency: "USD",
      shareClass: "Class A",
      instrumentType: "STOCK",
      isCdr: false,
    });
    expect(membership.identityWarnings[0].code).toBe("TSX_USD_REVIEW");
    expect(membership.validationErrors.some((message: string) =>
      message.includes("not been reviewed and authorized")
    )).toBe(true);
  });

  it("lists archived basket versions alongside the active replacement", async () => {
    const suffix = randomUUID();
    async function importAndApprove(version: number) {
      const imported = await app.inject({
        method: "POST",
        url: "/api/baskets/import",
        payload: {
          basketName: `VERSION_API_TEST_${suffix}`,
          version,
          rows: [{
            symbol: `VERSION_${version}_${suffix}`,
            name: `Version ${version} Corporation`,
            instrumentType: "STOCK",
            basketType: "STOCK",
            exchange: "NASDAQ",
            currency: "USD",
          }],
        },
      });
      expect(imported.statusCode).toBe(201);
      const basketId = imported.json().basketVersionId;
      const validation = await app.inject({
        method: "GET",
        url: `/api/baskets/${basketId}/validation`,
      });
      const membership = validation.json().memberships[0];
      const approval = await app.inject({
        method: "POST",
        url: `/api/baskets/${basketId}/memberships/${membership.id}/approve`,
        payload: {
          symbol: membership.instrument.symbol,
          exchange: membership.instrument.exchange,
          currency: membership.instrument.currency,
          shareClass: membership.instrument.shareClass,
          instrumentType: membership.instrument.instrumentType,
          isCdr: membership.instrument.isCdr,
        },
      });
      expect(approval.statusCode).toBe(200);
      const activation = await app.inject({
        method: "POST",
        url: `/api/baskets/${basketId}/activate`,
      });
      expect(activation.statusCode).toBe(200);
      return basketId;
    }

    const oldId = await importAndApprove(1);
    const activeId = await importAndApprove(2);
    const list = await app.inject({ method: "GET", url: "/api/baskets" });
    const versions = list.json().filter((item: { id: string }) =>
      item.id === oldId || item.id === activeId
    );
    expect(versions).toHaveLength(2);
    expect(versions.find((item: { id: string }) => item.id === oldId).status).toBe("ARCHIVED");
    expect(versions.find((item: { id: string }) => item.id === activeId).status).toBe("ACTIVE");
  });

  it("returns clear validation failures and blocks invalid currency activation", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `INVALID_IDENTITY_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `BAD_${suffix}`,
          name: "Bad Currency Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "NYSE",
          currency: "CAD",
        }],
      },
    });
    expect(imported.statusCode).toBe(201);
    const basketId = imported.json().basketVersionId;

    const activation = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/activate`,
    });
    expect(activation.statusCode).toBe(409);
    expect(activation.json().valid).toBe(false);
    expect(activation.json().errors).toEqual(expect.arrayContaining([
      expect.stringContaining("not been reviewed and authorized"),
      expect.stringContaining("NYSE instruments are expected to use USD"),
    ]));

    const detail = await app.inject({ method: "GET", url: `/api/baskets/${basketId}` });
    expect(detail.json().status).toBe("DRAFT");
    expect(detail.json().memberships[0].isAuthorized).toBe(false);
  });

  it("returns 404 for a missing basket detail", async () => {
    const response = await app.inject({ method: "GET", url: `/api/baskets/${randomUUID()}` });
    expect(response.statusCode).toBe(404);
  });

  it("rejects malformed imports", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: { basketName: "", version: 0, rows: [] },
    });
    expect(response.statusCode).toBe(400);
  });

  it("returns 404 for an unknown basket", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/api/baskets/${randomUUID()}/validation`,
    });
    expect(response.statusCode).toBe(404);
  });

  it("rejects an approval whose identity does not match the stored instrument", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `IDENTITY_API_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `IDENTITY_${suffix}`,
          name: "Identity Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "NASDAQ",
          currency: "USD",
        }],
      },
    });
    const basketId = imported.json().basketVersionId;
    const validation = await app.inject({
      method: "GET",
      url: `/api/baskets/${basketId}/validation`,
    });
    const membership = validation.json().memberships[0];

    const approval = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/memberships/${membership.id}/approve`,
      payload: {
        symbol: membership.instrument.symbol,
        exchange: membership.instrument.exchange,
        currency: "CAD",
        shareClass: membership.instrument.shareClass,
        instrumentType: membership.instrument.instrumentType,
        isCdr: membership.instrument.isCdr,
      },
    });
    expect(approval.statusCode).toBe(409);
  });

  it("removes an explicitly approved membership only from a draft and preserves the basket version", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `REMOVE_DRAFT_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `REMOVE_${suffix}`,
          name: "Removal Test Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "NASDAQ",
          currency: "USD",
        }],
      },
    });
    const basketId = imported.json().basketVersionId;
    const detail = await app.inject({ method: "GET", url: `/api/baskets/${basketId}` });
    const membership = detail.json().memberships[0];
    const membershipId = membership.id;
    const approval = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/memberships/${membershipId}/approve`,
      payload: {
        symbol: membership.instrument.symbol,
        exchange: membership.instrument.exchange,
        currency: membership.instrument.currency,
        shareClass: membership.instrument.shareClass,
        instrumentType: membership.instrument.instrumentType,
        isCdr: membership.instrument.isCdr,
      },
    });
    expect(approval.statusCode).toBe(200);
    expect(approval.json().isAuthorized).toBe(true);

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/baskets/${basketId}/memberships/${membershipId}`,
    });
    expect(removed.statusCode).toBe(200);
    expect(removed.json()).toEqual({ basketVersionId: basketId, membershipId, removed: true });

    const refreshed = await app.inject({ method: "GET", url: `/api/baskets/${basketId}` });
    expect(refreshed.statusCode).toBe(200);
    expect(refreshed.json().status).toBe("DRAFT");
    expect(refreshed.json().memberships).toHaveLength(0);
  });

  it("does not allow removing a membership from an active basket", async () => {
    const suffix = randomUUID();
    const imported = await app.inject({
      method: "POST",
      url: "/api/baskets/import",
      payload: {
        basketName: `REMOVE_ACTIVE_TEST_${suffix}`,
        version: 1,
        rows: [{
          symbol: `KEEP_${suffix}`,
          name: "Keep Active Corporation",
          instrumentType: "STOCK",
          basketType: "STOCK",
          exchange: "NASDAQ",
          currency: "USD",
        }],
      },
    });
    const basketId = imported.json().basketVersionId;
    const validation = await app.inject({ method: "GET", url: `/api/baskets/${basketId}/validation` });
    const membership = validation.json().memberships[0];
    const approval = await app.inject({
      method: "POST",
      url: `/api/baskets/${basketId}/memberships/${membership.id}/approve`,
      payload: {
        symbol: membership.instrument.symbol,
        exchange: membership.instrument.exchange,
        currency: membership.instrument.currency,
        shareClass: membership.instrument.shareClass,
        instrumentType: membership.instrument.instrumentType,
        isCdr: membership.instrument.isCdr,
      },
    });
    expect(approval.statusCode).toBe(200);
    const activation = await app.inject({ method: "POST", url: `/api/baskets/${basketId}/activate` });
    expect(activation.statusCode).toBe(200);

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/baskets/${basketId}/memberships/${membership.id}`,
    });
    expect(removed.statusCode).toBe(409);
    expect(removed.json().error).toContain("Only memberships in a DRAFT");

    const stillThere = await app.inject({ method: "GET", url: `/api/baskets/${basketId}` });
    expect(stillThere.json().memberships).toHaveLength(1);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const { importBasketMock, activateBasketMock, findBasketMock } = vi.hoisted(() => ({
  importBasketMock: vi.fn(),
  activateBasketMock: vi.fn(),
  findBasketMock: vi.fn(),
}));

vi.mock("../engine/instrument-import.js", () => ({
  importBasket: importBasketMock,
}));

vi.mock("../engine/basket-validation.js", () => ({
  activateBasket: activateBasketMock,
}));

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    basketVersion: {
      findUnique: findBasketMock,
    },
  },
}));

import {
  activateBasketVersion,
  importBasketVersion,
} from "./basket-import-service.js";

const baseInput = {
  name: "Authorized Stocks",
  version: 1,
  instruments: [
    {
      symbol: "ABC",
      name: "ABC Corporation",
      instrumentType: "STOCK" as const,
      exchange: "TSX",
      currency: "CAD",
    },
  ],
  memberships: [
    {
      symbol: "ABC",
      exchange: "TSX",
      basketType: "STOCK" as const,
      isAuthorized: true,
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  importBasketMock.mockResolvedValue({
    basketVersionId: "basket-1",
    basketName: "Authorized Stocks",
    version: 1,
    importedInstruments: 1,
    existingInstruments: 0,
    memberships: 1,
  });
});

describe("legacy basket import compatibility adapter", () => {
  it("delegates to the authoritative importer and never forwards authorization", async () => {
    await importBasketVersion(baseInput);

    expect(importBasketMock).toHaveBeenCalledTimes(1);
    const delegated = importBasketMock.mock.calls[0][0];
    expect(delegated.rows).toHaveLength(1);
    expect(delegated.rows[0]).not.toHaveProperty("isAuthorized");
    expect(delegated.rows[0]).toMatchObject({
      symbol: "ABC",
      exchange: "TSX",
      currency: "CAD",
      basketType: "STOCK",
    });
  });

  it("rejects memberships that do not match an imported instrument", async () => {
    await expect(
      importBasketVersion({
        ...baseInput,
        memberships: [{ symbol: "XYZ", exchange: "TSX", basketType: "STOCK" }],
      }),
    ).rejects.toThrow("Membership references an unimported instrument");

    expect(importBasketMock).not.toHaveBeenCalled();
  });

  it("rejects duplicate memberships before delegating", async () => {
    await expect(
      importBasketVersion({
        ...baseInput,
        memberships: [...baseInput.memberships, ...baseInput.memberships],
      }),
    ).rejects.toThrow("Duplicate basket membership");

    expect(importBasketMock).not.toHaveBeenCalled();
  });
});

describe("legacy basket activation compatibility adapter", () => {
  it("delegates activation to the full basket validator", async () => {
    activateBasketMock.mockResolvedValue({ valid: true });
    findBasketMock.mockResolvedValue({
      id: "basket-1",
      name: "Authorized Stocks",
      version: 1,
      status: "ACTIVE",
      memberships: [{ isAuthorized: true }, { isAuthorized: false }],
    });

    const result = await activateBasketVersion("basket-1");

    expect(activateBasketMock).toHaveBeenCalledWith("basket-1");
    expect(result).toEqual({
      id: "basket-1",
      name: "Authorized Stocks",
      version: 1,
      status: "ACTIVE",
      authorizedInstrumentCount: 1,
    });
  });

  it("does not report success if activation cannot be confirmed", async () => {
    activateBasketMock.mockResolvedValue({ valid: true });
    findBasketMock.mockResolvedValue({
      id: "basket-1",
      name: "Authorized Stocks",
      version: 1,
      status: "DRAFT",
      memberships: [],
    });

    await expect(activateBasketVersion("basket-1")).rejects.toThrow(
      "Basket activation could not be confirmed",
    );
  });

  it("propagates validation failure without querying the database", async () => {
    activateBasketMock.mockRejectedValue(new Error("Basket validation failed"));

    await expect(activateBasketVersion("basket-1")).rejects.toThrow(
      "Basket validation failed",
    );
    expect(findBasketMock).not.toHaveBeenCalled();
  });
});

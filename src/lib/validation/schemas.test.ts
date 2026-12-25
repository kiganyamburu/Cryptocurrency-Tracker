import { describe, expect, it } from "vitest";
import {
  alertInputSchema,
  loginSchema,
  signupSchema,
  transactionInputSchema,
} from "./schemas";

describe("validation schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({ email: "user@example.com", password: "password123" })
        .success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "not-an-email", password: "123" }).success
    ).toBe(false);
  });

  it("validates signup password matching", () => {
    expect(
      signupSchema.safeParse({
        displayName: "Alex",
        email: "alex@example.com",
        password: "password123",
        confirmPassword: "password123",
      }).success
    ).toBe(true);

    const mismatch = signupSchema.safeParse({
      displayName: "Alex",
      email: "alex@example.com",
      password: "password123",
      confirmPassword: "differentpassword",
    });
    expect(mismatch.success).toBe(false);
  });

  it("validates transactions and rejects non-positive values", () => {
    expect(
      transactionInputSchema.safeParse({
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        coinImage: "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png",
        type: "buy",
        quantity: 0.5,
        priceUsd: 65000,
        date: "2026-01-15T10:00:00.000Z",
      }).success
    ).toBe(true);

    expect(
      transactionInputSchema.safeParse({
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        coinImage: "",
        type: "sell",
        quantity: -1,
        priceUsd: 65000,
        date: "2026-01-15T10:00:00.000Z",
      }).success
    ).toBe(false);
  });

  it("validates price alerts", () => {
    expect(
      alertInputSchema.safeParse({
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        coinImage: "",
        condition: "above",
        targetPrice: 4000,
      }).success
    ).toBe(true);

    expect(
      alertInputSchema.safeParse({
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        coinImage: "",
        condition: "above",
        targetPrice: 0,
      }).success
    ).toBe(false);
  });
});

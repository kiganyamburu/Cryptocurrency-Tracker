import { describe, expect, it } from "vitest";
import {
  formatAlertNotificationMessage,
  shouldTriggerAlert,
  verifyCronSecret,
} from "./evaluate";

describe("shouldTriggerAlert", () => {
  it("triggers 'above' alerts when currentPrice >= targetPrice", () => {
    expect(shouldTriggerAlert("above", 100000, 100000)).toBe(true);
    expect(shouldTriggerAlert("above", 100000, 100500)).toBe(true);
    expect(shouldTriggerAlert("above", 100000, 99999.99)).toBe(false);
  });

  it("triggers 'below' alerts when currentPrice <= targetPrice", () => {
    expect(shouldTriggerAlert("below", 3000, 3000)).toBe(true);
    expect(shouldTriggerAlert("below", 3000, 2950)).toBe(true);
    expect(shouldTriggerAlert("below", 3000, 3000.01)).toBe(false);
  });

  it("returns false for invalid or missing prices", () => {
    expect(shouldTriggerAlert("above", 100, null)).toBe(false);
    expect(shouldTriggerAlert("below", 100, undefined)).toBe(false);
    expect(shouldTriggerAlert("below", 100, 0)).toBe(false);
    expect(shouldTriggerAlert("below", -10, 50)).toBe(false);
  });
});

describe("formatAlertNotificationMessage", () => {
  it("formats human-readable alert notification text", () => {
    const msg = formatAlertNotificationMessage({
      coinName: "Bitcoin",
      coinSymbol: "btc",
      condition: "above",
      targetPrice: 95000,
      triggeredPrice: 95250.5,
    });
    expect(msg).toContain("Bitcoin (BTC)");
    expect(msg).toContain("rose above");
    expect(msg).toContain("$95,000.00");
    expect(msg).toContain("$95,250.50");
  });
});

describe("verifyCronSecret", () => {
  it("accepts matching Bearer secret and rejects invalid or missing secrets", () => {
    expect(verifyCronSecret("Bearer my-secret-123", "my-secret-123")).toBe(true);
    expect(verifyCronSecret("Bearer wrong-secret", "my-secret-123")).toBe(false);
    expect(verifyCronSecret("Basic my-secret-123", "my-secret-123")).toBe(false);
    expect(verifyCronSecret(null, "my-secret-123")).toBe(false);
    expect(verifyCronSecret("Bearer my-secret-123", "")).toBe(false);
    expect(verifyCronSecret("Bearer my-secret-123", undefined)).toBe(false);
  });
});

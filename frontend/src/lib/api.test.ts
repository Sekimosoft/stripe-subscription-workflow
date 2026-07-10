import { describe, expect, it } from "vitest";
import { formatApiError, joinApiPath, normalizeApiBaseUrl, ApiError } from "@/lib/api";

describe("normalizeApiBaseUrl", () => {
  it("leaves URL without trailing slash unchanged", () => {
    expect(normalizeApiBaseUrl("https://stripe-subscription-api-wp47.onrender.com")).toBe(
      "https://stripe-subscription-api-wp47.onrender.com"
    );
  });

  it("removes one trailing slash", () => {
    expect(normalizeApiBaseUrl("https://stripe-subscription-api-wp47.onrender.com/")).toBe(
      "https://stripe-subscription-api-wp47.onrender.com"
    );
  });

  it("removes multiple trailing slashes", () => {
    expect(normalizeApiBaseUrl("https://stripe-subscription-api-wp47.onrender.com///")).toBe(
      "https://stripe-subscription-api-wp47.onrender.com"
    );
  });
});

describe("joinApiPath", () => {
  it("joins path without double slashes when base has no trailing slash", () => {
    expect(joinApiPath("https://example.com", "/api/v1/checkout")).toBe(
      "https://example.com/api/v1/checkout"
    );
  });

  it("joins path without double slashes when base has trailing slash", () => {
    expect(joinApiPath("https://example.com/", "/api/v1/checkout")).toBe(
      "https://example.com/api/v1/checkout"
    );
  });

  it("joins path without double slashes when base has multiple trailing slashes", () => {
    expect(joinApiPath("https://example.com///", "/api/v1/checkout")).toBe(
      "https://example.com/api/v1/checkout"
    );
  });
});

describe("formatApiError", () => {
  it("maps network failures to localized connection message", () => {
    const err = new TypeError("Failed to fetch");
    expect(formatApiError(err, "en")).toContain("Unable to connect");
    expect(formatApiError(err, "ja")).toContain("デモAPIに接続できませんでした");
  });

  it("maps Not Found responses to localized message", () => {
    const err = new ApiError("Not Found", 404);
    expect(formatApiError(err, "en")).toContain("could not be found");
    expect(formatApiError(err, "ja")).toContain("見つかりませんでした");
  });
});

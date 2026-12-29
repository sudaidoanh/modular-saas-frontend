import { describe, expect, it } from "vitest";
import { en } from "~/core/i18n/en";
import { vi } from "~/core/i18n/vi";

describe("i18n VI/EN dictionary parity", () => {
  it("has identical keys between English and Vietnamese dictionaries", () => {
    const enKeys = Object.keys(en).sort();
    const viKeys = Object.keys(vi).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it("has non-empty translations for every key", () => {
    for (const [k, v] of Object.entries(vi)) {
      expect(v.trim().length, `Missing VI translation for ${k}`).toBeGreaterThan(0);
    }
    for (const [k, v] of Object.entries(en)) {
      expect(v.trim().length, `Missing EN translation for ${k}`).toBeGreaterThan(0);
    }
  });
});

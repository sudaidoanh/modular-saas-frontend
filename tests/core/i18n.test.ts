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

  it("references 23 FORCE RLS tables and includes PR #4 audit and migration keys", () => {
    expect(en.platformOnboardDesc).toContain("23 FORCE RLS");
    expect(en.isolationSubtitle).toContain("23 FORCE RLS");
    expect(en.layer3Rls).toContain("23 TABLES");
    expect(vi.platformOnboardDesc).toContain("23 bảng FORCE RLS");
    expect(vi.isolationSubtitle).toContain("23 bảng FORCE RLS");
    expect(vi.layer3Rls).toContain("23 BẢNG");

    const pr4Keys = [
      "auditTitle",
      "auditSubtitle",
      "auditTabLogs",
      "auditTabOutbox",
      "auditRelayBtn",
      "auditAllActions",
      "auditNoLogs",
      "auditNoOutbox",
      "auditPermissionRequiredPrefix",
      "auditPermissionRequiredSuffix",
      "auditColTimestamp",
      "auditColAction",
      "auditColActor",
      "auditColBranch",
      "auditColResource",
      "auditColMetadata",
      "outboxColCreated",
      "outboxColEventType",
      "outboxColAggregate",
      "outboxColStatus",
      "outboxColAttempts",
      "outboxColLastError",
      "auditRelaySummaryRelayed",
      "auditRelaySummaryFailed",
      "auditRelaySummaryDeadLettered",
      "auditLoadFailed",
      "auditRelayFailed",
      "platformMigrationsTitle",
      "platformRunMigrationsBtn",
      "migrationsUpToDate",
      "migrationsPending",
      "migrationsControlLabel",
      "migrationsCompanySchemasLabel",
      "migrationsColSchema",
      "migrationsColApplied",
      "migrationsColLatestVersion",
      "migrationsColStatus",
      "migrationsColLastApplied",
      "migrationsAppliedLabel",
    ] as const;
    for (const key of pr4Keys) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(vi[key].trim().length).toBeGreaterThan(0);
    }
  });
});

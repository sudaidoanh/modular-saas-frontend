import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

interface ArchitectureViolation {
  file: string;
  line: number;
  rule: string;
  role: string;
  message: string;
}

interface ScanTreeResult {
  filesScanned: number;
  violations: ArchitectureViolation[];
}

interface ArchitectureScannerModule {
  classifyFile: (relPath: string) => string | null;
  scanFile: (filePath: string, relPath: string) => ArchitectureViolation[];
  scanTree: (rootDir: string, scopes?: string[]) => ScanTreeResult;
}

const REPO_ROOT = path.resolve(process.cwd());
const scannerScriptPath = path.resolve(REPO_ROOT, "scripts", "check-architecture.mjs");
const scanner = (await import(pathToFileURL(scannerScriptPath).href)) as ArchitectureScannerModule;
const { classifyFile, scanFile, scanTree } = scanner;

const createdDirs: string[] = [];

function createFixtureTree(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fe-arch-test-"));
  createdDirs.push(dir);

  for (const [relPath, content] of Object.entries(files)) {
    const absPath = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, "utf8");
  }

  return dir;
}

function writeFixtureFile(rootDir: string, relPath: string, content: string): string {
  const absPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content, "utf8");
  return absPath;
}

function runScannerCli(args: string[]) {
  return spawnSync(process.execPath, [scannerScriptPath, ...args], {
    encoding: "utf8",
  });
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("Frontend architecture file-role classification", () => {
  it("classifies all 14 registered frontend file roles and normalizes backslashes", () => {
    expect(classifyFile("app/root.tsx")).toBe("app_entry");
    expect(classifyFile("app\\routes.ts")).toBe("app_entry");
    expect(classifyFile("app/routes/admin.team.tsx")).toBe("route_module");
    expect(classifyFile("app/routes/sitemap[.]xml.tsx")).toBe("route_module");
    expect(classifyFile("app/core/constants/index.ts")).toBe("core_constants");
    expect(classifyFile("app/core/constants/routes.constants.ts")).toBe("core_constants");
    expect(classifyFile("app/core/schemas/auth.schema.ts")).toBe("core_schema");
    expect(classifyFile("app/core/schemas/index.ts")).toBe("core_schema_barrel");
    expect(classifyFile("app/core/api/httpClient.ts")).toBe("core_http_client");
    expect(classifyFile("app/core/api/auth.api.ts")).toBe("core_api");
    expect(classifyFile("app/core/api/domainApis.ts")).toBe("core_api_barrel");
    expect(classifyFile("app/core/api/index.ts")).toBe("core_api_barrel");
    expect(classifyFile("app/core/i18n/types.ts")).toBe("core_i18n");
    expect(classifyFile("app/core/i18n/en.ts")).toBe("core_i18n");
    expect(classifyFile("app/core/i18n/vi.ts")).toBe("core_i18n");
    expect(classifyFile("app/core/i18n/LocaleContext.tsx")).toBe("core_i18n");
    expect(classifyFile("app/core/i18n/LanguageSwitcher.tsx")).toBe("core_i18n");
    expect(classifyFile("app/core/auth/AuthContext.tsx")).toBe("core_support");
    expect(classifyFile("app/core/seo/buildMeta.ts")).toBe("core_support");
    expect(classifyFile("app/core/tenant/tenantHost.ts")).toBe("core_support");
    expect(classifyFile("app/core/ui/ConfirmDangerModal.tsx")).toBe("core_ui");
    expect(classifyFile("app/core/ui/StaleVersionBanner.tsx")).toBe("core_ui");
    expect(classifyFile("app/domains/team/TeamAdminView.tsx")).toBe("domain_view");
    expect(classifyFile("app/domains/identity/DemoRoleButtons.tsx")).toBe("domain_component");
    expect(classifyFile("app/domains/team/components/MemberTable.tsx")).toBe("domain_component");
    expect(classifyFile("app/domains/team/validators.ts")).toBe("domain_helper");
    expect(classifyFile("app/domains/team/types.ts")).toBe("domain_helper");
    expect(classifyFile("app/domains/team/hooks/useTeamFilters.ts")).toBe("domain_helper");
  });

  it("returns null for unclassified paths under app/", () => {
    expect(classifyFile("app/utils.ts")).toBeNull();
    expect(classifyFile("app/routes/helper.ts")).toBeNull();
    expect(classifyFile("app/core/api/helper.ts")).toBeNull();
    expect(classifyFile("app/core/schemas/helper.ts")).toBeNull();
    expect(classifyFile("app/core/constants/misc.ts")).toBeNull();
    expect(classifyFile("app/core/i18n/fr.ts")).toBeNull();
    expect(classifyFile("app/core/ui/helper.ts")).toBeNull();
    expect(classifyFile("app/domains/team/lowercase.tsx")).toBeNull();
    expect(classifyFile("app/domains/team/hooks/helper.ts")).toBeNull();
    expect(classifyFile("app/domains/team/hooks/userHelper.ts")).toBeNull();
  });
});

describe("Frontend architecture clean-tree fixture", () => {
  it("passes with 0 violations for a clean tree covering all 14 roles and app/app.css", () => {
    const longI18nEntries = Array.from({ length: 500 }, (_, i) => `  key_${i}: "value_${i}",`).join(
      "\n"
    );

    const rootDir = createFixtureTree({
      "app/app.css": "@import 'tailwindcss';\n",
      "app/root.tsx": `import React from "react";\nexport default function Root() { return <div />; }\n`,
      "app/routes.ts": `export default [];\n`,
      "app/routes/home.tsx": [
        `import { authApi } from "~/core/api/domainApis";`,
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `export async function loader() { return authApi.me("tok"); }`,
        `export default function Home() { return <TeamAdminView />; }`,
      ].join("\n"),
      "app/core/constants/index.ts": `export const API_ENDPOINTS = { ME: "/api/me" } as const;\n`,
      "app/core/constants/routes.constants.ts": `export const APP_ROUTES = { HOME: "/" } as const;\n`,
      "app/core/schemas/auth.schema.ts": [
        `import { z } from "zod";`,
        `export const UserSchema = z.object({ id: z.string() });`,
        `export type User = z.infer<typeof UserSchema>;`,
      ].join("\n"),
      "app/core/schemas/index.ts": [
        `export * from "./auth.schema";`,
        `export { UserSchema, type User } from "./auth.schema";`,
      ].join("\n"),
      "app/core/api/httpClient.ts": [
        `import type { z } from "zod";`,
        `export async function httpRequest<T>(path: string, schema?: z.ZodType<T>): Promise<T> {`,
        `  const res = await fetch(path);`,
        `  const raw = await res.json();`,
        `  return schema ? schema.parse(raw) : (raw as T);`,
        `}`,
      ].join("\n"),
      "app/core/api/auth.api.ts": [
        `import { API_ENDPOINTS } from "../constants";`,
        `import { UserSchema } from "../schemas";`,
        `import { httpRequest } from "./httpClient";`,
        `export const authApi = { me: (_t: string) => httpRequest(API_ENDPOINTS.ME, UserSchema) };`,
      ].join("\n"),
      "app/core/api/domainApis.ts": `export * from "./auth.api";\n`,
      "app/core/api/index.ts": `export { authApi } from "./auth.api";\n`,
      "app/core/i18n/types.ts": `export type Dict = Record<string, string>;\n`,
      "app/core/i18n/en.ts": `export const en = {\n${longI18nEntries}\n};\n`,
      "app/core/i18n/vi.ts": `export const vi = {\n${longI18nEntries}\n};\n`,
      "app/core/i18n/LocaleContext.tsx": `import React from "react";\nexport const LocaleCtx = React.createContext("en");\n`,
      "app/core/i18n/LanguageSwitcher.tsx": `import React from "react";\nexport function LanguageSwitcher() { return <button />; }\n`,
      "app/core/auth/AuthContext.tsx": [
        `import React from "react";`,
        `import { authApi } from "../api/domainApis";`,
        `export const AuthCtx = React.createContext(authApi);`,
      ].join("\n"),
      "app/core/seo/buildMeta.ts": `export function buildMeta(title: string) { return [{ title }]; }\n`,
      "app/core/tenant/tenantHost.ts": `export function getTenantHost() { return "hub"; }\n`,
      "app/core/ui/ConfirmDangerModal.tsx": `import React from "react";\nexport function ConfirmDangerModal() { return <div role="dialog" />; }\n`,
      "app/domains/team/TeamAdminView.tsx": [
        `import React from "react";`,
        `import { authApi } from "~/core/api/domainApis";`,
        `import { MemberCard } from "./components/MemberCard";`,
        `export function TeamAdminView() { void authApi; return <MemberCard />; }`,
      ].join("\n"),
      "app/domains/team/components/MemberCard.tsx": [
        `import React from "react";`,
        `export function MemberCard() { const msg = "Failed to fetch"; return <div>{msg}</div>; }`,
      ].join("\n"),
      "app/domains/team/validators.ts": `export function isEmail(v: string) { return v.includes("@"); }\n`,
      "app/domains/team/types.ts": `export interface TeamFilter { query: string; }\n`,
      "app/domains/team/hooks/useTeamFilters.ts": [
        `import { useState } from "react";`,
        `export function useTeamFilters() { return useState(""); }`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.filesScanned).toBe(25);
    expect(result.violations).toEqual([]);
  });
});

describe("Frontend architecture rule enforcement", () => {
  it("enforces FE_ARCH001 on unclassified files under app/ including stray JS/MJS/MTS files", () => {
    const rootDir = createFixtureTree({
      "app/rogueHelper.ts": `export const x = 1;\n`,
      "app/domains/team/badName.tsx": `export default function Bad() { return null; }\n`,
      "app/strayScript.mjs": `export const sneaky = fetch("/api/sneaky");\n`,
      "app/core/api/legacy.js": `module.exports = {};\n`,
      "app/domains/team/extra.mts": `export const y = 2;\n`,
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/core/api/legacy.js", "FE_ARCH001"],
      ["app/domains/team/badName.tsx", "FE_ARCH001"],
      ["app/domains/team/extra.mts", "FE_ARCH001"],
      ["app/rogueHelper.ts", "FE_ARCH001"],
      ["app/strayScript.mjs", "FE_ARCH001"],
    ]);
  });

  it("enforces FE_ARCH002 when a role exceeds its max line limit", () => {
    const overRoute = Array.from({ length: 121 }, (_, i) => `const line${i} = ${i};`).join("\n");
    const overBarrel = Array.from({ length: 61 }, (_, i) => `export * from "./s${i}.schema";`).join(
      "\n"
    );
    const rootDir = createFixtureTree({
      "app/routes/oversized.tsx": overRoute,
      "app/core/schemas/index.ts": overBarrel,
    });

    const result = scanTree(rootDir);
    const arch002 = result.violations.filter((v) => v.rule === "FE_ARCH002");
    expect(arch002.map((v) => v.file)).toEqual([
      "app/core/schemas/index.ts",
      "app/routes/oversized.tsx",
    ]);
  });

  it("enforces FE_ARCH101 on direct, nested, window, globalThis, and aliased fetch calls", () => {
    const rootDir = createFixtureTree({
      "app/routes/admin.orders.tsx": [
        `export async function loader() {`,
        `  const run = async () => fetch("/api/orders");`,
        `  return run();`,
        `}`,
      ].join("\n"),
      "app/domains/team/TeamAdminView.tsx": [
        `export function TeamAdminView() {`,
        `  const a = () => window.fetch("/api/team");`,
        `  const b = () => globalThis.fetch("/api/team");`,
        `  const c = () => globalThis["fetch"]("/api/team");`,
        `  const ref = self.fetch;`,
        `  void a; void b; void c; void ref;`,
        `  return null;`,
        `}`,
      ].join("\n"),
      "app/core/api/orders.api.ts": [
        `export async function listOrders() {`,
        `  return (fetch)("/api/orders");`,
        `}`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    const byFile = result.violations.filter((v) => v.rule === "FE_ARCH101");
    expect(byFile.filter((v) => v.file === "app/routes/admin.orders.tsx")).toHaveLength(1);
    expect(byFile.filter((v) => v.file === "app/domains/team/TeamAdminView.tsx")).toHaveLength(4);
    expect(byFile.filter((v) => v.file === "app/core/api/orders.api.ts")).toHaveLength(1);
  });

  it("enforces FE_ARCH101 on cast/unwrapped, free-identifier, and destructured fetch bypasses", () => {
    const rootDir = createFixtureTree({
      "app/core/api/bypasses.api.ts": [
        `export async function runBypasses() {`,
        `  await (fetch as typeof fetch)("/api/1");`,
        `  await (fetch satisfies typeof fetch)("/api/2");`,
        `  await fetch!("/api/3");`,
        `  await (<typeof fetch>fetch)("/api/4");`,
        `  await (window).fetch("/api/5");`,
        `  await (globalThis as typeof globalThis).fetch("/api/6");`,
        `  await globalThis!.fetch("/api/7");`,
        `  const f = fetch;`,
        `  await f("/api/8");`,
        `  await fetch.call(globalThis, "/api/9");`,
        `  await fetch.bind(null)("/api/10");`,
        `  await (0, fetch)("/api/11");`,
        `  await Reflect.apply(fetch, null, ["/api/12"]);`,
        `  const { fetch: gf } = globalThis;`,
        `  const { fetch: wf } = window;`,
        `  const { ["fetch"]: sf } = (self as typeof self);`,
        `  void gf; void wf; void sf;`,
        `}`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    const fetchViolations = result.violations.filter((v) => v.rule === "FE_ARCH101");
    expect(fetchViolations).toHaveLength(15);
  });

  it("enforces FE_ARCH101 against import-type fetch shadowing, chained global hosts, and nested/parenthesized destructuring", () => {
    const rootDir = createFixtureTree({
      "app/core/api/typeShadowBypass.api.ts": [
        `import type { fetch } from "./fakeTypes";`,
        `export async function callWithTypeShadow() {`,
        `  return fetch("/api/bypass-type-clause");`,
        `}`,
      ].join("\n"),
      "app/core/api/inlineTypeShadowBypass.api.ts": [
        `import { type fetch } from "./fakeTypes";`,
        `export async function callWithInlineTypeShadow() {`,
        `  return fetch("/api/bypass-inline-type");`,
        `}`,
      ].join("\n"),
      "app/core/api/chainedAndNestedBypass.api.ts": [
        `export async function runChainedAndNested() {`,
        `  await globalThis.window.fetch("/api/1");`,
        `  await window.self.fetch("/api/2");`,
        `  await globalThis.self.fetch("/api/3");`,
        `  await globalThis["window"]["fetch"]("/api/4");`,
        `  const { window: { fetch: wf } } = globalThis;`,
        `  const { self: { fetch: sf } } = window;`,
        `  const { fetch: gwFetch } = globalThis.window;`,
        `  let assignFetch: unknown;`,
        `  ({ fetch: assignFetch } = window);`,
        `  let nestedAssign: unknown;`,
        `  (({ window: { fetch: nestedAssign } }) = globalThis);`,
        `  void wf; void sf; void gwFetch; void assignFetch; void nestedAssign;`,
        `}`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    const byFile = result.violations.filter((v) => v.rule === "FE_ARCH101");
    expect(byFile.filter((v) => v.file === "app/core/api/typeShadowBypass.api.ts")).toHaveLength(1);
    expect(
      byFile.filter((v) => v.file === "app/core/api/inlineTypeShadowBypass.api.ts")
    ).toHaveLength(1);
    expect(
      byFile.filter((v) => v.file === "app/core/api/chainedAndNestedBypass.api.ts")
    ).toHaveLength(9);
  });

  it("does not falsely flag shadowed fetch, member names, type positions, or custom object destructuring", () => {
    const rootDir = createFixtureTree({
      "app/domains/team/TeamAdminView.tsx": [
        `type FetchFn = typeof fetch;`,
        `interface Client { fetch: () => string; }`,
        `const client: Client = { fetch: () => "ok" };`,
        `function withParam(fetch: (u: string) => string) {`,
        `  return fetch("/local");`,
        `}`,
        `function withLocalVar() {`,
        `  const fetch = () => "local";`,
        `  return fetch();`,
        `}`,
        `export function TeamAdminView() {`,
        `  const { fetch: customFetch } = client;`,
        `  const res = client.fetch();`,
        `  const msg = "fetch failed";`,
        `  const fnRef: FetchFn | null = null;`,
        `  void customFetch; void withParam; void withLocalVar; void fnRef;`,
        `  return <div>{res}{msg}</div>;`,
        `}`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations).toEqual([]);
  });

  it("enforces FE_ARCH102 on direct, aliased, dynamic, and import-equals zod imports and inline z.<builder> calls", () => {
    const rootDir = createFixtureTree({
      "app/root.tsx": `import { z } from "zod";\nexport const s = z.string();\n`,
      "app/routes/login.tsx": `import * as schemaLib from "zod";\nexport const x = schemaLib;\n`,
      "app/core/api/auth.api.ts": [
        `declare const z: { object: (v: unknown) => unknown; coerce: { number: () => unknown } };`,
        `export const A = z.object({});`,
        `export const B = z.coerce.number();`,
      ].join("\n"),
      "app/domains/team/validators.ts": `export async function load() { return import("zod"); }\n`,
      "app/core/constants/routes.constants.ts": `import zodLib = require("zod");\nexport const ref = zodLib;\n`,
    });

    const result = scanTree(rootDir);
    const zodViolations = result.violations.filter((v) => v.rule === "FE_ARCH102");
    expect(zodViolations.some((v) => v.file === "app/root.tsx")).toBe(true);
    expect(zodViolations.some((v) => v.file === "app/routes/login.tsx")).toBe(true);
    expect(zodViolations.filter((v) => v.file === "app/core/api/auth.api.ts")).toHaveLength(2);
    expect(zodViolations.some((v) => v.file === "app/domains/team/validators.ts")).toBe(true);
    expect(zodViolations.some((v) => v.file === "app/core/constants/routes.constants.ts")).toBe(
      true
    );
  });

  it("enforces FE_ARCH102 on zod re-exports from core_schema and runtime zod usage in core_http_client", () => {
    const rootDir = createFixtureTree({
      "app/core/schemas/directReexport.schema.ts": [
        `export { z } from "zod";`,
        `export * from "zod";`,
      ].join("\n"),
      "app/core/schemas/localReexport.schema.ts": [
        `import { z } from "zod";`,
        `const localAlias = z;`,
        `export { z };`,
        `export { localAlias };`,
        `export const myZ = z;`,
        `export default z;`,
      ].join("\n"),
      "app/core/schemas/valid.schema.ts": [
        `import { z } from "zod";`,
        `export const ValidSchema = z.object({ id: z.string() });`,
        `export type Valid = z.infer<typeof ValidSchema>;`,
      ].join("\n"),
      "app/core/api/httpClient.ts": [
        `import { z } from "zod";`,
        `export const BadSchema = z.object({ id: z.string() });`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    const zodViolations = result.violations.filter((v) => v.rule === "FE_ARCH102");
    expect(
      zodViolations.filter((v) => v.file === "app/core/schemas/directReexport.schema.ts")
    ).toHaveLength(2);
    expect(
      zodViolations.filter((v) => v.file === "app/core/schemas/localReexport.schema.ts")
    ).toHaveLength(4);
    expect(zodViolations.filter((v) => v.file === "app/core/schemas/valid.schema.ts")).toEqual([]);
    // 1 runtime import (`import { z } from "zod"`) + 2 inline builders (`z.object`, `z.string`)
    expect(zodViolations.filter((v) => v.file === "app/core/api/httpClient.ts")).toHaveLength(3);
  });

  it("enforces FE_ARCH103 on app_entry and route_module importing httpClient (including Vite ?query/#hash and import-equals)", () => {
    const rootDir = createFixtureTree({
      "app/root.tsx": [
        `import { httpRequest } from "~/core/api/httpClient";`,
        `export default function Root() { void httpRequest; return null; }`,
      ].join("\n"),
      "app/routes/admin.team.tsx": [
        `import { httpRequest } from "~/core/api/httpClient?raw";`,
        `export async function loader() { return httpRequest("/api/team"); }`,
        `export default function Route() { return null; }`,
      ].join("\n"),
      "app/routes/admin.billing.tsx": [
        `import { httpRequest } from "../core/api/httpClient.ts#frag";`,
        `export async function loader() { return httpRequest("/api/billing"); }`,
        `export default function Route() { return null; }`,
      ].join("\n"),
      "app/routes/admin.viteRoot.tsx": [
        `import { httpRequest } from "/app/core/api/httpClient";`,
        `export async function loader() { return httpRequest("/api/root"); }`,
        `export default function Route() { return null; }`,
      ].join("\n"),
      "app/routes.ts": [
        `import httpClient = require("~/core/api/httpClient");`,
        `export default [httpClient];`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/root.tsx", "FE_ARCH103"],
      ["app/routes.ts", "FE_ARCH103"],
      ["app/routes/admin.billing.tsx", "FE_ARCH103"],
      ["app/routes/admin.team.tsx", "FE_ARCH103"],
      ["app/routes/admin.viteRoot.tsx", "FE_ARCH103"],
    ]);
  });

  it("enforces FE_ARCH201 and FE_ARCH202 in pure core layers", () => {
    const rootDir = createFixtureTree({
      "app/core/constants/index.ts": [
        `import React from "react";`,
        `import { authApi } from "../api/domainApis";`,
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `export const X = { React, authApi, TeamAdminView };`,
      ].join("\n"),
      "app/core/schemas/auth.schema.ts": [
        `import { useNavigate } from "react-router";`,
        `export const nav = useNavigate;`,
      ].join("\n"),
      "app/core/api/httpClient.ts": [
        `import { useEffect } from "react";`,
        `export const hook = useEffect;`,
      ].join("\n"),
      "app/core/api/auth.api.ts": [
        `import { redirect } from "@react-router/node";`,
        `export const go = redirect;`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.filter((v) => v.rule === "FE_ARCH201").map((v) => v.file)).toEqual([
      "app/core/api/auth.api.ts",
      "app/core/api/httpClient.ts",
      "app/core/constants/index.ts",
      "app/core/schemas/auth.schema.ts",
    ]);
    expect(result.violations.filter((v) => v.rule === "FE_ARCH202").map((v) => v.file)).toEqual([
      "app/core/constants/index.ts",
      "app/core/constants/index.ts",
    ]);
  });

  it("enforces FE_ARCH301 on core_schema cross-layer imports", () => {
    const rootDir = createFixtureTree({
      "app/core/schemas/team.schema.ts": [
        `import { authApi } from "../api/domainApis";`,
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `import Home from "../../routes/home";`,
        `export const refs = { authApi, TeamAdminView, Home };`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => v.rule)).toEqual([
      "FE_ARCH301",
      "FE_ARCH301",
      "FE_ARCH301",
    ]);
  });

  it("enforces FE_ARCH302 strictly on core_schema_barrel (re-exports from ./*.schema only)", () => {
    const rootDir = createFixtureTree({
      "app/core/schemas/index.ts": [
        `import { z } from "zod";`,
        `export * from "./auth.schema";`,
        `export * from "./notASchema";`,
        `export const InlineSchema = z.object({ id: z.string() });`,
        `export type InlineType = { id: string };`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    const barrelViolations = result.violations.filter((v) => v.rule === "FE_ARCH302");
    expect(barrelViolations).toHaveLength(4);
    expect(result.violations.some((v) => v.rule === "FE_ARCH102")).toBe(true);
  });

  it("enforces FE_ARCH401 on core_http_client and core_api cross-layer imports", () => {
    const rootDir = createFixtureTree({
      "app/core/api/httpClient.ts": [
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `export const x = TeamAdminView;`,
      ].join("\n"),
      "app/core/api/team.api.ts": [
        `import Home from "../../routes/home";`,
        `import { isEmail } from "~/domains/team/validators";`,
        `export const refs = { Home, isEmail };`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/core/api/httpClient.ts", "FE_ARCH401"],
      ["app/core/api/team.api.ts", "FE_ARCH401"],
      ["app/core/api/team.api.ts", "FE_ARCH401"],
    ]);
  });

  it("enforces FE_ARCH402 strictly on core_api_barrel (re-exports from ./*.api only)", () => {
    const rootDir = createFixtureTree({
      "app/core/api/domainApis.ts": [
        `export * from "./auth.api";`,
        `export * from "./httpClient";`,
        `export function inlineFetch() { return fetch("/api/bad"); }`,
      ].join("\n"),
      "app/core/api/index.ts": [`const local = 1;`, `export { local };`].join("\n"),
    });

    const result = scanTree(rootDir);
    const barrelViolations = result.violations.filter((v) => v.rule === "FE_ARCH402");
    expect(barrelViolations.filter((v) => v.file === "app/core/api/domainApis.ts")).toHaveLength(2);
    expect(barrelViolations.filter((v) => v.file === "app/core/api/index.ts")).toHaveLength(2);
    expect(result.violations.some((v) => v.rule === "FE_ARCH101")).toBe(true);
  });

  it("enforces FE_ARCH501 on core_i18n and core_support cross-layer and httpClient imports", () => {
    const rootDir = createFixtureTree({
      "app/core/i18n/LocaleContext.tsx": [
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `import { httpRequest } from "../api/httpClient";`,
        `export const x = { TeamAdminView, httpRequest };`,
      ].join("\n"),
      "app/core/auth/AuthContext.tsx": [
        `import Home from "../../routes/home";`,
        `import { httpRequest } from "~/core/api/httpClient";`,
        `export const y = { Home, httpRequest };`,
      ].join("\n"),
      "app/core/seo/buildMeta.ts": [
        `import { isEmail } from "~/domains/team/validators";`,
        `export const z = isEmail;`,
      ].join("\n"),
      "app/core/tenant/tenantHost.ts": [
        `import { httpRequest } from "../api/httpClient?raw";`,
        `export const t = httpRequest;`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/core/auth/AuthContext.tsx", "FE_ARCH501"],
      ["app/core/auth/AuthContext.tsx", "FE_ARCH501"],
      ["app/core/i18n/LocaleContext.tsx", "FE_ARCH501"],
      ["app/core/i18n/LocaleContext.tsx", "FE_ARCH501"],
      ["app/core/seo/buildMeta.ts", "FE_ARCH501"],
      ["app/core/tenant/tenantHost.ts", "FE_ARCH501"],
    ]);
  });

  it("enforces FE_ARCH501, FE_ARCH101, FE_ARCH102, and FE_ARCH002 on core_ui", () => {
    const oversizedCoreUi = Array.from({ length: 181 }, (_, i) => `const l${i} = ${i};`).join("\n");
    const rootDir = createFixtureTree({
      "app/core/ui/BadModal.tsx": [
        `import { z } from "zod";`,
        `import { httpRequest } from "../api/httpClient";`,
        `import { TeamAdminView } from "~/domains/team/TeamAdminView";`,
        `import Home from "../../routes/home";`,
        `export function BadModal() { void z; void httpRequest; void TeamAdminView; void Home; return fetch("/api/x"); }`,
      ].join("\n"),
      "app/core/ui/OversizedBanner.tsx": oversizedCoreUi,
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/core/ui/BadModal.tsx", "FE_ARCH102"],
      ["app/core/ui/BadModal.tsx", "FE_ARCH501"],
      ["app/core/ui/BadModal.tsx", "FE_ARCH501"],
      ["app/core/ui/BadModal.tsx", "FE_ARCH501"],
      ["app/core/ui/BadModal.tsx", "FE_ARCH101"],
      ["app/core/ui/OversizedBanner.tsx", "FE_ARCH002"],
    ]);
  });

  it("enforces FE_ARCH601 and FE_ARCH602 across domain_view, domain_component, and domain_helper", () => {
    const rootDir = createFixtureTree({
      "app/domains/team/TeamAdminView.tsx": [
        `import { httpRequest } from "~/core/api/httpClient";`,
        `import AdminTeamRoute from "~/routes/admin.team";`,
        `export function TeamAdminView() { void httpRequest; void AdminTeamRoute; return null; }`,
      ].join("\n"),
      "app/domains/team/components/MemberModal.tsx": [
        `import { httpRequest } from "../../../core/api/httpClient";`,
        `import HomeRoute from "../../../routes/home";`,
        `export function MemberModal() { void httpRequest; void HomeRoute; return null; }`,
      ].join("\n"),
      "app/domains/team/hooks/useTeamData.ts": [
        `export async function useTeamData() {`,
        `  const client = await import("../../../core/api/httpClient");`,
        `  const route = await import("~/routes/admin.team");`,
        `  return { client, route };`,
        `}`,
      ].join("\n"),
    });

    const result = scanTree(rootDir);
    expect(result.violations.map((v) => [v.file, v.rule])).toEqual([
      ["app/domains/team/TeamAdminView.tsx", "FE_ARCH601"],
      ["app/domains/team/TeamAdminView.tsx", "FE_ARCH602"],
      ["app/domains/team/components/MemberModal.tsx", "FE_ARCH601"],
      ["app/domains/team/components/MemberModal.tsx", "FE_ARCH602"],
      ["app/domains/team/hooks/useTeamData.ts", "FE_ARCH601"],
      ["app/domains/team/hooks/useTeamData.ts", "FE_ARCH602"],
    ]);
  });

  it("exposes scanFile() directly for targeted single-file verification", () => {
    const rootDir = createFixtureTree({});
    const absPath = writeFixtureFile(
      rootDir,
      "app/routes/checkout.tsx",
      `export async function loader() { return fetch("/api/checkout"); }\n`
    );

    const violations = scanFile(absPath, "app/routes/checkout.tsx");
    expect(violations).toHaveLength(1);
    expect(violations[0].rule).toBe("FE_ARCH101");
    expect(violations[0].role).toBe("route_module");
    expect(violations[0].line).toBe(1);
  });
});

describe("Frontend architecture scanner CLI and scope handling", () => {
  it("exits 0 on clean tree and prints summary count", () => {
    const rootDir = createFixtureTree({
      "app/routes/home.tsx": `export default function Home() { return null; }\n`,
    });

    const res = runScannerCli(["--root", rootDir]);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain("Scanned 1 file(s), found 0 violation(s).");
  });

  it("exits 1 when violations exist and supports repeatable --scope flags", () => {
    const rootDir = createFixtureTree({
      "app/routes/home.tsx": `export default function Home() { return null; }\n`,
      "app/routes/bad.tsx": `export async function loader() { return fetch("/api/bad"); }\n`,
      "app/core/constants/index.ts": `export const X = 1;\n`,
    });

    const scopedClean = runScannerCli([
      "--root",
      rootDir,
      "--scope",
      "app/routes/home.tsx",
      "--scope",
      "app/core/constants",
    ]);
    expect(scopedClean.status).toBe(0);
    expect(scopedClean.stdout).toContain("Scanned 2 file(s), found 0 violation(s).");

    const scopedViolating = runScannerCli(["--root", rootDir, "--scope", "app/routes"]);
    expect(scopedViolating.status).toBe(1);
    expect(scopedViolating.stdout).toContain("[FE_ARCH101]");
    expect(scopedViolating.stdout).toContain("Scanned 2 file(s), found 1 violation(s).");
  });

  it("fails closed with exit code 2 and stderr error on missing explicit --scope", () => {
    const rootDir = createFixtureTree({
      "app/routes/home.tsx": `export default function Home() { return null; }\n`,
    });

    expect(() => scanTree(rootDir, ["app/does-not-exist"])).toThrow(/Scope path does not exist/);

    const res = runScannerCli(["--root", rootDir, "--scope", "app/does-not-exist"]);
    expect(res.status).toBe(2);
    expect(res.stderr).toContain("app/does-not-exist");
  });
});

describe("Repository-wide frontend architecture gate", () => {
  it("passes the full app/ tree with zero architecture violations", () => {
    const result = scanTree(REPO_ROOT);
    const formattedViolations = result.violations.map(
      (v) => `${v.file}:${v.line} [${v.rule}] (${v.role}) ${v.message}`
    );

    expect(result.filesScanned).toBeGreaterThanOrEqual(65);
    expect(formattedViolations).toEqual([]);
  });
});

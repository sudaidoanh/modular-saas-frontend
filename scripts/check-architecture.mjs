import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export class MissingScopeError extends Error {
  constructor(scope, resolvedPath) {
    super(`Scope path does not exist: "${scope}" (resolved: ${resolvedPath})`);
    this.name = "MissingScopeError";
    this.code = "MISSING_SCOPE";
    this.scope = scope;
    this.resolvedPath = resolvedPath;
  }
}

const GLOBAL_FETCH_HOSTS = new Set(["window", "globalThis", "self", "global"]);

const ZOD_BUILDER_METHODS = new Set([
  "any",
  "array",
  "bigint",
  "boolean",
  "coerce",
  "custom",
  "date",
  "discriminatedUnion",
  "enum",
  "function",
  "instanceof",
  "intersection",
  "lazy",
  "literal",
  "map",
  "nan",
  "nativeEnum",
  "never",
  "null",
  "nullable",
  "number",
  "object",
  "optional",
  "pipeline",
  "preprocess",
  "promise",
  "record",
  "set",
  "strictObject",
  "string",
  "symbol",
  "tuple",
  "undefined",
  "union",
  "unknown",
  "void",
]);

const IGNORED_DIRS = new Set(["node_modules", ".git", "build", ".react-router"]);

/**
 * Ordered file-role registry for `app/**\/*.{ts,tsx}`.
 * Order matters: specific roles (e.g. barrels, httpClient, domain_view) match before broader patterns.
 */
const ROLE_DEFINITIONS = [
  {
    name: "app_entry",
    pattern: /^app\/(root\.tsx|routes\.ts)$/,
    maxLines: 120,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: null,
    forbidImportLayers: [],
    barrel: null,
  },
  {
    name: "route_module",
    pattern: /^app\/routes\/[^/]+\.tsx$/,
    maxLines: 120,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH103",
    forbidImportLayers: [],
    barrel: null,
  },
  {
    name: "core_constants",
    pattern: /^app\/core\/constants\/(index\.ts|[^/]+\.constants\.ts)$/,
    maxLines: 240,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH202", targets: ["domains", "core_api", "routes"] }],
    barrel: null,
  },
  {
    name: "core_schema_barrel",
    pattern: /^app\/core\/schemas\/index\.ts$/,
    maxLines: 60,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH301", targets: ["domains", "routes", "core_api"] }],
    barrel: {
      rule: "FE_ARCH302",
      allowedSpecifierPattern: /^\.\/[^/]+\.schema$/,
      expectedDescription: "./*.schema",
    },
  },
  {
    name: "core_schema",
    pattern: /^app\/core\/schemas\/[^/]+\.schema\.ts$/,
    maxLines: 220,
    forbidFetch: true,
    forbidZod: false,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH301", targets: ["domains", "routes", "core_api"] }],
    barrel: null,
  },
  {
    name: "core_http_client",
    pattern: /^app\/core\/api\/httpClient\.ts$/,
    maxLines: 180,
    forbidFetch: false,
    forbidZod: false,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH401", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_api_barrel",
    pattern: /^app\/core\/api\/(domainApis|index)\.ts$/,
    maxLines: 60,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH401", targets: ["domains", "routes"] }],
    barrel: {
      rule: "FE_ARCH402",
      allowedSpecifierPattern: /^\.\/[^/]+\.api$/,
      expectedDescription: "./*.api",
    },
  },
  {
    name: "core_api",
    pattern: /^app\/core\/api\/[^/]+\.api\.ts$/,
    maxLines: 200,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: true,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH401", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_i18n",
    pattern: /^app\/core\/i18n\/((types|en|vi)\.ts|(LocaleContext|LanguageSwitcher)\.tsx)$/,
    maxLines: null,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_support",
    pattern: /^app\/core\/(auth\/AuthContext\.tsx|seo\/buildMeta\.ts|tenant\/tenantHost\.ts)$/,
    maxLines: 180,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: null,
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "domain_view",
    pattern: /^app\/domains\/[a-z][a-z0-9_-]*\/(?:[A-Z][A-Za-z0-9]*)?View\.tsx$/,
    maxLines: 420,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH601",
    forbidImportLayers: [{ rule: "FE_ARCH602", targets: ["routes"] }],
    barrel: null,
  },
  {
    name: "domain_component",
    pattern: /^app\/domains\/[a-z][a-z0-9_-]*\/(?:components\/)?[A-Z][A-Za-z0-9]*\.tsx$/,
    maxLines: 320,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH601",
    forbidImportLayers: [{ rule: "FE_ARCH602", targets: ["routes"] }],
    barrel: null,
  },
  {
    name: "domain_helper",
    pattern:
      /^app\/domains\/[a-z][a-z0-9_-]*\/(validators\.ts|types\.ts|hooks\/use[A-Z][A-Za-z0-9]*\.ts)$/,
    maxLines: 200,
    forbidFetch: true,
    forbidZod: true,
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH601",
    forbidImportLayers: [{ rule: "FE_ARCH602", targets: ["routes"] }],
    barrel: null,
  },
];

const ROLE_BY_NAME = new Map(ROLE_DEFINITIONS.map((role) => [role.name, role]));

function normalizeRelPath(relPath) {
  return relPath.replace(/\\/g, "/").replace(/^(?:\.\/|\/)+/, "");
}

function stripKnownExtension(targetPath) {
  return targetPath.replace(/\.(?:tsx|ts|mts|cts|jsx|js|mjs|cjs)$/, "");
}

function countLines(sourceText) {
  if (sourceText.length === 0) {
    return 0;
  }
  const normalized = sourceText.replace(/\r\n/g, "\n");
  const trimmed = normalized.endsWith("\n") ? normalized.slice(0, -1) : normalized;
  return trimmed.split("\n").length;
}

function getLineNumber(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function unwrapParentheses(expr) {
  let current = expr;
  while (ts.isParenthesizedExpression(current)) {
    current = current.expression;
  }
  return current;
}

function resolveInternalTarget(relPath, specifier) {
  if (specifier.startsWith("~/")) {
    return stripKnownExtension(path.posix.normalize(`app/${specifier.slice(2)}`));
  }
  if (specifier === "app" || specifier.startsWith("app/")) {
    return stripKnownExtension(path.posix.normalize(specifier));
  }
  if (specifier.startsWith(".")) {
    const dir = path.posix.dirname(relPath);
    return stripKnownExtension(path.posix.normalize(path.posix.join(dir, specifier)));
  }
  return null;
}

function isZodPackage(specifier) {
  return specifier === "zod" || specifier.startsWith("zod/");
}

function isReactOrRouterPackage(specifier) {
  return (
    specifier === "react" ||
    specifier.startsWith("react/") ||
    specifier === "react-dom" ||
    specifier.startsWith("react-dom/") ||
    specifier === "react-router" ||
    specifier.startsWith("react-router/") ||
    specifier === "react-router-dom" ||
    specifier.startsWith("react-router-dom/") ||
    specifier.startsWith("@react-router/")
  );
}

function matchesLayerTarget(internalTarget, layerKey) {
  if (!internalTarget) {
    return false;
  }
  if (layerKey === "domains") {
    return internalTarget === "app/domains" || internalTarget.startsWith("app/domains/");
  }
  if (layerKey === "routes") {
    return internalTarget === "app/routes" || internalTarget.startsWith("app/routes/");
  }
  if (layerKey === "core_api") {
    return internalTarget === "app/core/api" || internalTarget.startsWith("app/core/api/");
  }
  return false;
}

function isHttpClientTarget(internalTarget) {
  return internalTarget === "app/core/api/httpClient";
}

function isGlobalFetchAccess(node) {
  if (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === "fetch" &&
    ts.isIdentifier(node.expression) &&
    GLOBAL_FETCH_HOSTS.has(node.expression.text)
  ) {
    return `${node.expression.text}.fetch`;
  }
  if (
    ts.isElementAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    GLOBAL_FETCH_HOSTS.has(node.expression.text) &&
    node.argumentExpression &&
    ts.isStringLiteralLike(node.argumentExpression) &&
    node.argumentExpression.text === "fetch"
  ) {
    return `${node.expression.text}["fetch"]`;
  }
  return null;
}

/**
 * Classify a repo-relative file path under `app/` into its strict frontend role.
 * Returns `null` if the path does not match any registered role.
 */
export function classifyFile(relPath) {
  const normalized = normalizeRelPath(relPath);
  for (const role of ROLE_DEFINITIONS) {
    if (role.pattern.test(normalized)) {
      return role.name;
    }
  }
  return null;
}

function checkModuleSpecifier(specifier, node, context) {
  const { relPath, roleDef, sourceFile, violations } = context;
  const line = getLineNumber(sourceFile, node);
  const internalTarget = resolveInternalTarget(relPath, specifier);

  if (roleDef.forbidZod && isZodPackage(specifier)) {
    violations.push({
      file: relPath,
      line,
      rule: "FE_ARCH102",
      role: roleDef.name,
      message: `Forbidden zod import "${specifier}" in role "${roleDef.name}". Schemas must live in app/core/schemas/*.schema.ts.`,
    });
  }

  if (roleDef.forbidReact && isReactOrRouterPackage(specifier)) {
    violations.push({
      file: relPath,
      line,
      rule: "FE_ARCH201",
      role: roleDef.name,
      message: `Forbidden React/React Router import "${specifier}" in pure core role "${roleDef.name}".`,
    });
  }

  if (roleDef.forbidHttpClientRule && isHttpClientTarget(internalTarget)) {
    violations.push({
      file: relPath,
      line,
      rule: roleDef.forbidHttpClientRule,
      role: roleDef.name,
      message: `Direct import of httpClient ("${specifier}") is forbidden in role "${roleDef.name}". Use domain API modules instead.`,
    });
  }

  for (const layerCheck of roleDef.forbidImportLayers) {
    const matched = layerCheck.targets.find((target) => matchesLayerTarget(internalTarget, target));
    if (matched) {
      violations.push({
        file: relPath,
        line,
        rule: layerCheck.rule,
        role: roleDef.name,
        message: `Forbidden cross-layer import "${specifier}" (resolves to "${internalTarget}") in role "${roleDef.name}".`,
      });
    }
  }
}

function describeStatementKind(statement) {
  if (ts.isVariableStatement(statement)) {
    return "VariableStatement";
  }
  return ts.SyntaxKind[statement.kind];
}

function checkBarrelStatements(sourceFile, context) {
  const { relPath, roleDef, violations } = context;
  const barrel = roleDef.barrel;
  if (!barrel) {
    return;
  }

  for (const statement of sourceFile.statements) {
    const line = getLineNumber(sourceFile, statement);
    if (!ts.isExportDeclaration(statement)) {
      violations.push({
        file: relPath,
        line,
        rule: barrel.rule,
        role: roleDef.name,
        message: `Barrel file "${relPath}" may only contain re-export statements from "${barrel.expectedDescription}"; found ${describeStatementKind(statement)}.`,
      });
      continue;
    }

    if (!statement.moduleSpecifier || !ts.isStringLiteralLike(statement.moduleSpecifier)) {
      violations.push({
        file: relPath,
        line,
        rule: barrel.rule,
        role: roleDef.name,
        message: `Barrel file "${relPath}" may only contain re-export statements from "${barrel.expectedDescription}" with a string module specifier.`,
      });
      continue;
    }

    const specifier = statement.moduleSpecifier.text;
    if (!barrel.allowedSpecifierPattern.test(specifier)) {
      violations.push({
        file: relPath,
        line,
        rule: barrel.rule,
        role: roleDef.name,
        message: `Barrel file "${relPath}" may only re-export from "${barrel.expectedDescription}", found "${specifier}".`,
      });
    }
  }
}

/**
 * Scan a single `.ts` / `.tsx` file against all applicable architecture rules.
 */
export function scanFile(filePath, relPath) {
  const normalizedRelPath = normalizeRelPath(relPath ?? path.relative(process.cwd(), filePath));
  const roleName = classifyFile(normalizedRelPath);

  if (!roleName) {
    return [
      {
        file: normalizedRelPath,
        line: 1,
        rule: "FE_ARCH001",
        role: "unclassified",
        message: `Unclassified file "${normalizedRelPath}". Every app/**/*.{ts,tsx} file must match a registered frontend file role.`,
      },
    ];
  }

  const roleDef = ROLE_BY_NAME.get(roleName);
  const sourceText = fs.readFileSync(filePath, "utf8");
  const violations = [];

  const lineCount = countLines(sourceText);
  if (roleDef.maxLines !== null && lineCount > roleDef.maxLines) {
    violations.push({
      file: normalizedRelPath,
      line: lineCount,
      rule: "FE_ARCH002",
      role: roleDef.name,
      message: `File has ${lineCount} lines, exceeding the max of ${roleDef.maxLines} lines for role "${roleDef.name}".`,
    });
  }

  const scriptKind = normalizedRelPath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );

  const context = {
    relPath: normalizedRelPath,
    roleDef,
    sourceFile,
    violations,
  };

  checkBarrelStatements(sourceFile, context);

  const reportedFetchAccessNodes = new Set();

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      checkModuleSpecifier(node.moduleSpecifier.text, node, context);
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      checkModuleSpecifier(node.moduleSpecifier.text, node, context);
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)
    ) {
      checkModuleSpecifier(node.argument.literal.text, node, context);
    } else if (ts.isCallExpression(node)) {
      // Dynamic import("...")
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const firstArg = node.arguments[0];
        if (firstArg && ts.isStringLiteralLike(firstArg)) {
          checkModuleSpecifier(firstArg.text, node, context);
        }
      }

      const callee = unwrapParentheses(node.expression);

      // CommonJS require("...")
      if (ts.isIdentifier(callee) && callee.text === "require") {
        const firstArg = node.arguments[0];
        if (firstArg && ts.isStringLiteralLike(firstArg)) {
          checkModuleSpecifier(firstArg.text, node, context);
        }
      }

      // Direct fetch(...) or global fetch(...) call
      if (roleDef.forbidFetch) {
        if (ts.isIdentifier(callee) && callee.text === "fetch") {
          violations.push({
            file: normalizedRelPath,
            line: getLineNumber(sourceFile, node),
            rule: "FE_ARCH101",
            role: roleDef.name,
            message: `Direct fetch() call is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
          });
        } else {
          const globalFetchLabel = isGlobalFetchAccess(callee);
          if (globalFetchLabel) {
            reportedFetchAccessNodes.add(callee);
            violations.push({
              file: normalizedRelPath,
              line: getLineNumber(sourceFile, node),
              rule: "FE_ARCH101",
              role: roleDef.name,
              message: `Direct ${globalFetchLabel}() call is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
            });
          }
        }
      }

      // Inline z.<builder>(...) schema construction
      if (roleDef.forbidZod && ts.isPropertyAccessExpression(callee)) {
        const receiver = unwrapParentheses(callee.expression);
        if (
          ts.isIdentifier(receiver) &&
          receiver.text === "z" &&
          ZOD_BUILDER_METHODS.has(callee.name.text)
        ) {
          violations.push({
            file: normalizedRelPath,
            line: getLineNumber(sourceFile, node),
            rule: "FE_ARCH102",
            role: roleDef.name,
            message: `Inline zod builder "z.${callee.name.text}()" is forbidden in role "${roleDef.name}". Define schemas in app/core/schemas/*.schema.ts.`,
          });
        } else if (
          ts.isPropertyAccessExpression(receiver) &&
          ts.isIdentifier(unwrapParentheses(receiver.expression)) &&
          unwrapParentheses(receiver.expression).text === "z" &&
          receiver.name.text === "coerce"
        ) {
          violations.push({
            file: normalizedRelPath,
            line: getLineNumber(sourceFile, node),
            rule: "FE_ARCH102",
            role: roleDef.name,
            message: `Inline zod builder "z.coerce.${callee.name.text}()" is forbidden in role "${roleDef.name}". Define schemas in app/core/schemas/*.schema.ts.`,
          });
        }
      }
    } else if (roleDef.forbidFetch && !reportedFetchAccessNodes.has(node)) {
      const globalFetchLabel = isGlobalFetchAccess(node);
      if (globalFetchLabel) {
        violations.push({
          file: normalizedRelPath,
          line: getLineNumber(sourceFile, node),
          rule: "FE_ARCH101",
          role: roleDef.name,
          message: `Direct reference to ${globalFetchLabel} is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  violations.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  return violations;
}

function isTsSourceFile(filePath) {
  return filePath.endsWith(".ts") || filePath.endsWith(".tsx");
}

function collectSourceFiles(targetPath, rootDir, collected) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    const relPath = normalizeRelPath(path.relative(rootDir, targetPath));
    if (isTsSourceFile(relPath) && relPath.startsWith("app/")) {
      collected.set(relPath, targetPath);
    }
    return;
  }

  if (!stat.isDirectory()) {
    return;
  }

  const entries = fs.readdirSync(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const childPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(childPath, rootDir, collected);
    } else if (entry.isFile()) {
      const relPath = normalizeRelPath(path.relative(rootDir, childPath));
      if (isTsSourceFile(relPath) && relPath.startsWith("app/")) {
        collected.set(relPath, childPath);
      }
    }
  }
}

/**
 * Scan all `app/**\/*.{ts,tsx}` files under `rootDir` (optionally restricted to `scopes`).
 * Throws `MissingScopeError` if `rootDir` or any scope path does not exist.
 */
export function scanTree(rootDir, scopes = []) {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(resolvedRoot)) {
    throw new MissingScopeError(rootDir, resolvedRoot);
  }

  const effectiveScopes = scopes && scopes.length > 0 ? scopes : ["app"];
  const collected = new Map();

  for (const scope of effectiveScopes) {
    const resolvedScope = path.resolve(resolvedRoot, scope);
    if (!fs.existsSync(resolvedScope)) {
      throw new MissingScopeError(scope, resolvedScope);
    }
    collectSourceFiles(resolvedScope, resolvedRoot, collected);
  }

  const sortedRelPaths = Array.from(collected.keys()).sort();
  const violations = [];

  for (const relPath of sortedRelPaths) {
    const filePath = collected.get(relPath);
    violations.push(...scanFile(filePath, relPath));
  }

  return {
    filesScanned: sortedRelPaths.length,
    violations,
  };
}

function parseCliArgs(argv) {
  let rootDir = process.cwd();
  const scopes = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --root");
      }
      rootDir = next;
      i += 1;
    } else if (arg.startsWith("--root=")) {
      rootDir = arg.slice("--root=".length);
      if (!rootDir) {
        throw new Error("Missing value for --root");
      }
    } else if (arg === "--scope") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --scope");
      }
      scopes.push(next);
      i += 1;
    } else if (arg.startsWith("--scope=")) {
      const value = arg.slice("--scope=".length);
      if (!value) {
        throw new Error("Missing value for --scope");
      }
      scopes.push(value);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  return { rootDir, scopes };
}

function runCli(argv) {
  try {
    const { rootDir, scopes } = parseCliArgs(argv);
    const result = scanTree(rootDir, scopes);

    for (const violation of result.violations) {
      process.stdout.write(
        `${violation.file}:${violation.line} [${violation.rule}] (${violation.role}) ${violation.message}\n`
      );
    }
    process.stdout.write(
      `Scanned ${result.filesScanned} file(s), found ${result.violations.length} violation(s).\n`
    );

    process.exitCode = result.violations.length > 0 ? 1 : 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 2;
  }
}

function isDirectExecution() {
  if (!process.argv[1]) {
    return false;
  }
  const currentFile = path.resolve(fileURLToPath(import.meta.url));
  const entryFile = path.resolve(process.argv[1]);
  return process.platform === "win32"
    ? currentFile.toLowerCase() === entryFile.toLowerCase()
    : currentFile === entryFile;
}

if (isDirectExecution()) {
  runCli(process.argv.slice(2));
}

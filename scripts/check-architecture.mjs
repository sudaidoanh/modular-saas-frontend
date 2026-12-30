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
    zodPolicy: "forbid",
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH103",
    forbidImportLayers: [],
    barrel: null,
  },
  {
    name: "route_module",
    pattern: /^app\/routes\/[^/]+\.tsx$/,
    maxLines: 120,
    forbidFetch: true,
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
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
    zodPolicy: "schema_only",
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
    zodPolicy: "type_only",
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
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH501",
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_theme",
    pattern: /^app\/core\/theme\/[^/]+\.ts$/,
    maxLines: 120,
    forbidFetch: true,
    zodPolicy: "forbid",
    forbidReact: true,
    forbidHttpClientRule: "FE_ARCH501",
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes", "core_api"] }],
    barrel: null,
  },
  {
    name: "core_support",
    pattern: /^app\/core\/(auth\/AuthContext\.tsx|seo\/buildMeta\.ts|tenant\/tenantHost\.ts)$/,
    maxLines: 180,
    forbidFetch: true,
    zodPolicy: "forbid",
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH501",
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_realtime",
    pattern: /^app\/core\/realtime\/[^/]+\.ts$/,
    maxLines: 180,
    forbidFetch: true,
    zodPolicy: "forbid",
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH501",
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "core_ui",
    pattern: /^app\/core\/ui\/[^/]+\.tsx$/,
    maxLines: 180,
    forbidFetch: true,
    zodPolicy: "forbid",
    forbidReact: false,
    forbidHttpClientRule: "FE_ARCH501",
    forbidImportLayers: [{ rule: "FE_ARCH501", targets: ["domains", "routes"] }],
    barrel: null,
  },
  {
    name: "domain_view",
    pattern: /^app\/domains\/[a-z][a-z0-9_-]*\/(?:[A-Z][A-Za-z0-9]*)?View\.tsx$/,
    maxLines: 420,
    forbidFetch: true,
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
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
    zodPolicy: "forbid",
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

function unwrapExpression(expr) {
  let current = expr;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isNonNullExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isTypeAssertionExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function resolveInternalTarget(relPath, specifier) {
  const cleanSpecifier = specifier.replace(/[?#].*$/, "");
  if (cleanSpecifier.startsWith("~/")) {
    return stripKnownExtension(path.posix.normalize(`app/${cleanSpecifier.slice(2)}`));
  }
  if (cleanSpecifier === "/app" || cleanSpecifier.startsWith("/app/")) {
    return stripKnownExtension(path.posix.normalize(cleanSpecifier.slice(1)));
  }
  if (cleanSpecifier === "app" || cleanSpecifier.startsWith("app/")) {
    return stripKnownExtension(path.posix.normalize(cleanSpecifier));
  }
  if (cleanSpecifier.startsWith(".")) {
    const dir = path.posix.dirname(relPath);
    return stripKnownExtension(path.posix.normalize(path.posix.join(dir, cleanSpecifier)));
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

function getGlobalHostLabel(expr) {
  const unwrapped = unwrapExpression(expr);
  if (ts.isIdentifier(unwrapped) && GLOBAL_FETCH_HOSTS.has(unwrapped.text)) {
    return unwrapped.text;
  }
  if (ts.isPropertyAccessExpression(unwrapped) && GLOBAL_FETCH_HOSTS.has(unwrapped.name.text)) {
    const baseLabel = getGlobalHostLabel(unwrapped.expression);
    if (baseLabel) {
      return `${baseLabel}.${unwrapped.name.text}`;
    }
  }
  if (ts.isElementAccessExpression(unwrapped) && unwrapped.argumentExpression) {
    const arg = unwrapExpression(unwrapped.argumentExpression);
    if (ts.isStringLiteralLike(arg) && GLOBAL_FETCH_HOSTS.has(arg.text)) {
      const baseLabel = getGlobalHostLabel(unwrapped.expression);
      if (baseLabel) {
        return `${baseLabel}["${arg.text}"]`;
      }
    }
  }
  return null;
}

function isGlobalHostExpr(expr) {
  return getGlobalHostLabel(expr) !== null;
}

function isGlobalFetchAccess(node) {
  if (ts.isPropertyAccessExpression(node) && node.name.text === "fetch") {
    const hostLabel = getGlobalHostLabel(node.expression);
    if (hostLabel) {
      return `${hostLabel}.fetch`;
    }
  }
  if (ts.isElementAccessExpression(node) && node.argumentExpression) {
    const arg = unwrapExpression(node.argumentExpression);
    if (ts.isStringLiteralLike(arg) && arg.text === "fetch") {
      const hostLabel = getGlobalHostLabel(node.expression);
      if (hostLabel) {
        return `${hostLabel}["fetch"]`;
      }
    }
  }
  return null;
}

function getPropertyNameText(nameNode) {
  if (ts.isIdentifier(nameNode) || ts.isStringLiteralLike(nameNode)) {
    return nameNode.text;
  }
  if (ts.isComputedPropertyName(nameNode)) {
    const expr = unwrapExpression(nameNode.expression);
    if (ts.isStringLiteralLike(expr)) {
      return expr.text;
    }
  }
  return null;
}

function findFetchInObjectBindingPattern(pattern, hostLabel) {
  for (const el of pattern.elements) {
    if (!ts.isBindingElement(el)) {
      continue;
    }
    const propName = el.propertyName
      ? getPropertyNameText(el.propertyName)
      : ts.isIdentifier(el.name)
        ? el.name.text
        : null;
    if (propName === "fetch") {
      return hostLabel;
    }
    if (propName && GLOBAL_FETCH_HOSTS.has(propName) && ts.isObjectBindingPattern(el.name)) {
      const nested = findFetchInObjectBindingPattern(el.name, `${hostLabel}.${propName}`);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

function findFetchInObjectLiteralPattern(objLiteral, hostLabel) {
  for (const prop of objLiteral.properties) {
    if (ts.isShorthandPropertyAssignment(prop)) {
      if (getPropertyNameText(prop.name) === "fetch") {
        return hostLabel;
      }
    } else if (ts.isPropertyAssignment(prop)) {
      const propName = getPropertyNameText(prop.name);
      if (propName === "fetch") {
        return hostLabel;
      }
      if (propName && GLOBAL_FETCH_HOSTS.has(propName)) {
        let nestedTarget = unwrapExpression(prop.initializer);
        if (
          ts.isBinaryExpression(nestedTarget) &&
          nestedTarget.operatorToken.kind === ts.SyntaxKind.EqualsToken
        ) {
          nestedTarget = unwrapExpression(nestedTarget.left);
        }
        if (ts.isObjectLiteralExpression(nestedTarget)) {
          const nested = findFetchInObjectLiteralPattern(nestedTarget, `${hostLabel}.${propName}`);
          if (nested) {
            return nested;
          }
        }
      }
    }
  }
  return null;
}

function findGlobalFetchDestructuringHost(node) {
  if (
    (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) &&
    ts.isObjectBindingPattern(node.name) &&
    node.initializer
  ) {
    if (isGlobalHostExpr(node.initializer)) {
      const hostLabel = getGlobalHostLabel(node.initializer);
      const matched = findFetchInObjectBindingPattern(node.name, hostLabel);
      if (matched) {
        return matched;
      }
    }
  }

  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
    const left = unwrapExpression(node.left);
    if (ts.isObjectLiteralExpression(left) && isGlobalHostExpr(node.right)) {
      const hostLabel = getGlobalHostLabel(node.right);
      const matched = findFetchInObjectLiteralPattern(left, hostLabel);
      if (matched) {
        return matched;
      }
    }
  }

  return null;
}

function collectBindingIdentifiers(bindingName, targetSet) {
  if (ts.isIdentifier(bindingName)) {
    targetSet.add(bindingName.text);
    return;
  }
  if (ts.isObjectBindingPattern(bindingName) || ts.isArrayBindingPattern(bindingName)) {
    for (const element of bindingName.elements) {
      if (ts.isBindingElement(element)) {
        collectBindingIdentifiers(element.name, targetSet);
      }
    }
  }
}

function collectHoistedVarBindings(container, targetSet) {
  function walk(node) {
    if (ts.isVariableStatement(node)) {
      const flags = node.declarationList.flags;
      const isBlockScoped = Boolean(flags & (ts.NodeFlags.Let | ts.NodeFlags.Const));
      if (!isBlockScoped) {
        for (const decl of node.declarationList.declarations) {
          collectBindingIdentifiers(decl.name, targetSet);
        }
      }
    }
    if (ts.isFunctionLike(node) && node !== container) {
      return;
    }
    ts.forEachChild(node, walk);
  }
  ts.forEachChild(container, walk);
}

function collectStatementListBindings(statements, targetSet) {
  for (const stmt of statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        collectBindingIdentifiers(decl.name, targetSet);
      }
    } else if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      targetSet.add(stmt.name.text);
    } else if (ts.isClassDeclaration(stmt) && stmt.name) {
      targetSet.add(stmt.name.text);
    } else if (ts.isEnumDeclaration(stmt)) {
      targetSet.add(stmt.name.text);
    } else if (ts.isImportDeclaration(stmt) && stmt.importClause) {
      if (stmt.importClause.isTypeOnly) {
        continue;
      }
      if (stmt.importClause.name) {
        targetSet.add(stmt.importClause.name.text);
      }
      const named = stmt.importClause.namedBindings;
      if (named) {
        if (ts.isNamespaceImport(named)) {
          targetSet.add(named.name.text);
        } else if (ts.isNamedImports(named)) {
          for (const spec of named.elements) {
            if (!spec.isTypeOnly) {
              targetSet.add(spec.name.text);
            }
          }
        }
      }
    } else if (ts.isImportEqualsDeclaration(stmt)) {
      if (!stmt.isTypeOnly) {
        targetSet.add(stmt.name.text);
      }
    }
  }
}

function createScopeForNode(node) {
  if (ts.isSourceFile(node)) {
    const scope = new Set();
    collectStatementListBindings(node.statements, scope);
    collectHoistedVarBindings(node, scope);
    return scope;
  }
  if (ts.isBlock(node) || ts.isModuleBlock(node)) {
    const scope = new Set();
    collectStatementListBindings(node.statements, scope);
    return scope;
  }
  if (ts.isCaseClause(node) || ts.isDefaultClause(node)) {
    const scope = new Set();
    collectStatementListBindings(node.statements, scope);
    return scope;
  }
  if (ts.isFunctionLike(node)) {
    const scope = new Set();
    for (const param of node.parameters) {
      collectBindingIdentifiers(param.name, scope);
    }
    if ((ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node)) && node.name) {
      scope.add(node.name.text);
    }
    if (node.body) {
      collectHoistedVarBindings(node.body, scope);
    }
    return scope;
  }
  if (ts.isCatchClause(node)) {
    const scope = new Set();
    if (node.variableDeclaration) {
      collectBindingIdentifiers(node.variableDeclaration.name, scope);
    }
    return scope;
  }
  if (ts.isForStatement(node) || ts.isForInStatement(node) || ts.isForOfStatement(node)) {
    const scope = new Set();
    if (node.initializer && ts.isVariableDeclarationList(node.initializer)) {
      for (const decl of node.initializer.declarations) {
        collectBindingIdentifiers(decl.name, scope);
      }
    }
    return scope;
  }
  return null;
}

function isShadowed(identifierName, scopeStack) {
  for (let i = scopeStack.length - 1; i >= 0; i -= 1) {
    if (scopeStack[i].has(identifierName)) {
      return true;
    }
  }
  return false;
}

function isInTypePosition(node) {
  let current = node.parent;
  while (current) {
    if (
      ts.isTypeNode(current) ||
      ts.isInterfaceDeclaration(current) ||
      ts.isTypeAliasDeclaration(current) ||
      ts.isTypeParameterDeclaration(current) ||
      ts.isPropertySignature(current) ||
      ts.isMethodSignature(current) ||
      ts.isIndexSignatureDeclaration(current) ||
      ts.isCallSignatureDeclaration(current) ||
      ts.isConstructSignatureDeclaration(current)
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function isAssignmentTargetObjectLiteral(objLiteral) {
  let current = objLiteral;
  while (current.parent) {
    const parent = current.parent;
    if (ts.isParenthesizedExpression(parent)) {
      current = parent;
      continue;
    }
    if (
      ts.isBinaryExpression(parent) &&
      parent.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      parent.left === current
    ) {
      return true;
    }
    if (
      (ts.isForInStatement(parent) || ts.isForOfStatement(parent)) &&
      parent.initializer === current
    ) {
      return true;
    }
    if (ts.isPropertyAssignment(parent) && parent.initializer === current) {
      current = parent.parent;
      continue;
    }
    if (ts.isArrayLiteralExpression(parent)) {
      current = parent;
      continue;
    }
    return false;
  }
  return false;
}

function isFreeValueIdentifier(node) {
  if (!ts.isIdentifier(node)) {
    return false;
  }
  if (isInTypePosition(node)) {
    return false;
  }
  const parent = node.parent;
  if (!parent) {
    return false;
  }

  if (ts.isShorthandPropertyAssignment(parent) && parent.name === node) {
    const objLiteral = parent.parent;
    if (ts.isObjectLiteralExpression(objLiteral) && isAssignmentTargetObjectLiteral(objLiteral)) {
      return false;
    }
    return true;
  }

  if (
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isQualifiedName(parent) && parent.right === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    (ts.isMethodDeclaration(parent) && parent.name === node) ||
    (ts.isPropertyDeclaration(parent) && parent.name === node) ||
    (ts.isGetAccessorDeclaration(parent) && parent.name === node) ||
    (ts.isSetAccessorDeclaration(parent) && parent.name === node) ||
    (ts.isEnumMember(parent) && parent.name === node) ||
    (ts.isJsxAttribute(parent) && parent.name === node) ||
    (ts.isJsxOpeningElement(parent) && parent.tagName === node) ||
    (ts.isJsxClosingElement(parent) && parent.tagName === node) ||
    (ts.isJsxSelfClosingElement(parent) && parent.tagName === node) ||
    (ts.isVariableDeclaration(parent) && parent.name === node) ||
    (ts.isParameter(parent) && parent.name === node) ||
    (ts.isBindingElement(parent) && (parent.name === node || parent.propertyName === node)) ||
    (ts.isFunctionDeclaration(parent) && parent.name === node) ||
    (ts.isFunctionExpression(parent) && parent.name === node) ||
    (ts.isClassDeclaration(parent) && parent.name === node) ||
    (ts.isClassExpression(parent) && parent.name === node) ||
    (ts.isEnumDeclaration(parent) && parent.name === node) ||
    (ts.isModuleDeclaration(parent) && parent.name === node) ||
    (ts.isImportClause(parent) && parent.name === node) ||
    (ts.isNamespaceImport(parent) && parent.name === node) ||
    (ts.isImportSpecifier(parent) && (parent.name === node || parent.propertyName === node)) ||
    (ts.isImportEqualsDeclaration(parent) && parent.name === node) ||
    (ts.isExportSpecifier(parent) && (parent.name === node || parent.propertyName === node)) ||
    (ts.isNamespaceExport(parent) && parent.name === node) ||
    (ts.isLabeledStatement(parent) && parent.label === node) ||
    (ts.isBreakOrContinueStatement(parent) && parent.label === node)
  ) {
    return false;
  }

  return true;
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

function isTypeOnlyImportDeclaration(node) {
  const clause = node.importClause;
  if (!clause) {
    return false;
  }
  if (clause.isTypeOnly) {
    return true;
  }
  if (clause.name) {
    return false;
  }
  const named = clause.namedBindings;
  if (!named) {
    return false;
  }
  if (ts.isNamespaceImport(named)) {
    return false;
  }
  if (ts.isNamedImports(named)) {
    return named.elements.length > 0 && named.elements.every((spec) => spec.isTypeOnly);
  }
  return false;
}

function hasExportModifier(node) {
  return Boolean(
    ts.canHaveModifiers(node) &&
    ts.getModifiers(node)?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function isZodExposureExpr(expr, zodBindings) {
  const unwrapped = unwrapExpression(expr);
  if (ts.isIdentifier(unwrapped)) {
    return zodBindings.has(unwrapped.text);
  }
  if (ts.isPropertyAccessExpression(unwrapped) || ts.isElementAccessExpression(unwrapped)) {
    return isZodExposureExpr(unwrapped.expression, zodBindings);
  }
  if (ts.isObjectLiteralExpression(unwrapped)) {
    return unwrapped.properties.some((prop) => {
      if (ts.isShorthandPropertyAssignment(prop)) {
        return zodBindings.has(prop.name.text);
      }
      if (ts.isPropertyAssignment(prop)) {
        return isZodExposureExpr(prop.initializer, zodBindings);
      }
      if (ts.isSpreadAssignment(prop)) {
        return isZodExposureExpr(prop.expression, zodBindings);
      }
      return false;
    });
  }
  if (ts.isArrayLiteralExpression(unwrapped)) {
    return unwrapped.elements.some((el) => {
      if (ts.isSpreadElement(el)) {
        return isZodExposureExpr(el.expression, zodBindings);
      }
      return isZodExposureExpr(el, zodBindings);
    });
  }
  if (ts.isConditionalExpression(unwrapped)) {
    return (
      isZodExposureExpr(unwrapped.whenTrue, zodBindings) ||
      isZodExposureExpr(unwrapped.whenFalse, zodBindings)
    );
  }
  if (ts.isBinaryExpression(unwrapped)) {
    return (
      isZodExposureExpr(unwrapped.left, zodBindings) ||
      isZodExposureExpr(unwrapped.right, zodBindings)
    );
  }
  return false;
}

function isZodModuleCallExpr(expr) {
  const unwrapped = unwrapExpression(expr);
  if (!ts.isCallExpression(unwrapped)) {
    return false;
  }
  const firstArg = unwrapped.arguments[0];
  if (!firstArg || !ts.isStringLiteralLike(firstArg) || !isZodPackage(firstArg.text)) {
    return false;
  }
  if (unwrapped.expression.kind === ts.SyntaxKind.ImportKeyword) {
    return true;
  }
  const callee = unwrapExpression(unwrapped.expression);
  return ts.isIdentifier(callee) && callee.text === "require";
}

function checkCoreSchemaZodReexports(sourceFile, context) {
  const { relPath, roleDef, violations } = context;
  if (roleDef.zodPolicy !== "schema_only") {
    return;
  }

  const zodBindings = new Set();

  for (const stmt of sourceFile.statements) {
    if (
      ts.isImportDeclaration(stmt) &&
      ts.isStringLiteralLike(stmt.moduleSpecifier) &&
      isZodPackage(stmt.moduleSpecifier.text) &&
      stmt.importClause
    ) {
      if (stmt.importClause.name) {
        zodBindings.add(stmt.importClause.name.text);
      }
      const named = stmt.importClause.namedBindings;
      if (named) {
        if (ts.isNamespaceImport(named)) {
          zodBindings.add(named.name.text);
        } else if (ts.isNamedImports(named)) {
          for (const spec of named.elements) {
            zodBindings.add(spec.name.text);
          }
        }
      }
    } else if (
      ts.isImportEqualsDeclaration(stmt) &&
      ts.isExternalModuleReference(stmt.moduleReference)
    ) {
      const refExpr = unwrapExpression(stmt.moduleReference.expression);
      if (ts.isStringLiteralLike(refExpr) && isZodPackage(refExpr.text)) {
        zodBindings.add(stmt.name.text);
      }
    }
  }

  // Collect local variable aliases of zod bindings (handles declaration order before export check)
  let changed = true;
  while (changed) {
    changed = false;
    for (const stmt of sourceFile.statements) {
      if (!ts.isVariableStatement(stmt)) {
        continue;
      }
      for (const decl of stmt.declarationList.declarations) {
        if (
          decl.initializer &&
          (isZodExposureExpr(decl.initializer, zodBindings) ||
            isZodModuleCallExpr(decl.initializer))
        ) {
          const beforeSize = zodBindings.size;
          collectBindingIdentifiers(decl.name, zodBindings);
          if (zodBindings.size > beforeSize) {
            changed = true;
          }
        }
      }
    }
  }

  if (zodBindings.size === 0) {
    return;
  }

  for (const stmt of sourceFile.statements) {
    if (ts.isVariableStatement(stmt) && hasExportModifier(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (
          decl.initializer &&
          (isZodExposureExpr(decl.initializer, zodBindings) ||
            isZodModuleCallExpr(decl.initializer))
        ) {
          violations.push({
            file: relPath,
            line: getLineNumber(sourceFile, decl),
            rule: "FE_ARCH102",
            role: roleDef.name,
            message: `Re-exporting a local zod binding is forbidden in role "${roleDef.name}". Export domain schemas and inferred types instead.`,
          });
        }
      }
    } else if (
      ts.isExportDeclaration(stmt) &&
      !stmt.moduleSpecifier &&
      stmt.exportClause &&
      ts.isNamedExports(stmt.exportClause)
    ) {
      for (const spec of stmt.exportClause.elements) {
        const localName = (spec.propertyName ?? spec.name).text;
        if (zodBindings.has(localName)) {
          violations.push({
            file: relPath,
            line: getLineNumber(sourceFile, spec),
            rule: "FE_ARCH102",
            role: roleDef.name,
            message: `Re-exporting local zod import "${localName}" is forbidden in role "${roleDef.name}". Export domain schemas and inferred types instead.`,
          });
        }
      }
    } else if (ts.isExportAssignment(stmt)) {
      if (isZodExposureExpr(stmt.expression, zodBindings) || isZodModuleCallExpr(stmt.expression)) {
        violations.push({
          file: relPath,
          line: getLineNumber(sourceFile, stmt),
          rule: "FE_ARCH102",
          role: roleDef.name,
          message: `Default-exporting a local zod binding is forbidden in role "${roleDef.name}". Export domain schemas and inferred types instead.`,
        });
      }
    }
  }
}

function checkModuleSpecifier(specifier, node, context, options = {}) {
  const { relPath, roleDef, sourceFile, violations } = context;
  const { isTypeOnly = false, isExport = false } = options;
  const line = getLineNumber(sourceFile, node);
  const internalTarget = resolveInternalTarget(relPath, specifier);

  if (isZodPackage(specifier)) {
    if (roleDef.zodPolicy === "forbid") {
      violations.push({
        file: relPath,
        line,
        rule: "FE_ARCH102",
        role: roleDef.name,
        message: `Forbidden zod import "${specifier}" in role "${roleDef.name}". Schemas must live in app/core/schemas/*.schema.ts.`,
      });
    } else if (roleDef.zodPolicy === "type_only") {
      if (isExport) {
        violations.push({
          file: relPath,
          line,
          rule: "FE_ARCH102",
          role: roleDef.name,
          message: `Re-exporting zod ("${specifier}") is forbidden in role "${roleDef.name}".`,
        });
      } else if (!isTypeOnly) {
        violations.push({
          file: relPath,
          line,
          rule: "FE_ARCH102",
          role: roleDef.name,
          message: `Runtime zod import "${specifier}" is forbidden in role "${roleDef.name}". Use type-only "import type { z } from \\"zod\\"".`,
        });
      }
    } else if (roleDef.zodPolicy === "schema_only" && isExport) {
      violations.push({
        file: relPath,
        line,
        rule: "FE_ARCH102",
        role: roleDef.name,
        message: `Re-exporting zod ("${specifier}") is forbidden in role "${roleDef.name}". Export domain schemas and inferred types instead.`,
      });
    }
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
  checkCoreSchemaZodReexports(sourceFile, context);

  const reportedFetchNodes = new Set();
  const scopeStack = [];

  function visit(node) {
    const newScope = createScopeForNode(node);
    if (newScope) {
      scopeStack.push(newScope);
    }

    try {
      if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
        checkModuleSpecifier(node.moduleSpecifier.text, node, context, {
          isTypeOnly: isTypeOnlyImportDeclaration(node),
        });
      } else if (
        ts.isImportEqualsDeclaration(node) &&
        ts.isExternalModuleReference(node.moduleReference)
      ) {
        const refExpr = unwrapExpression(node.moduleReference.expression);
        if (ts.isStringLiteralLike(refExpr)) {
          checkModuleSpecifier(refExpr.text, node, context, {
            isTypeOnly: Boolean(node.isTypeOnly),
          });
        }
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteralLike(node.moduleSpecifier)
      ) {
        checkModuleSpecifier(node.moduleSpecifier.text, node, context, {
          isExport: true,
          isTypeOnly: Boolean(node.isTypeOnly),
        });
      } else if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteralLike(node.argument.literal)
      ) {
        checkModuleSpecifier(node.argument.literal.text, node, context, {
          isTypeOnly: true,
        });
      } else if (ts.isCallExpression(node)) {
        // Dynamic import("...")
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          const firstArg = node.arguments[0];
          if (firstArg && ts.isStringLiteralLike(firstArg)) {
            checkModuleSpecifier(firstArg.text, node, context);
          }
        }

        const callee = unwrapExpression(node.expression);

        // CommonJS require("...")
        if (ts.isIdentifier(callee) && callee.text === "require") {
          const firstArg = node.arguments[0];
          if (firstArg && ts.isStringLiteralLike(firstArg)) {
            checkModuleSpecifier(firstArg.text, node, context);
          }
        }

        // Direct fetch(...) or global fetch(...) call
        if (roleDef.forbidFetch) {
          if (
            ts.isIdentifier(callee) &&
            callee.text === "fetch" &&
            !isShadowed("fetch", scopeStack)
          ) {
            reportedFetchNodes.add(callee);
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
              reportedFetchNodes.add(callee);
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
        if (roleDef.zodPolicy !== "schema_only" && ts.isPropertyAccessExpression(callee)) {
          const receiver = unwrapExpression(callee.expression);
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
            ts.isIdentifier(unwrapExpression(receiver.expression)) &&
            unwrapExpression(receiver.expression).text === "z" &&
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
      } else if (roleDef.forbidFetch && !reportedFetchNodes.has(node)) {
        const globalFetchLabel = isGlobalFetchAccess(node);
        if (globalFetchLabel) {
          violations.push({
            file: normalizedRelPath,
            line: getLineNumber(sourceFile, node),
            rule: "FE_ARCH101",
            role: roleDef.name,
            message: `Direct reference to ${globalFetchLabel} is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
          });
        } else {
          const destructuredHost = findGlobalFetchDestructuringHost(node);
          if (destructuredHost) {
            violations.push({
              file: normalizedRelPath,
              line: getLineNumber(sourceFile, node),
              rule: "FE_ARCH101",
              role: roleDef.name,
              message: `Destructuring fetch from ${destructuredHost} is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
            });
          } else if (
            ts.isIdentifier(node) &&
            node.text === "fetch" &&
            isFreeValueIdentifier(node) &&
            !isShadowed("fetch", scopeStack)
          ) {
            violations.push({
              file: normalizedRelPath,
              line: getLineNumber(sourceFile, node),
              rule: "FE_ARCH101",
              role: roleDef.name,
              message: `Direct reference to global fetch is forbidden in role "${roleDef.name}". Route HTTP calls through app/core/api/httpClient.ts.`,
            });
          }
        }
      }

      ts.forEachChild(node, visit);
    } finally {
      if (newScope) {
        scopeStack.pop();
      }
    }
  }

  visit(sourceFile);

  violations.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  return violations;
}

const SOURCE_MODULE_EXTENSION_PATTERN = /\.(?:tsx|ts|mts|cts|jsx|js|mjs|cjs)$/;

function isTsSourceFile(filePath) {
  return SOURCE_MODULE_EXTENSION_PATTERN.test(filePath);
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

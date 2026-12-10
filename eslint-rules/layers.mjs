// 0007 L3 layer rules for api/src and bot/src (the TS equivalent of import-linter contracts).
// Layout: api/src/<module>/{presentation,application,domain,infrastructure}/..., where <module> is a
// feature folder or `shared`; `<feature>/<feature>.module.ts` is the Nest module file; api/src/*.ts
// (main.ts, app.module.ts) is the composition root and may import anything.
// bot/src has no feature folders: its four layers sit directly under bot/src/ and count as one
// module `bot`; bot/src/*.ts (index.ts, bot.ts) is its composition root.
//
// Rules:
//   domain          imports only domain files (any module), Node builtins and @malakapro/shared
//   infrastructure  does not import application or presentation
//   application     does not import presentation
//   shared          imports no feature module
//   feature         imports another feature only through its domain or its module file
//   features        never import the root (app.module.ts, main.ts, bot.ts, index.ts)
//   every file under a module is in one of the four layers (or is a module file)
import { builtinModules } from "node:module";
import { dirname, resolve } from "node:path";

const LAYERS = new Set(["presentation", "application", "domain", "infrastructure"]);
const BUILTIN = new Set(builtinModules);

/** {module, layer} of a file (or extensionless specifier target) under api/src or bot/src, else null. */
function locate(absPath) {
  const norm = absPath.replace(/\\/g, "/");
  const api = norm.indexOf("/api/src/");
  if (api >= 0) {
    const parts = norm.slice(api + "/api/src/".length).split("/");
    if (parts.length === 1) return { module: "root", layer: "root" };
    const module = parts[0];
    if (parts.length === 2 && /\.module(\.ts)?$/.test(parts[1])) return { module, layer: "module" };
    return { module, layer: LAYERS.has(parts[1]) ? parts[1] : "unknown" };
  }
  const bot = norm.indexOf("/bot/src/");
  if (bot >= 0) {
    const parts = norm.slice(bot + "/bot/src/".length).split("/");
    if (parts.length === 1) return { module: "root", layer: "root" };
    return { module: "bot", layer: LAYERS.has(parts[0]) ? parts[0] : "unknown" };
  }
  return null;
}

// Pure packages a domain file may import: Node builtins and the shared contract package
// (types, enums, zod schemas that API and webapp both use). No framework or database package.
const DOMAIN_PACKAGES = new Set(["@malakapro/shared"]);
const isBuiltin = (source) =>
  source.startsWith("node:") || BUILTIN.has(source) || DOMAIN_PACKAGES.has(source);

const rule = {
  meta: {
    type: "problem",
    docs: { description: "Enforce the 0007 L3 layer and module import rules in api/src" },
    schema: [],
    messages: {
      layout:
        "{{file}} is not in a layer folder (presentation, application, domain or infrastructure)",
      domainPure:
        "domain must not import the package '{{source}}' (only domain files and builtins)",
      domainOnlyDomain: "domain must not import {{layer}} code ('{{source}}')",
      infraNoOuter: "infrastructure must not import {{layer}} code ('{{source}}')",
      appNoPresentation: "application must not import presentation ('{{source}}')",
      sharedNoFeature: "shared must not import the feature module '{{module}}' ('{{source}}')",
      crossFeature:
        "feature '{{module}}' imports '{{source}}': cross-feature imports are only domain files or module files",
      noRootImport: "'{{source}}' is the composition root; features must not import it",
    },
  },
  create(context) {
    const file = context.filename;
    const here = locate(file);
    if (!here) return {};

    function checkSource(node, source) {
      if (typeof source !== "string") return;
      if (!source.startsWith(".")) {
        if (here.layer === "domain" && !isBuiltin(source)) {
          context.report({ node, messageId: "domainPure", data: { source } });
        }
        return;
      }
      const target = locate(resolve(dirname(file), source));
      if (!target) return; // outside api/src (e.g. api/prisma/client-options.cjs)
      const at = { source, module: here.module, layer: target.layer };
      if (here.layer === "domain" && target.layer !== "domain") {
        context.report({ node, messageId: "domainOnlyDomain", data: at });
      } else if (
        here.layer === "infrastructure" &&
        ["application", "presentation"].includes(target.layer)
      ) {
        context.report({ node, messageId: "infraNoOuter", data: at });
      } else if (here.layer === "application" && target.layer === "presentation") {
        context.report({ node, messageId: "appNoPresentation", data: at });
      } else if (here.module === "shared" && target.module !== "shared") {
        context.report({
          node,
          messageId: "sharedNoFeature",
          data: { ...at, module: target.module },
        });
      } else if (here.module !== "root" && here.module !== "shared" && target.module === "root") {
        context.report({ node, messageId: "noRootImport", data: at });
      } else if (
        here.module !== "root" &&
        here.module !== "shared" &&
        target.module !== here.module &&
        target.module !== "shared" &&
        target.layer !== "domain" &&
        target.layer !== "module"
      ) {
        context.report({ node, messageId: "crossFeature", data: { ...at, module: here.module } });
      }
    }

    return {
      Program(node) {
        if (here.layer === "unknown") {
          context.report({ node, messageId: "layout", data: { file } });
        }
      },
      ImportDeclaration(node) {
        checkSource(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) checkSource(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        checkSource(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") checkSource(node, node.source.value);
      },
    };
  },
};

export default rule;

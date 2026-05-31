import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const VERSION_FILE = path.join(rootDir, "version.json");
const HEADER_TEMPLATE_FILE = path.join(rootDir, "example", "header.txt");

const args = process.argv.slice(2);
const mode = args.find((arg) => !arg.startsWith("--")) ?? "build"; // build | dev | minify

function getBumpType(argv) {
  if (argv.includes("--major")) return "major";
  if (argv.includes("--minor")) return "minor";
  return "patch";
}

function readVersionFile() {
  const fallback = { major: 1, minor: 0, patch: 0 };
  if (!fs.existsSync(VERSION_FILE)) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(VERSION_FILE, "utf8"));
    const major = Number.isFinite(parsed?.major) ? parsed.major : fallback.major;
    const minor = Number.isFinite(parsed?.minor) ? parsed.minor : fallback.minor;
    const patch = Number.isFinite(parsed?.patch) ? parsed.patch : fallback.patch;
    return { major, minor, patch };
  } catch {
    return fallback;
  }
}

function bumpVersion(current, bumpType) {
  if (bumpType === "major") {
    return { major: current.major + 1, minor: 0, patch: 0 };
  }
  if (bumpType === "minor") {
    return { major: current.major, minor: current.minor + 1, patch: 0 };
  }
  return { major: current.major, minor: current.minor, patch: current.patch + 1 };
}

function formatVersion(version) {
  return `${version.major}.${version.minor}.${version.patch}`;
}

function saveVersion(version) {
  fs.writeFileSync(VERSION_FILE, `${JSON.stringify(version, null, 2)}\n`);
}

function readHeaderTemplate() {
  if (!fs.existsSync(HEADER_TEMPLATE_FILE)) {
    throw new Error(`Missing header template: ${HEADER_TEMPLATE_FILE}`);
  }
  return fs.readFileSync(HEADER_TEMPLATE_FILE, "utf8");
}

function ensureUserscriptVersionLine(headerText, versionString) {
  if (headerText.includes("{{VERSION}}")) {
    return headerText.replaceAll("{{VERSION}}", versionString);
  }

  const lines = headerText.split(/\r?\n/);
  let replaced = false;
  const nextLines = lines.map((line) => {
    if (/^\s*\/\/\s*@version\b/i.test(line)) {
      replaced = true;
      return line.replace(/(@version\s+).*/i, `$1${versionString}`);
    }
    return line;
  });

  if (replaced) {
    return nextLines.join("\n");
  }

  const endMarkerIndex = nextLines.findIndex((line) => /^\s*\/\/\s*==\/UserScript==\s*$/i.test(line));
  if (endMarkerIndex >= 0) {
    nextLines.splice(endMarkerIndex, 0, `// @version      ${versionString}`);
    return nextLines.join("\n");
  }

  return `// @version      ${versionString}\n${headerText}`;
}

function ensureTrailingNewline(text) {
  return text.endsWith("\n") ? text : `${text}\n`;
}

function renderKnownHeaderTokens(template, { name, version, banner, buildInfo }) {
  return template
    .replace(/\{\{\s*NAME\s*\}\}/g, name)
    .replace(/\{\{\s*VERSION\s*\}\}/g, version)
    .replace(/\{\{\s*BANNER\s*\}\}/g, banner)
    .replace(/\{\{\s*BUILD_INFO\s*\}\}/g, buildInfo);
}

function buildHeader(versionString, modeValue) {
  const template = readHeaderTemplate();
  const builtAt = new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";
  const banner = `// Built on ${builtAt} -- AUTO-GENERATED, edit /src then rebuild`;
  const buildInfo = `// Mode: ${modeValue}`;

  const rendered = renderKnownHeaderTokens(template, {
    name: "SugarCube Game Engine Debugger",
    version: versionString,
    banner,
    buildInfo,
  });

  const withVersion = ensureUserscriptVersionLine(rendered, versionString);
  return ensureTrailingNewline(withVersion);
}

function getOutfile(modeValue) {
  if (modeValue === "minify") return path.join(rootDir, "dist", "debugger.min.js");
  return path.join(rootDir, "dist", "debugger.js");
}

async function runBuild(modeValue, header) {
  const outfile = getOutfile(modeValue);
  const common = {
    entryPoints: [path.join(rootDir, "src", "main.js")],
    bundle: true,
    platform: "browser",
    outfile,
    banner: { js: header },
  };

  if (modeValue === "dev") {
    const ctx = await esbuild.context(common);
    await ctx.watch();
    console.log(`Watching: ${path.relative(rootDir, outfile)}`);
    return;
  }

  await esbuild.build({
    ...common,
    minify: modeValue === "minify",
  });
}

async function main() {
  const shouldBump = args.includes("--bump");
  const bumpType = getBumpType(args);
  const currentVersion = readVersionFile();
  const nextVersion = shouldBump ? bumpVersion(currentVersion, bumpType) : currentVersion;

  if (shouldBump) {
    saveVersion(nextVersion);
    console.log(`Version bumped: ${formatVersion(currentVersion)} -> ${formatVersion(nextVersion)} (${bumpType})`);
  } else {
    console.log(`Version: ${formatVersion(nextVersion)}`);
  }

  const header = buildHeader(formatVersion(nextVersion), mode);
  await runBuild(mode, header);
}

main().catch((error) => {
  console.error("Build failed:", error);
  process.exit(1);
});

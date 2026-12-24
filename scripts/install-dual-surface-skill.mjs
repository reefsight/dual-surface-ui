import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../skills/dual-surface-ui/", import.meta.url));
const home = process.env.CODEX_HOME || join(homedir(), ".codex");
const parent = resolve(home, "skills");
const target = join(parent, "dual-surface-ui");
const manifest = ["SKILL.md", "agents/openai.yaml", "scripts/inspect.mjs"];
const directories = ["agents", "scripts"];

function matches(files) {
  if (!lstatSync(target).isDirectory()) return false;
  if (readdirSync(target).length !== 3) return false;
  for (const dir of directories) {
    const path = join(target, dir);
    if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory() || readdirSync(path).length !== 1) return false;
  }
  return files.every(([name, contents]) => {
    const path = join(target, name);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    return stat?.isFile() && stat.size === contents.length && readFileSync(path).equals(contents);
  });
}

function install() {
  const files = manifest.map((name) => [name, readFileSync(join(source, name))]);
  mkdirSync(parent, { recursive: true });
  try {
    mkdirSync(target);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (matches(files)) {
      console.log("Already installed at", target);
      return;
    }
    console.error("Existing skill differs. Review or move it before reinstalling.", target);
    process.exitCode = 1;
    return;
  }
  for (const dir of directories) mkdirSync(join(target, dir));
  for (const [name, contents] of files) writeFileSync(join(target, name), contents, { flag: "wx" });
  console.log("Installed at", target);
  console.log("Open a fresh Codex chat and type $dual-surface-ui to inspect a page or a snapshot.");
}

install();

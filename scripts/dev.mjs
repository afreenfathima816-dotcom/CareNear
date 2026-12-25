import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");

async function probe(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

function openInChrome(url) {
  const result = process.platform === "darwin"
    ? spawnSync("open", ["-a", "Google Chrome", url], { stdio: "ignore" })
    : spawnSync("which", ["google-chrome"], { stdio: "ignore" });

  if (process.platform === "darwin" && result.status === 0) return;

  if (process.platform === "linux") {
    spawn("google-chrome", [url], { detached: true, stdio: "ignore" }).unref();
  } else if (process.platform === "win32") {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  } else if (result.status !== 0) {
    spawnSync("open", [url], { stdio: "ignore" });
  }
}

const existingUrls = ["http://localhost:3000", "http://127.0.0.1:3000"];
for (const url of existingUrls) {
  if (await probe(url)) {
    console.log(`Reusing the existing development server at ${url}`);
    openInChrome(url);
    process.exit(0);
  }
}

console.log("Starting the CareNear development server...");
const child = spawn(process.execPath, [nextBin, "dev"], {
  cwd: projectRoot,
  env: process.env,
  stdio: ["inherit", "pipe", "pipe"],
});

let opened = false;

function relay(stream, destination) {
  stream.on("data", (chunk) => {
    const text = chunk.toString();
    destination.write(text);

    if (opened) return;
    const match = text.match(/https?:\/\/[^\s]+(?:3000|3001|3002|3003|3004|3005|3006|3007|3008|3009)/);
    if (match) {
      const url = match[0].replace(/[.)\]\s]+$/, "");
      opened = true;
      openInChrome(url);
    }
  });
}

relay(child.stdout, process.stdout);
relay(child.stderr, process.stderr);

child.on("exit", (code) => process.exit(code ?? 1));
child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

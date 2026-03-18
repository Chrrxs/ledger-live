const { execFile } = require("node:child_process");

/** Absolute path to git (Sonar S4036: use fixed path, no PATH lookup). */
const GIT_PATH = "/usr/bin/git";

/** Run a command without shell interpretation (avoids command injection). Resolves with stdout; rejects only on non-zero exit. */
function executeAsync(file, args) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { maxBuffer: 10 * 1024 * 1024, encoding: "utf8" }, (error, stdout) => {
      if (error) {
        reject(error);
      } else {
        resolve(stdout);
      }
    });
  });
}

/** List { tsFilePath, jsFilePath } pairs for files that have both .ts/.tsx and .js in git. */
async function listTsJsFilesPairs() {
  const jsFilesPath = {};
  const jsTsPairs = [];
  const output = await executeAsync(GIT_PATH, ["ls-files"]);
  const lines = output.split("\n").filter(Boolean);
  for (const p of lines) {
    if (p.endsWith(".js")) jsFilesPath[p] = true;
  }
  for (const p of lines) {
    if (p.endsWith(".ts") || p.endsWith(".tsx")) {
      const beforeExtensionPath = p.split(".").slice(0, -1).join(".");
      const jsFilePath = `${beforeExtensionPath}.js`;
      if (jsFilesPath[jsFilePath]) {
        jsTsPairs.push({ tsFilePath: p, jsFilePath });
      }
    }
  }
  return jsTsPairs;
}

module.exports = { executeAsync, listTsJsFilesPairs, GIT_PATH };

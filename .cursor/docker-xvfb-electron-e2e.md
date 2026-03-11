# Docker + Xvfb for Electron E2E Tests (from Agent Shell)

## Problem

The Cursor agent shell cannot run Electron (GUI) apps directly on macOS because it lacks WindowServer access. This prevents the agent from running Playwright-based desktop E2E tests that require launching the Electron app.

**Error observed**: `TypeError: Cannot read properties of undefined (reading 'getAppPath')` when launching Electron directly, and `Process failed to launch!` when Playwright tries to launch Electron.

## Solution: Fully Working (validated March 2026)

Docker + Xvfb works **end-to-end**, including the real Playwright test suite with Speculos. The Bitcoin add account test passes in ~2.2 minutes.

### Working command (run from repo root)

```bash
docker run --rm --platform linux/amd64 \
  -v "$(pwd):/work" \
  -v "$COINAPPS:$COINAPPS" \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -e MOCK=0 \
  -e "SEED=$SEED" \
  -e "COINAPPS=$COINAPPS" \
  -e "SPECULOS_IMAGE_TAG=$SPECULOS_IMAGE_TAG" \
  -e "SPECULOS_DEVICE=$SPECULOS_DEVICE" \
  -e "SPECULOS_ADDRESS=http://host.docker.internal" \
  -e "PLAYWRIGHT_RUN=1" \
  -w /work \
  mcr.microsoft.com/playwright:v1.51.1-noble bash -c '
apt-get update -qq && apt-get install -y -qq docker.io > /dev/null 2>&1
npm install -g pnpm@10.24.0 > /dev/null 2>&1

# Install Linux Electron and create path shim
mkdir -p /tmp/electron-install && cd /tmp/electron-install
npm init -y > /dev/null 2>&1
npm install electron@40.6.0 2>&1 | tail -1
mkdir -p /tmp/electron-override/Electron.app/Contents/MacOS
ln -s /tmp/electron-install/node_modules/electron/dist/electron \
  /tmp/electron-override/Electron.app/Contents/MacOS/Electron
export ELECTRON_OVERRIDE_DIST_PATH=/tmp/electron-override

cd /work
xvfb-run pnpm e2e:desktop test:playwright tests/specs/add.account.spec.ts --workers=1 --grep "\[Bitcoin\] Add"
'
```

## How It Works

### Key tricks that make macOS host node_modules work on Linux

1. **`ELECTRON_OVERRIDE_DIST_PATH`**: The `electron/index.js` module checks this env var before resolving the binary path. We install a Linux Electron binary separately and point to it via this override, avoiding any modification to the host's `node_modules`.

2. **Path shim for macOS `path.txt`**: On macOS, electron's `path.txt` says `Electron.app/Contents/MacOS/Electron`. The override path must include this structure, so we create: `/tmp/electron-override/Electron.app/Contents/MacOS/Electron` -> symlink to Linux binary.

3. **`SPECULOS_ADDRESS=http://host.docker.internal`**: The test code defaults to `http://localhost` for Speculos. Since Speculos containers run on the HOST Docker daemon (via socket sharing), their ports bind to the host. The test container reaches them via `host.docker.internal`.

4. **COINAPPS mounted at the host path**: `COINAPPS` is used both for local file reads (inside the container) AND as a Docker volume source for Speculos containers (on the host daemon). Mounting at the same path satisfies both. Do NOT use `:ro` -- it fails on Docker Desktop for Mac with same-path mounts.

5. **No native module reinstall needed**: All `@ledgerhq/*` workspace packages are pure JS. pnpm's relative symlinks resolve correctly inside the container. The ONLY native binary that needs replacing is Electron itself.

### Base image

```
mcr.microsoft.com/playwright:v1.51.1-noble
```

Ships with Xvfb, Node.js 22, and all Chromium/Electron dependencies. Match the version to whatever `e2e/desktop` uses:

```bash
node -e "console.log(require('./e2e/desktop/node_modules/@playwright/test/package.json').version)"
```

### Match the Electron version

Check the current version in the monorepo catalog and use it in `npm install electron@<version>`:

```bash
node -e "console.log(require('./e2e/desktop/node_modules/electron/package.json').version)"
```

## Incremental PoC Steps (for reference)

| Step | What was tested                                  | Result                                    |
| ---- | ------------------------------------------------ | ----------------------------------------- |
| 1    | `xvfb-run electron --no-sandbox --version`       | v40.6.0                                   |
| 2    | Full LLD app boot with `xvfb-run`                | All init stages complete, 7.4s boot       |
| 3    | Playwright `electron.launch()` + `firstWindow()` | Window title "Ledger Wallet", clean close |
| 4    | Docker socket sharing for Speculos               | Container sees host images                |
| 5    | Full `add.account.spec.ts` Bitcoin test          | **1 passed (2.2m)**                       |

## Overhead

- ~60s for setup (apt-get + npm install pnpm + npm install electron)
- ~130s for the Bitcoin add account test itself
- Total: ~3.2 minutes for a single test

A pre-built Docker image with pnpm + electron already installed would cut setup to ~5s.

## Running more tests

Replace `--grep "\[Bitcoin\] Add"` with any Playwright grep pattern, or remove it to run all tests in the spec file. Increase `--workers` for parallelism (Speculos containers are independent).

```bash
# All add account tests
xvfb-run pnpm e2e:desktop test:playwright tests/specs/add.account.spec.ts

# Specific coin
xvfb-run pnpm e2e:desktop test:playwright tests/specs/add.account.spec.ts --grep "\[Ethereum\]"

# Multiple workers
xvfb-run pnpm e2e:desktop test:playwright tests/specs/add.account.spec.ts --workers=4
```

## Potential Next Steps

1. **Pre-built Docker image**: Create a Dockerfile with pnpm + electron pre-installed to cut 60s setup overhead
2. **Agent integration**: Update `/e2e-desktop-onboard` to use this Docker approach for the smoke test when GUI is unavailable
3. **CI reuse**: This same approach can standardize local and CI E2E environments

## Key Constraints

- Must use `--platform linux/amd64` (Playwright image is amd64-only, runs via Rosetta on Apple Silicon)
- Must use `--no-sandbox` flag (Electron running as root in container)
- dbus errors are harmless (no system bus in container)
- `bigint` binding warning is harmless (pure JS fallback works)
- The webpack bundle (`main.bundle.js`) is pure JS and works cross-platform
- COINAPPS must be mounted at its **host path** (not a custom container path) for Docker socket volume mounts to work
- Do NOT use `:ro` on the COINAPPS mount with same-path Docker Desktop mounts

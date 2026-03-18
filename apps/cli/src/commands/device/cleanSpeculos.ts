/* eslint-disable no-console */
import { execFileSync } from "node:child_process";
import { accessSync, constants, existsSync } from "fs";
import { of } from "rxjs";

/** Absolute path to docker (Sonar S4036: use fixed path, no PATH lookup). */
const DOCKER_CANDIDATES = ["/usr/bin/docker", "/usr/local/bin/docker"] as const;
const DOCKER_PATH =
  DOCKER_CANDIDATES.find(p => {
    try {
      if (existsSync(p)) {
        accessSync(p, constants.X_OK);
        return true;
      }
    } catch {
      // not found or not executable
    }
    return false;
  }) ?? DOCKER_CANDIDATES[0];

export default {
  description: "clean all docker instance of speculos",
  args: [],
  job: () => {
    const execOpts = { encoding: "utf8" as const };
    const out = execFileSync(
      DOCKER_PATH,
      ["ps", "-a", "-q", "--filter", "name=speculos"],
      execOpts,
    );
    const instances = out.split(/\s/g).filter(Boolean);

    if (instances.length > 0) {
      execFileSync(DOCKER_PATH, ["container", "rm", "-f", ...instances], execOpts);
    }

    return of(instances.join(" "));
  },
};

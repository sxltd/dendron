import {
  SeedConfig,
} from "@sxltd/common-all";
import { simpleGit } from "@sxltd/common-server";
import fs from "fs-extra";
import _ from "lodash";
import path from "path";
import { SeedUtils } from "./utils";
import { SeedRegistry } from "./registry";

export class SeedService2 {
  public wsRoot: string;
  public registryFile?: string;
  protected registry: SeedRegistry;
  

  /**
   *
   * @param wsRoot - root of file
   * @param registryFile - custom yml file to look for registry
   */
  constructor({
    wsRoot,
    registryFile,
    registry,
  }: {
    wsRoot: string;
    registryFile?: string;
    registry?: SeedRegistry;

  }) {
    this.wsRoot = wsRoot;
    this.registryFile = registryFile;
    this.registry = registry || SeedRegistry.create({ registryFile });
    
  }

  /**
   *
   * @param branch - optional branch to clone from
   * @returns
   */
  async cloneSeed({ seed, branch }: { seed: SeedConfig; branch?: string }) {
    const wsRoot = this.wsRoot;
    const id = SeedUtils.getSeedId(seed);
    const spath = SeedUtils.seed2Path({ wsRoot, id });
    fs.ensureDirSync(path.dirname(spath));
    const git = simpleGit({ baseDir: wsRoot });
    if (branch) {
      await git.clone(seed.repository.url, spath, { "--branch": "dev" });
    } else {
      await git.clone(seed.repository.url, spath);
    }
    return spath;
  }

    async info({ id }: { id: string }) {
    const resp = this.registry.info({ id });
    return resp;
  }
}
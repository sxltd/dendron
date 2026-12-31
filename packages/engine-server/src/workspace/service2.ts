import {   asyncLoopOneAtATime,
DVault, SelfContainedVault } from "@sxltd/common-all";
import { VaultService } from "./vault";
import path from "path";
import { MetadataService } from "../metadata/service";
import { WorkspaceConfig } from "./vscode";
import { DConfig } from "@sxltd/common-server";
import fs from "fs-extra";
import _ from "lodash";
import { WorkspaceService } from "./service";



export type WorkspaceServiceCreateOpts = {
  wsRoot: string;
  /**
   * Does workspace come with a vault?
   * - for self contained vault, this is the `notes` folder
   * - for non-self contained vault, this is whatever the user passes in
   */
  wsVault?: DVault;
  /**
   * Additional vaults to create
   */
  additionalVaults?: DVault[];
  /**
   * create dendron.code-workspace file
   */
  createCodeWorkspace?: boolean;
  /** Create a self contained vault as the workspace */
  useSelfContainedVault?: boolean;
};

export class WorkspaceService2 {

  /**
   * Initialize workspace with specified vaults
   * Files and folders created:
   * wsRoot/
   * - .gitignore
   * - dendron.yml
   * - {vaults}/
   *   - root.md
   *   - root.schema.yml
   *
   * NOTE: dendron.yml only gets created if you are adding a workspace...
   * @param opts
   */
  static async createWorkspace(opts: WorkspaceServiceCreateOpts) {
    if (opts.useSelfContainedVault) {
      return this.createSelfContainedVaultWorkspace(opts);
    } else {
      return this.createStandardWorkspace(opts);
    }
  }

  /** Creates a new workspace where the workspace is a self contained vault.
   *
   * If the vaults passed to this function are not self contained vaults, they
   * will be converted to self contained vaults before being created. The vault
   * objects passed in are **mutated**.
   *
   * Further, the first vault given will be the self contained vault that is
   * used as the workspace root.
   */
  static async createSelfContainedVaultWorkspace(
    opts: WorkspaceServiceCreateOpts
  ) {
    const { wsRoot, additionalVaults, wsVault } = opts;
    const ws = new WorkspaceService({wsRoot});

    // the `notes` folder in a self contained vault
    // treat it differently - we don't want to add it to config since this happens automatically
    if (wsVault) {
      if (wsVault.name === undefined) {
        wsVault.name = path.basename(wsRoot);
      }
      wsVault.fsPath = ".";
      wsVault.selfContained = true;
      await ws.createSelfContainedVault({
        vault: wsVault as SelfContainedVault,
        addToCodeWorkspace: false,
        addToConfig: false,
        newVault: true,
      });
    }

    // additional vaults
    if (additionalVaults) {
      // Mutate vault objects to convert them to self contained vaults. The
      // first vault will be skipped because the conversion is a no-op for
      // vaults that are already self contained.
      const selfContainedVaults = additionalVaults.map(
        VaultService.standardToSelfContainedVault
      );
      // Needs to be done one at a time, otherwise config updates are racy
      await asyncLoopOneAtATime(selfContainedVaults, (vault) => {
        return ws.createSelfContainedVault({
          vault,
          addToCodeWorkspace: false,
          addToConfig: true,
          newVault: true,
        });
      });
    }
    // check if this is the first workspace created
    if (_.isUndefined(MetadataService.instance().getMeta().firstWsInitialize)) {
      MetadataService.instance().setFirstWsInitialize();
    }
    return ws;
  }  


   static async createStandardWorkspace(opts: WorkspaceServiceCreateOpts) {
     const { wsRoot, wsVault, additionalVaults } = _.defaults(opts, {
       additionalVaults: [],
     });
     // for a standard workspace, there is no difference btw a wsVault and any other vault
     const vaults: DVault[] = [wsVault, ...additionalVaults].filter(
       (v): v is DVault => !_.isUndefined(v)
     );
     const ws = new WorkspaceService( {wsRoot} );
     fs.ensureDirSync(wsRoot);
     // this creates `dendron.yml`
     DConfig.createSync({
       wsRoot,
     });
     // add gitignore
     VaultService.createGitIgnore(wsRoot);
     if (opts.createCodeWorkspace) {
       WorkspaceConfig.write(wsRoot, vaults);
     }
     await _.reduce(
       vaults,
       async (prev, vault) => {
         await prev;
         await ws.createVault({ vault });
         return;
       },
       Promise.resolve()
     );
     // check if this is the first workspace created
     if (_.isUndefined(MetadataService.instance().getMeta().firstWsInitialize)) {
       MetadataService.instance().setFirstWsInitialize();
     }
     return ws;
   } 
}
import {
  ConfigUtils,
  CONSTANTS,
  DendronConfig,
  DENDRON_VSCODE_CONFIG_KEYS,
  Disposable,
  DuplicateNoteAction,
  DVault,
  FOLDERS,
  normalizeUnixPath,
  NoteUtils,
  SchemaUtils,
  SelfContainedVault,
  stringifyError,
  VaultUtils,
  WorkspaceSettings,
  GitUtils,
} from "@sxltd/common-all";
import {
  assignJSONWithComment,
  createDisposableLogger,
  DConfig,
  DLogger,
  note2File,
  readJSONWithComments,
  schemaModuleOpts2File,
  writeJSONWithComments,
  vault2Path,
  writeJSONWithCommentsSync,
  
} from "@sxltd/common-server";
import fs from "fs-extra";
import _ from "lodash";
import path, { basename} from "path";
import { WorkspaceConfig } from "./vscode";

import { AddRemoveCommonOpts } from "./types";

const ROOT_NOTE_TEMPLATE = [
  "# Welcome to Dendron",
  "",
  `This is the root of your dendron vault. If you decide to publish your entire vault, this will be your landing page. You are free to customize any part of this page except the frontmatter on top.`,
  "",
  "## Lookup",
  "",
  "This section contains useful links to related resources.",
  "",
  "- [Getting Started Guide](https://link.dendron.so/6b25)",
  "- [Discord](https://link.dendron.so/6b23)",
  "- [Home Page](https://wiki.dendron.so/)",
  "- [Github](https://link.dendron.so/6b24)",
  "- [Developer Docs](https://docs.dendron.so/)",
].join("\n");

export class VaultService implements Disposable {
    public wsRoot: string;
    public logger: DLogger;
    private loggerDispose: () => any;
    
    constructor( wsRoot: string ) {
        this.wsRoot = wsRoot;
        const { logger, dispose } = createDisposableLogger();
        this.logger = logger;
        this.loggerDispose = dispose;
    }

    dispose() {
        this.loggerDispose();
    }
      get config(): DendronConfig {
    // TODO: don't read all the time but cache
    const { error, data } = DConfig.readConfigAndApplyLocalOverrideSync(
      this.wsRoot
    );
    if (error) this.logger.error(stringifyError(error));
    return data;
  }

    async setConfig(config: DendronConfig) {
    const wsRoot = this.wsRoot;
    return DConfig.writeConfig({ wsRoot, config });
  }

    static async createGitIgnore(wsRoot: string) {
    const gitIgnore = path.join(wsRoot, ".gitignore");
    await fs.writeFile(
        gitIgnore,
        [
        "node_modules",
        ".dendron.*",
        "build",
        "seeds",
        ".next",
        "pods/service-connections",
        ].join("\n"),
        { encoding: "utf8" }
    );
    }
      /** Creates the given vault.
       *
       * @param vault Must be a self contained vault. Use
       * {@link VaultUtils.selfContained} to ensure this is correct, which will
       * allow the type to match.
       * @param addToConfig If true, the created vault will be added to the config
       * for the current workspace.
       * @param addToCodeWorkspace If true, the created vault will be added to the
       * `code-workspace` file for the current workspace.
       * @param newVault If true, the root note and schema files, and workspace
       * files will be created inside the vault.
       */
      async createSelfContainedVault(opts: {
        addToConfig?: boolean;
        addToCodeWorkspace?: boolean;
        // Must be created with a self-contained vault
        vault: SelfContainedVault;
        newVault: boolean;
      }) {
        const { vault, addToConfig, addToCodeWorkspace } = opts;
        /** The `vault` folder */
        const vaultPath = path.join(this.wsRoot, vault.fsPath);
        /** The `vault/notes` folder */
        const notesPath = path.join(vaultPath, FOLDERS.NOTES);
        // Create the folders we want for this vault.
        await fs.mkdirp(notesPath);
        await fs.mkdirp(path.join(notesPath, "assets"));
    
        if (opts.newVault) {
          // Create root note and schema
          const note = NoteUtils.createRoot({
            vault,
            body: ROOT_NOTE_TEMPLATE,
          });
          const schema = SchemaUtils.createRootModule({ vault });
          if (
            !(await fs.pathExists(
              NoteUtils.getFullPath({ note, wsRoot: this.wsRoot })
            ))
          ) {
            await note2File({ note, vault, wsRoot: this.wsRoot });
          }
          if (
            !(await fs.pathExists(
              SchemaUtils.getPath({ root: notesPath, fname: "root" })
            ))
          ) {
            await schemaModuleOpts2File(schema, notesPath, "root");
          }
    
          // Create the config and code-workspace for the vault, which make it self contained.
          // This is the config that goes inside the vault itself
          const selfContainedVaultConfig: DVault = {
            fsPath: ".",
            selfContained: true,
          };
          if (vault.name) selfContainedVaultConfig.name = vault.name;
    
          // create dendron.yml
          DConfig.createSync({
            wsRoot: vaultPath,
            defaults: {
              dev: {
                enableSelfContainedVaults: true,
              },
              workspace: {
                vaults: [selfContainedVaultConfig],
              },
            },
          });
          // create dendron.code-workspace
          WorkspaceConfig.write(vaultPath, [], {
            overrides: {
              folders: [
                {
                  // Following how we set up workspace config for workspaces, where
                  // the root is the `vault` directory
                  path: "notes",
                  name: VaultUtils.getName(vault),
                },
              ],
              settings: {
                // Also enable the self contained vault workspaces when inside the self contained vault
                [DENDRON_VSCODE_CONFIG_KEYS.ENABLE_SELF_CONTAINED_VAULTS_WORKSPACE]:
                  true,
              },
            },
          });
          // Also add a gitignore, so files like `.dendron.port` are ignored if the
          // self contained vault is opened on its own
          await VaultService.createGitIgnore(vaultPath);
        }
    
        // Update the config and code-workspace for the current workspace
        if (addToConfig) {
          await this.addVault({ ...opts, updateWorkspace: false });
        }
        if (addToCodeWorkspace) {
          await this.addVaultToCodeWorkspace(vault);
        }
        return vault;
      }

      /**
       *
       *
       * @param opts.vault - {@link DVault} to add to workspace
       * @param opts.config - if passed it, make modifications on passed in config instead of {wsRoot}/dendron.yml
       * @param opts.updateConfig - default: true, add to dendron.yml
       * @param opts.updateWorkspace - default: false, add to dendron.code-workspace. Make sure to keep false for Native workspaces.
       * @returns
       */
      async addVault(
        opts: {
          vault: DVault;
          config?: DendronConfig;
        } & AddRemoveCommonOpts
      ) {
        const { vault, updateConfig, updateWorkspace } = _.defaults(opts, {
          updateConfig: true,
          updateWorkspace: false,
        });
        let { config } = opts;
    
        // if we are updating the config, we should make sure
        // we don't include the local overrides
        if (config === undefined) {
          config = this.config;
          if (updateConfig) {
            config = DConfig.readConfigSync(this.wsRoot);
          }
        }
    
        // Normalize the vault path to unix style (forward slashes) which is better for cross-compatibility
        vault.fsPath = normalizeUnixPath(vault.fsPath);
        const vaults = ConfigUtils.getVaults(config);
        vaults.unshift(vault);
        ConfigUtils.setVaults(config, vaults);
    
        // update dup note behavior
        const publishingConfig = ConfigUtils.getPublishing(config);
        if (!publishingConfig.duplicateNoteBehavior) {
          const vaults = ConfigUtils.getVaults(config);
          const updatedDuplicateNoteBehavior = {
            action: "useVault" as DuplicateNoteAction,
            payload: vaults.map((v) => VaultUtils.getName(v)),
          };
          ConfigUtils.setDuplicateNoteBehavior(
            config,
            updatedDuplicateNoteBehavior
          );
        } else if (_.isArray(publishingConfig.duplicateNoteBehavior.payload)) {
          const updatedDuplicateNoteBehavior =
            publishingConfig.duplicateNoteBehavior;
          (updatedDuplicateNoteBehavior.payload as string[]).push(
            VaultUtils.getName(vault)
          );
          ConfigUtils.setDuplicateNoteBehavior(
            config,
            updatedDuplicateNoteBehavior
          );
        }
        if (updateConfig) {
          await this.setConfig(config);
        }
        if (updateWorkspace) {
          const wsPath = path.join(this.wsRoot, CONSTANTS.DENDRON_WS_NAME);
          let out = (await readJSONWithComments(
            wsPath
          )) as unknown as WorkspaceSettings;
          if (
            !_.find(out.folders, (ent) => ent.path === VaultUtils.getRelPath(vault))
          ) {
            const vault2Folder = VaultUtils.toWorkspaceFolder(vault);
            const folders = [vault2Folder].concat(out.folders);
            out = assignJSONWithComment({ folders }, out);
    
            if (opts.onUpdatingWorkspace) {
              await opts.onUpdatingWorkspace();
            }
            await writeJSONWithComments(wsPath, out);
    
            if (opts.onUpdatedWorkspace) {
              await opts.onUpdatedWorkspace();
            }
          }
        } else {
          // Run the hooks even if not updating the workspace file (native workspace), because other code depends on it.
          if (opts.onUpdatingWorkspace) {
            await opts.onUpdatingWorkspace();
          }
          if (opts.onUpdatedWorkspace) {
            await opts.onUpdatedWorkspace();
          }
        }
        return vault;
      }

    

  async addVaultToCodeWorkspace(vault: DVault) {
    const wsRoot = this.wsRoot;

    // workspace file
    const wsPath = WorkspaceConfig.workspaceFile(wsRoot);
    let out: WorkspaceSettings;
    try {
      out = (await readJSONWithComments(
        wsPath
      )) as unknown as WorkspaceSettings;
    } catch (err: any) {
      // If the config file didn't exist, ignore the error
      if (err?.code === "ENOENT") return;
      throw err;
    }
    if (
      !_.find(out.folders, (ent) => ent.path === VaultUtils.getRelPath(vault))
    ) {
      const vault2Folder = VaultUtils.toWorkspaceFolder(vault);
      const folders = [vault2Folder].concat(out.folders);
      out = assignJSONWithComment({ folders }, out);
      await writeJSONWithComments(wsPath, out);
    }
    return;
  }

    /**
     * Create vault files if it does not exist
     * @param opts.noAddToConfig: don't add to dendron.yml
     * @param opts.addToCodeWorkspace: add to dendron.code-workspace
     * @returns void
     *
     * Effects:
     *   - updates `dendron.yml` if `noAddToConfig` is not set
     *   - create directory
     *   - create root note and root schema
     */
    async createVault(
      opts: {
        noAddToConfig?: boolean;
        addToCodeWorkspace?: boolean;
      } & Parameters<VaultService["addVault"]>[0]
    ) {
      const { vault, noAddToConfig } = opts;
      const vpath = vault2Path({ vault, wsRoot: this.wsRoot });
      await fs.ensureDir(vpath);
  
      const note = NoteUtils.createRoot({
        vault,
        body: ROOT_NOTE_TEMPLATE,
      });
      const schema = SchemaUtils.createRootModule({ vault });
  
      if (!fs.existsSync(NoteUtils.getFullPath({ note, wsRoot: this.wsRoot }))) {
        await note2File({ note, vault, wsRoot: this.wsRoot });
      }
      if (!fs.existsSync(SchemaUtils.getPath({ root: vpath, fname: "root" }))) {
        await schemaModuleOpts2File(schema, vpath, "root");
      }
  
      if (!noAddToConfig) {
        await this.addVault({ ...opts, updateWorkspace: false });
      }
      if (opts.addToCodeWorkspace || opts.updateWorkspace) {
        await this.addVaultToCodeWorkspace(vault);
      }
      return vault;
    }

      /** Given a standard vault, convert it into a self contained vault.
       *
       * The function **mutates** (modifies) the vault object. */
      static standardToSelfContainedVault(vault: DVault): SelfContainedVault {
        if (VaultUtils.isSelfContained(vault)) return vault;
    
        if (vault.remote?.url) {
          // Remote vault, calculate path based on the remote
          vault.fsPath = path.join(
            FOLDERS.DEPENDENCIES,
            GitUtils.remoteUrlToDependencyPath({
              vaultName: vault.name || basename(vault.fsPath),
              url: vault.remote.url,
            })
          );
        } else {
          // Local vault, calculate path for local deps
          vault.fsPath = path.join(
            FOLDERS.DEPENDENCIES,
            FOLDERS.LOCAL_DEPENDENCY,
            path.basename(vault.fsPath)
          );
        }
    
        vault.selfContained = true;
        // Cast required, because TypeScript doesn't recognize `selfContained` is always set to true
        return vault as SelfContainedVault;
      }

        /**
         * Remove vaults. Currently doesn't delete any files.
         * @param param0
         */
        async removeVault(opts: { vault: DVault } & AddRemoveCommonOpts) {
          const { vault, updateConfig, updateWorkspace } = _.defaults(opts, {
            updateConfig: true,
            updateWorkspace: false,
          });
      
          // if we are updating the config, we should make sure
          // we don't include the local overrides
          const config = updateConfig
            ? DConfig.readConfigSync(this.wsRoot)
            : this.config;
      
          const vaults = ConfigUtils.getVaults(config);
          const vaultsAfterReject = _.reject(vaults, (ent: DVault) => {
            return (
              // Same vault, and
              VaultUtils.isEqualV2(ent, vault) &&
              // Either not a workspace vault, or the same workspace
              (!vault.workspace || ent.workspace === vault.workspace)
            );
          });
          ConfigUtils.setVaults(config, vaultsAfterReject);
      
          const workspaces = ConfigUtils.getWorkspace(config).workspaces;
          if (vault.workspace && workspaces) {
            const vaultWorkspace = _.find(ConfigUtils.getVaults(config), {
              workspace: vault.workspace,
            });
            if (_.isUndefined(vaultWorkspace)) {
              delete workspaces[vault.workspace];
              ConfigUtils.setWorkspaceProp(config, "workspaces", workspaces);
            }
          }
          const publishingConfig = ConfigUtils.getPublishing(config);
          if (
            publishingConfig.duplicateNoteBehavior &&
            _.isArray(publishingConfig.duplicateNoteBehavior.payload)
          ) {
            const vaults = ConfigUtils.getVaults(config);
            if (vaults.length === 1) {
              // if there is only one vault left, remove duplicateNoteBehavior setting
              ConfigUtils.unsetDuplicateNoteBehavior(config);
            } else {
              // otherwise pull the removed vault from payload
              const updatedDuplicateNoteBehavior =
                publishingConfig.duplicateNoteBehavior;
      
              _.pull(
                updatedDuplicateNoteBehavior.payload as string[],
                VaultUtils.getName(vault)
              );
      
              ConfigUtils.setDuplicateNoteBehavior(
                config,
                updatedDuplicateNoteBehavior
              );
            }
          }
          if (updateConfig) {
            await this.setConfig(config);
          }
      
          const wsPath = path.join(this.wsRoot, CONSTANTS.DENDRON_WS_NAME);
          if (updateWorkspace && (await fs.pathExists(wsPath))) {
            let settings = (await readJSONWithComments(
              wsPath
            )) as unknown as WorkspaceSettings;
            const folders = _.reject(
              settings.folders,
              (ent) => ent.path === VaultUtils.getRelPath(vault)
            );
            settings = assignJSONWithComment({ folders }, settings);
      
            if (opts.onUpdatingWorkspace) {
              opts.onUpdatingWorkspace();
            }
      
            writeJSONWithCommentsSync(wsPath, settings);
      
            if (opts.onUpdatedWorkspace) {
              await opts.onUpdatedWorkspace();
            }
          } else {
            // Run the hooks even if not updating the workspace file (native workspace), because other code depends on it.
            if (opts.onUpdatingWorkspace) {
              opts.onUpdatingWorkspace();
            }
            if (opts.onUpdatedWorkspace) {
              await opts.onUpdatedWorkspace();
            }
          }
        }
}
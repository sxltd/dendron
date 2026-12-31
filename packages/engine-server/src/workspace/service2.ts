import { DVault } from "@sxltd/common-all";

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

export type WorkspaceService2 = {


}
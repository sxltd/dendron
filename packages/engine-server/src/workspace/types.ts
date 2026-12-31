export type AddRemoveCommonOpts = {
  /**
   * Default: true
   */
  updateConfig?: boolean;
  /**
   * Default: false
   */
  updateWorkspace?: boolean;

  /**
   * Method to run immediately before updating the workspace file - this is
   * useful as updating the workspace file while it's open will sometimes cause
   * the window to reload and the plugin to restart
   */
  onUpdatingWorkspace?: () => Promise<void>;

  /**
   * Method to run immediately after updating the workspace file
   */
  onUpdatedWorkspace?: () => Promise<void>;
};
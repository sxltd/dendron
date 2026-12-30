import _ from "lodash";
import path from "path";
import semver from "semver";
import type { Result } from "neverthrow";
import { NotePropsMeta } from "../types/foundation";
import { VaultUtils } from "../vault";
import { parse, z, schemaForType } from "../parse";
import {
  CompatUtils,
  CONFIG_TO_MINIMUM_COMPAT_MAPPING,
  ERROR_SEVERITY,
} from "../constants";
import { DENDRON_CONFIG } from "../constants/configs/dendronConfig";
import { DendronError, ErrorMessages } from "../error";
import { IDendronError } from "../errorcommon";
import { DHookDict,  } from "../types";
import { GithubConfig } from "../types/configs/publishing/github";
import {
  DendronPublishingConfig,
  DuplicateNoteBehavior,
  genDefaultPublishingConfig,
  publishingSchema,
  HierarchyConfig,
  SearchMode,
} from "../types/configs/publishing/publishing";
import { TaskConfig } from "../types/configs/workspace/task";
import { isWebUri } from "../util/regex";
import { DVault } from "../types/DVault";
import {
  DendronConfig,
  DendronCommandConfig,
  DendronPreviewConfig,
  DendronWorkspaceConfig,
  genDefaultCommandConfig,
  genDefaultPreviewConfig,
  genDefaultWorkspaceConfig,
  GiscusConfig,
  JournalConfig,
  LookupConfig,
  NonNoteFileLinkAnchorType,
  NoteLookupConfig,
  ScratchConfig,
} from "../types/configs";

export type ConfigVaildationResp = {
  isValid: boolean;
  reason?: "client" | "config";
  isSoftMapping?: boolean;
  minCompatClientVersion?: string;
  minCompatConfigVersion?: string;
};

/** Makes not just the top level, but all nested properties optional. */
export type DeepPartial<T> = {
  [P in keyof T]?: DeepPartial<T[P]>;
};


export class ConfigUtils {
  static genDefaultConfig(): DendronConfig {
    const common = {
      dev: {
        enablePreviewV2: true,
      },
    };

    return {
      version: 5,
      ...common,
      commands: genDefaultCommandConfig(),
      workspace: genDefaultWorkspaceConfig(),
      preview: genDefaultPreviewConfig(),
      publishing: genDefaultPublishingConfig(),
    };
  }

  /**
   * This is different from {@link genDefaultConfig}
   * as it includes updated settings that we don't want to set as
   * defaults for backward compatibility reasons
   */
  static genLatestConfig(defaults?: DeepPartial<DendronConfig>): DendronConfig {
    const common = {
      dev: {
        enablePreviewV2: true,
      },
    };
    const mergedPublishingConfig = _.merge(genDefaultPublishingConfig(), {
      searchMode: SearchMode.SEARCH,
    });
    return _.merge(
      {
        version: 5,
        ...common,
        commands: genDefaultCommandConfig(),
        workspace: { ...genDefaultWorkspaceConfig() },
        preview: genDefaultPreviewConfig(),
        publishing: mergedPublishingConfig,
      } as DendronConfig,
      defaults
    );
  }

  // get
  static getProp<K extends keyof DendronConfig>(
    config: DendronConfig,
    key: K
  ): DendronConfig[K] {
    const defaultConfig = ConfigUtils.genDefaultConfig();
    const configWithDefaults = _.defaultsDeep(config, defaultConfig);
    return configWithDefaults[key];
  }

  static getCommands(config: DendronConfig): DendronCommandConfig {
    return ConfigUtils.getProp(config, "commands");
  }

  static getWorkspace(config: DendronConfig): DendronWorkspaceConfig {
    return ConfigUtils.getProp(config, "workspace");
  }

  static getPreview(config: DendronConfig): DendronPreviewConfig {
    const out = ConfigUtils.getProp(config, "preview");
    // FIXME: for some reason, this can return undefined when run in context of chrome in `dendron-plugin-views`
    if (_.isUndefined(out)) {
      return ConfigUtils.genDefaultConfig().preview;
    }
    return out;
  }

  static getPublishing(config: DendronConfig): DendronPublishingConfig {
    return ConfigUtils.getProp(config, "publishing");
  }

  static getVaults(config: DendronConfig): DVault[] {
    return ConfigUtils.getWorkspace(config).vaults;
  }

  static getHooks(config: DendronConfig): DHookDict | undefined {
    return ConfigUtils.getWorkspace(config).hooks;
  }

  static getJournal(config: DendronConfig): JournalConfig {
    return ConfigUtils.getWorkspace(config).journal;
  }

  static getScratch(config: DendronConfig): ScratchConfig {
    return ConfigUtils.getWorkspace(config).scratch;
  }

  static getTask(config: DendronConfig): TaskConfig {
    return ConfigUtils.getWorkspace(config).task;
  }

  static getLookup(config: DendronConfig): LookupConfig {
    return ConfigUtils.getCommands(config).lookup;
  }

  static getEnableFMTitle(
    config: DendronConfig,
    shouldApplyPublishRules?: boolean
  ): boolean | undefined {
    const publishRule = ConfigUtils.getPublishing(config).enableFMTitle;

    return shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enableFMTitle;
  }

  static getEnableNoteTitleForLink(
    config: DendronConfig,
    shouldApplyPublishRules?: boolean
  ): boolean | undefined {
    const publishRule =
      ConfigUtils.getPublishing(config).enableNoteTitleForLink;

    return shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enableNoteTitleForLink;
  }

  static getEnableKatex(
    config: DendronConfig,
    shouldApplyPublishRules?: boolean
  ): boolean | undefined {
    const publishRule = ConfigUtils.getPublishing(config).enableKatex;

    return shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enableKatex;
  }

  static getHierarchyConfig(
    config: DendronConfig
  ): { [key: string]: HierarchyConfig } | undefined {
    return ConfigUtils.getPublishing(config).hierarchy;
  }

  static getGithubConfig(config: DendronConfig): GithubConfig | undefined {
    return ConfigUtils.getPublishing(config).github;
  }

  static getGiscusConfig(config: DendronConfig): GiscusConfig | undefined {
    return ConfigUtils.getPublishing(config).giscus;
  }

  static getLogo(config: DendronConfig): string | undefined {
    return ConfigUtils.getPublishing(config).logoPath;
  }

  static getAssetsPrefix(config: DendronConfig): string | undefined {
    return ConfigUtils.getPublishing(config).assetsPrefix;
  }

  static getEnableRandomlyColoredTags(
    config: DendronConfig
  ): boolean | undefined {
    return ConfigUtils.getPublishing(config).enableRandomlyColoredTags;
  }

  static getEnableFrontmatterTags(opts: {
    config: DendronConfig;
    shouldApplyPublishRules: boolean;
  }): boolean | undefined {
    const { config, shouldApplyPublishRules } = opts;

    const publishRule = ConfigUtils.getPublishing(config).enableFrontmatterTags;

    return shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enableFrontmatterTags;
  }

  static getEnableHashesForFMTags(opts: {
    config: DendronConfig;
    shouldApplyPublishRules: boolean;
  }): boolean | undefined {
    const { config, shouldApplyPublishRules } = opts;

    const publishRule = ConfigUtils.getPublishing(config).enableHashesForFMTags;

    return shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enableHashesForFMTags;
  }

  static getEnablePrettlyLinks(config: DendronConfig): boolean | undefined {
    return ConfigUtils.getPublishing(config).enablePrettyLinks;
  }

  static getGATracking(config: DendronConfig): string | undefined {
    return ConfigUtils.getPublishing(config).ga?.tracking;
  }

  static getSiteLastModified(config: DendronConfig): boolean | undefined {
    return ConfigUtils.getPublishing(config).enableSiteLastModified;
  }

  static getSiteLogoUrl(config: DendronConfig): string | undefined {
    const assetsPrefix = ConfigUtils.getAssetsPrefix(config);
    const logo = ConfigUtils.getLogo(config);

    if (logo === undefined) return undefined;

    // Let's allow logos that are hosted off-site/in subdomains by passing in a full URL
    if (isWebUri(logo)) return logo;

    // Otherwise, this has to be an asset. It can't be anywhere else because of backwards compatibility.
    const logoBase = path.basename(logo); // Why just discard the rest of logo? Because that's what code used to do and I'm preserving backwards compatibility
    if (assetsPrefix) {
      const initialSlash = assetsPrefix.startsWith("/") ? "" : "/";
      return `${initialSlash}${assetsPrefix}/assets/${logoBase}`;
    }
    return `/assets/${logoBase}`;
  }

  static getEnablePrettyRefs(
    config: DendronConfig,
    opts?: {
      note?: NotePropsMeta;
      shouldApplyPublishRules?: boolean;
    }
  ): boolean | undefined {
    const override = opts?.note?.config?.global?.enablePrettyRefs;
    if (override !== undefined) return override;

    const publishRule = ConfigUtils.getPublishing(config).enablePrettyRefs;

    return opts?.shouldApplyPublishRules
      ? publishRule
      : ConfigUtils.getPreview(config).enablePrettyRefs;
  }

  /**
   * NOTE: _config currently doesn't have a `global` object. We're keeping it here
   * to make using the API easier when we do add it
   */
  static getEnableChildLinks(
    _config: DendronConfig,
    opts?: { note?: NotePropsMeta }
  ): boolean {
    if (
      opts &&
      opts.note &&
      opts.note.config &&
      opts.note.config.global &&
      !_.isUndefined(opts.note.config.global.enableChildLinks)
    ) {
      return opts.note.config.global.enableChildLinks;
    }
    return true;
  }
  static getEnableBackLinks(
    _config: DendronConfig,
    opts?: { note?: NotePropsMeta; shouldApplyPublishingRules?: boolean }
  ): boolean {
    // check if note has override. takes precedence
    if (
      opts &&
      opts.note &&
      opts.note.config &&
      opts.note.config.global &&
      _.isBoolean(opts.note.config.global.enableBackLinks)
    ) {
      return opts.note.config.global.enableBackLinks;
    }
    // check config value, if enableBacklinks set, then use value set
    const publishConfig = ConfigUtils.getPublishing(_config);
    if (
      ConfigUtils.isDendronPublishingConfig(publishConfig) &&
      opts?.shouldApplyPublishingRules
    ) {
      if (_.isBoolean(publishConfig.enableBackLinks)) {
        return publishConfig.enableBackLinks;
      }
    }
    return true;
  }

  static getHierarchyDisplayConfigForPublishing(config: DendronConfig) {
    const hierarchyDisplay =
      ConfigUtils.getPublishing(config).enableHierarchyDisplay;
    const hierarchyDisplayTitle =
      ConfigUtils.getPublishing(config).hierarchyDisplayTitle;
    return { hierarchyDisplay, hierarchyDisplayTitle };
  }

  static getNonNoteLinkAnchorType(config: DendronConfig) {
    return (
      this.getCommands(config).copyNoteLink.nonNoteFile?.anchorType || "block"
    );
  }

  static getAliasMode(config: DendronConfig) {
    return this.getCommands(config).copyNoteLink.aliasMode;
  }

  static getVersion(config: DendronConfig): number {
    return config.version;
  }

  static getSearchMode(config: DendronConfig): SearchMode {
    const defaultMode = ConfigUtils.getPublishing(config).searchMode;
    return defaultMode || SearchMode.LOOKUP;
  }
  // set
  static setProp<K extends keyof DendronConfig>(
    config: DendronConfig,
    key: K,
    value: DendronConfig[K]
  ): void {
    _.set(config, key, value);
  }

  static setCommandsProp<K extends keyof DendronCommandConfig>(
    config: DendronConfig,
    key: K,
    value: DendronCommandConfig[K]
  ) {
    const path = `commands.${key}`;
    _.set(config, path, value);
  }

  static setWorkspaceProp<K extends keyof DendronWorkspaceConfig>(
    config: DendronConfig,
    key: K,
    value: DendronWorkspaceConfig[K]
  ) {
    const path = `workspace.${key}`;
    _.set(config, path, value);
  }

  static setPublishProp<K extends keyof DendronPublishingConfig>(
    config: DendronConfig,
    key: K,
    value: DendronPublishingConfig[K]
  ) {
    const path = `publishing.${key}`;
    _.set(config, path, value);
  }

  /**
   * Set properties under the publishing.github namaspace (v5+ config)
   */
  static setGithubProp<K extends keyof GithubConfig>(
    config: DendronConfig,
    key: K,
    value: GithubConfig[K]
  ) {
    const path = `publishing.github.${key}`;
    _.set(config, path, value);
  }

  static isDendronPublishingConfig(
    config: unknown
  ): config is DendronPublishingConfig {
    return _.has(config, "enableBackLinks");
  }

  static overridePublishingConfig(
    config: DendronConfig,
    value: DendronPublishingConfig
  ) {
    return {
      ...config,
      publishing: value,
    };
  }

  static unsetProp<K extends keyof DendronConfig>(
    config: DendronConfig,
    key: K
  ) {
    _.unset(config, key);
  }

  static unsetPublishProp<K extends keyof DendronPublishingConfig>(
    config: DendronConfig,
    key: K
  ) {
    const path = `publishing.${key}`;
    _.unset(config, path);
  }

  static setDuplicateNoteBehavior(
    config: DendronConfig,
    value: DuplicateNoteBehavior
  ): void {
    ConfigUtils.setPublishProp(
      config,
      "duplicateNoteBehavior",
      value as DuplicateNoteBehavior
    );
  }

  static unsetDuplicateNoteBehavior(config: DendronConfig): void {
    ConfigUtils.unsetPublishProp(config, "duplicateNoteBehavior");
  }

  static setVaults(config: DendronConfig, value: DVault[]): void {
    ConfigUtils.setWorkspaceProp(config, "vaults", value);
  }

  /** Finds the matching vault in the config, and uses the callback to update it. */
  static updateVault(
    config: DendronConfig,
    vaultToUpdate: DVault,
    updateCb: (vault: DVault) => DVault
  ): void {
    ConfigUtils.setVaults(
      config,
      ConfigUtils.getVaults(config).map((configVault) => {
        if (!VaultUtils.isEqualV2(vaultToUpdate, configVault))
          return configVault;
        return updateCb(configVault);
      })
    );
  }

  static setNoteLookupProps<K extends keyof NoteLookupConfig>(
    config: DendronConfig,
    key: K,
    value: NoteLookupConfig[K]
  ) {
    const path = `commands.lookup.note.${key}`;
    _.set(config, path, value);
  }

  static setJournalProps<K extends keyof JournalConfig>(
    config: DendronConfig,
    key: K,
    value: JournalConfig[K]
  ) {
    const path = `workspace.journal.${key}`;
    _.set(config, path, value);
  }

  static setScratchProps<K extends keyof ScratchConfig>(
    config: DendronConfig,
    key: K,
    value: ScratchConfig[K]
  ) {
    const path = `workspace.scratch.${key}`;
    _.set(config, path, value);
  }

  static setHooks(config: DendronConfig, value: DHookDict) {
    ConfigUtils.setWorkspaceProp(config, "hooks", value);
  }

  static setPreviewProps<K extends keyof DendronPreviewConfig>(
    config: DendronConfig,
    key: K,
    value: DendronPreviewConfig[K]
  ) {
    const path = `preview.${key}`;
    _.set(config, path, value);
  }

  static setNonNoteLinkAnchorType(
    config: DendronConfig,
    value: NonNoteFileLinkAnchorType
  ) {
    _.set(config, "commands.copyNoteLink.nonNoteFile.anchorType", value);
  }

  static setAliasMode(config: DendronConfig, aliasMode: "title" | "none") {
    _.set(config, "commands.copyNoteLink.aliasMode", aliasMode);
  }

  static configIsValid(opts: {
    clientVersion: string;
    configVersion: number | undefined;
  }): ConfigVaildationResp {
    const { clientVersion, configVersion } = opts;

    if (_.isUndefined(configVersion)) {
      throw new DendronError({
        message:
          "Cannot determine config version. Please make sure the field 'version' is present and correct",
        severity: ERROR_SEVERITY.FATAL,
      });
    }

    const minCompatClientVersion =
      CONFIG_TO_MINIMUM_COMPAT_MAPPING[configVersion].clientVersion;

    if (_.isUndefined(minCompatClientVersion)) {
      throw new DendronError({
        message: ErrorMessages.formatShouldNeverOccurMsg(
          "Cannot find minimum compatible client version."
        ),
        severity: ERROR_SEVERITY.FATAL,
      });
    }

    const minCompatConfigVersion = _.findLastKey(
      CONFIG_TO_MINIMUM_COMPAT_MAPPING,
      (ent) => {
        return semver.lte(ent.clientVersion, clientVersion);
      }
    );

    if (_.isUndefined(minCompatConfigVersion)) {
      throw new DendronError({
        message: ErrorMessages.formatShouldNeverOccurMsg(
          "cannot find minimum compatible config version."
        ),
        severity: ERROR_SEVERITY.FATAL,
      });
    }

    const clientVersionCompatible = semver.lte(
      minCompatClientVersion,
      clientVersion
    );

    const isSoftMapping = CompatUtils.isSoftMapping({
      configVersion: Number(minCompatConfigVersion),
    });

    const configVersionCompatible =
      Number(minCompatConfigVersion) <= configVersion;

    const isValid = clientVersionCompatible && configVersionCompatible;
    if (!isValid) {
      const reason = clientVersionCompatible ? "config" : "client";
      return {
        isValid,
        reason,
        isSoftMapping,
        minCompatClientVersion,
        minCompatConfigVersion,
      };
    } else {
      return { isValid, minCompatClientVersion, minCompatConfigVersion };
    }
  }

  static detectMissingDefaults(opts: {
    config: Partial<DendronConfig>;
    defaultConfig?: DendronConfig;
  }): {
    needsBackfill: boolean;
    backfilledConfig: DendronConfig;
  } {
    const { config } = opts;
    const configDeepCopy = _.cloneDeep(config);
    let { defaultConfig } = opts;
    if (defaultConfig === undefined) {
      defaultConfig = ConfigUtils.genDefaultConfig();
    }
    const backfilledConfig = _.defaultsDeep(config, defaultConfig);
    return {
      needsBackfill: !_.isEqual(backfilledConfig, configDeepCopy),
      backfilledConfig,
    };
  }

  static detectDeprecatedConfigs(opts: {
    config: Partial<DendronConfig>;
    deprecatedPaths: string[];
  }): string[] {
    const { config, deprecatedPaths } = opts;
    const foundDeprecatedPaths = deprecatedPaths.filter((path) =>
      _.has(config, path)
    );

    if (foundDeprecatedPaths.length === 0) {
      return [];
    }
    return foundDeprecatedPaths;
  }

  static getConfigDescription = (conf: string) => {
    //@ts-ignore: TODO: fix this
    return _.get(DENDRON_CONFIG, conf)?.desc;
  };

  /**
   * Given an config object and an optional array of lodash property path,
   * omit the properties from the object and flatten it
   * The result will be a flat array of path-value pairs
   *
   * Each pair will contain a path and a value.
   * The value is either a primitive value, or a stringified array.
   *
   * If comparing the array value of a config is unnecessary,
   * make sure to add it to the omit path.
   */
  static flattenConfigObject(opts: { obj: Object; omitPaths?: string[] }) {
    const { obj, omitPaths } = opts;
    const objDeepCopy = _.cloneDeep(obj);
    if (omitPaths && omitPaths.length > 0) {
      omitPaths.forEach((path) => {
        _.unset(objDeepCopy, path);
      });
    }

    const accumulator: { path: string; value: any }[] = [];
    const flattenToPathValuePairs = (opts: {
      obj: Object;
      parent?: string;
    }) => {
      const { obj, parent } = opts;
      const entries = _.entries(obj);
      entries.forEach((entry) => {
        const [key, value] = entry;
        const pathSoFar = `${parent ? `${parent}.` : ""}`;
        if (_.isObject(value) && !_.isArrayLikeObject(value)) {
          flattenToPathValuePairs({
            //@ts-ignore: TODO: fix this
            obj: _.get(obj, key),
            parent: `${pathSoFar}${key}`,
          });
        } else if (_.isArrayLikeObject(value)) {
          accumulator.push({
            path: `${pathSoFar}${key}`,
            value: JSON.stringify(value),
          });
        } else {
          accumulator.push({
            path: `${pathSoFar}${key}`,
            value,
          });
        }
      });
    };
    flattenToPathValuePairs({ obj: objDeepCopy });
    return accumulator;
  }

  /**
   * Given a config, find the difference compared to the default.
   *
   * This is used to track changes from the default during activation.
   */
  static findDifference(opts: { config: DendronConfig }) {
    const { config } = opts;

    const defaultConfig = ConfigUtils.genDefaultConfig();
    const omitPaths = [
      "workspace.workspaces",
      "workspace.vaults",
      "workspace.seeds",
      "dev",
    ];

    const flatConfigObject = ConfigUtils.flattenConfigObject({
      obj: config,
      omitPaths,
    });
    const flatDefaultConfigObject = ConfigUtils.flattenConfigObject({
      obj: defaultConfig,
      omitPaths,
    });
    const diff = _.differenceWith(
      flatConfigObject,
      flatDefaultConfigObject,
      _.isEqual
    );
    return diff;
  }

  /**
   * Parses an unkown input into a DendronConfig
   * @param input
   */

  static parse(input: unknown): Result<DendronConfig, IDendronError> {
    const schema = schemaForType<{ publishing: DendronPublishingConfig }>()(
      z
        .object({
          version: z.number(),
          dev: z.object({}).passthrough().optional(), // TODO DendronDevConfig;
          commands: z.object({}).passthrough(), // TODO DendronCommandConfig;
          workspace: z.object({}).passthrough(), // TODO DendronWorkspaceConfig;
          preview: z.object({}).passthrough(), // TODO DendronPreviewConfig;
          publishing: publishingSchema,
          global: z.object({}).passthrough().optional(), // TODO DendronGlobalConfig;
        })
        .passthrough()
    );

    return parse(schema, input, "Invalid Dendron Config").map((value) => {
      // TODO remove once all properties are defined in the schema, because that the parse will have set all default values for us already.
      return _.defaultsDeep(
        value,
        ConfigUtils.genDefaultConfig()
      ) as DendronConfig;
    });
  }
}
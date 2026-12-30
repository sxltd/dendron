
export type NoteRefsOptsV2 = {
  prettyRefs?: boolean;
  wikiLinkOpts?: WikiLinksOpts;
};

export type WikiLinksOpts = {
  convertObsidianLinks?: boolean;
  useId?: boolean;
  prefix?: string;
  convertLinks?: boolean;
};

export type DendronPubOpts = NoteRefsOptsV2 & {
  assetsPrefix?: string;
  insertTitle?: boolean;
  /**
   * Don't publish pages that are dis-allowd by dendron.yml
   */
  transformNoPublish?: boolean;
  /** Don't display randomly generated colors for tags, only display color if it's explicitly set by the user. */
  noRandomlyColoredTags?: boolean;
};
type PluginOpts = CompilerOpts;
type CompilerOpts = {
  convertObsidianLinks?: boolean;
  useId?: boolean;
  prefix?: string;
  convertLinks?: boolean;
};

export { PluginOpts as WikiLinksOpts };

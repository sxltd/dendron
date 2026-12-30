import {
  DVault,
  DendronConfig,
  NoteDicts,
  NotePropsMeta,
  ProcFlavor,
} from "@sxltd/common-all";
// @ts-ignore
import rehypePrism from "@mapbox/rehype-prism";
// @ts-ignore
import mermaid from "@sxltd/remark-mermaid";
import _ from "lodash";
// @ts-ignore
import variables from "remark-variables";
// @ts-ignore
import katex from "rehype-katex";
import { Processor } from "unified";
import { DendronASTDest } from "./types2";
import { DendronPubOpts, WikiLinksOpts } from "./remark/opts";
import { BacklinkOpts } from "./remark/opts";


export { ProcFlavor };


/**
 * What mode a processor should run in
 */
export enum ProcMode {
  /**
   * Expect no properties from {@link ProcDataFullV5} when running the processor
   */
  NO_DATA = "NO_DATA",
  /**
   * Expect all properties from {@link ProcDataFullV5} when running the processor
   */
  FULL = "all data",
  /**
   * Running processor in import mode. Notes don't exist. Used for import pods like {@link MarkdownPod}
   * where notes don't exist in the engine prior to import.
   */
  IMPORT = "IMPORT",
}

/**
 * Options for how processor should function
 */
export type ProcOptsV5 = {
  /**
   * Determines what information is passed in to `Proc`
   */
  mode: ProcMode;
  /**
   * Don't attach compiler if `parseOnly`
   */
  parseOnly?: boolean;
  /**
   * Are we using specific variant of processor
   */
  flavor?: ProcFlavor;
};

/**
 * Data from the processor
 */
export type ProcDataFullV5 = {
  // main properties that are configured when processor is created
  vault: DVault;
  fname: string;
  dest: DendronASTDest;
  wsRoot: string;
  vaults: DVault[];

  // derived: unless passed in, these come from engine or are set by
  // other unified plugins
  config: DendronConfig;
  insideNoteRef?: boolean;

  fm?: any;
  /**
   * Keep track of current note ref level
   */
  noteRefLvl: number;

  noteToRender: NotePropsMeta;
  noteCacheForRenderDict?: NoteDicts;
};

/**
 * Data to initialize the processor
 */
export type ProcDataFullOptsV5 = {
  vault: DVault;
  fname: string;
  dest: DendronASTDest;
  config: DendronConfig;
  vaults?: DVault[];

  /**
   * Check to see if we are in a note reference.
   */
  insideNoteRef?: boolean;
  /**
   * frontmatter variables exposed for substitution
   */
  fm?: any;
  wikiLinksOpts?: WikiLinksOpts;
  publishOpts?: DendronPubOpts;
  backlinkHoverOpts?: BacklinkOpts;
  wsRoot?: string;
  noteToRender: NotePropsMeta;
  noteCacheForRenderDict?: NoteDicts;
};

export class ProcDataUtils {

  static getProcData(proc: Processor): ProcDataFullV5 {
    const _data = proc.data("dendronProcDatav5") as ProcDataFullV5;
    return _data || {};
  }

  static getProcOpts(proc: Processor): ProcOptsV5 {
    const _data = proc.data("dendronProcOptsv5") as ProcOptsV5;
    return _data || {};
  }

  static shouldApplyPublishingRules(proc: Processor): boolean {
    return (
      this.getProcData(proc).dest === DendronASTDest.HTML &&
      this.getProcOpts(proc).flavor === ProcFlavor.PUBLISHING
    );
  }

  static isV5Active(proc: Processor) {
    return !_.isUndefined(ProcDataUtils.getProcOpts(proc).mode);
  }

}
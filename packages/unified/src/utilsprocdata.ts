import {
  DVault,
  DendronConfig,
  NoteDicts,
  NotePropsMeta,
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

export class ProcDataUtils {

  static getProcData(proc: Processor): ProcDataFullV5 {
    const _data = proc.data("dendronProcDatav5") as ProcDataFullV5;
    return _data || {};
  }

}
import {
  DendronConfig,
  DNoteRefLinkRaw,
  DVault,
} from "@sxltd/common-all";
import { Heading, Image, Root } from "mdast";
import { Processor } from "unified";
import { DendronPubOpts } from "./remark/dendronPub";
import { WikiLinksOpts } from "./remark/wikiLinks";
import { DendronASTNode, DendronASTTypes, DendronASTDest, WikiLinkDataV4 } from "./types2";

export { Node as UnistNode } from "unist";
export { VFile } from "vfile";
export { Processor };


// --- General

export type DendronASTRoot = Root & {
  children: DendronASTNode;
};

export type WikiLinkProps = {
  alias: string;
  value: string;
  anchorHeader?: string;
};


export enum VaultMissingBehavior {
  FALLBACK_TO_ORIGINAL_VAULT,
  THROW_ERROR,
}

export type DendronASTData = {
  dest: DendronASTDest;
  vault: DVault;
  fname: string;
  wikiLinkOpts?: WikiLinksOpts;
  config: DendronConfig;
  overrides?: Partial<DendronPubOpts>;
  shouldApplyPublishRules?: boolean;
  /**
   * Inidicate that we are currently inside a note ref
   */
  insideNoteRef?: boolean;
};

// --- NODES



export type RehypeLinkData = WikiLinkDataV4 & {
  hName: string;
};



export type NoteRefNoteRawV4 = Omit<DendronASTNode, "children"> & {
  type: DendronASTTypes.REF_LINK_V2;
  value: string;
  data: NoteRefDataRawV4;
};


export type NoteRefDataRawV4 = {
  link: DNoteRefLinkRaw;
  vaultName?: string;
};

export type BlockAnchor = DendronASTNode & {
  type: DendronASTTypes.BLOCK_ANCHOR;
  id: string;
};





export type Anchor = BlockAnchor | Heading;

export type ExtendedImage = DendronASTNode &
  Image & {
    /** User provided props, to set things like width and height. */
    props: { [key: string]: any };
  };

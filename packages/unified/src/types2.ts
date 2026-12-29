import {
  NoteProps,
  DendronASTDest,
} from "@sxltd/common-all";
import { Parent } from "mdast";

export { DendronASTDest };


export type DendronASTNode = Parent & {
  notes?: NoteProps[];
  children?: Parent["children"] | DendronASTNode[];
};

export enum DendronASTTypes {
  WIKI_LINK = "wikiLink",
  REF_LINK_V2 = "refLinkV2",
  BLOCK_ANCHOR = "blockAnchor",
  HASHTAG = "hashtag",
  USERTAG = "usertag",
  EXTENDED_IMAGE = "extendedImage",
  // Not dendron-specific, included here for convenience
  ROOT = "root",
  HEADING = "heading",
  LIST = "list",
  LIST_ITEM = "listItem",
  PARAGRAPH = "paragraph",
  TEXT = "text",
  TABLE = "table",
  TABLE_ROW = "tableRow",
  TABLE_CELL = "tableCell",
  IMAGE = "image",
  FRONTMATTER = "yaml",
  LINK = "link",
  CODE = "code",
  INLINE_CODE = "inlineCode",
  FOOTNOTE_DEFINITION = "footnoteDefinition",
  FOOTNOTE_REFERENCE = "footnoteReference",
  HTML = "html",
  YAML = "yaml",
}
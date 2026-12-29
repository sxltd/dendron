import {
  NoteProps,
} from "@sxltd/common-all";

import { Parent } from "mdast";


export type DendronASTNode = Parent & {
  notes?: NoteProps[];
  children?: Parent["children"] | DendronASTNode[];
};
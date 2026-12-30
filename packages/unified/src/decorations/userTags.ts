import { position2VSCodeRange } from "@sxltd/common-all";
import { UserTag } from "../types2";
import { Decorator } from "./utils";
import { linkedNoteType } from "./wikilinks";
import { DecorationWikilink } from "./types";

export const decorateUserTag: Decorator<UserTag, DecorationWikilink> = async (
  opts
) => {
  const { node: userTag, engine, config } = opts;
  const position = userTag.position;

  const { type, errors } = await linkedNoteType({
    fname: userTag.fname,
    engine,
    vaults: config.workspace?.vaults ?? [],
  });

  const decoration: DecorationWikilink = {
    type,
    range: position2VSCodeRange(position),
  };

  return {
    decorations: [decoration],
    errors,
  };
};

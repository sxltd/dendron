import {
  DNoteRefLink,
  NotePropsMeta,
  Decoration,
  DECORATION_TYPES,
} from "@sxltd/common-all";
export { DECORATION_TYPES } from "@sxltd/common-all";
export type { Decoration };



export type DecorationWikilink = WikiLinkDecorator | NoteRefDecorator;

export type WikiLinkDecorator = Decoration & {
  type: DECORATION_TYPES.wikiLink | DECORATION_TYPES.brokenWikilink;
};

export type NoteRefDecorator = Required<
  Decoration<{ link: DNoteRefLink; noteMeta?: NotePropsMeta }>
> & {
  type: DECORATION_TYPES.noteRef | DECORATION_TYPES.brokenNoteRef;
};
import _ from "lodash";
import { PodClassEntryV4, PodItemV4 } from "./types";

export * from "./builtin";
export * from "./types";
export * from "./podutils"

export const podClassEntryToPodItemV4 = (p: PodClassEntryV4): PodItemV4 => {
  return {
    id: p.id,
    description: p.description,
    podClass: p,
  };
};

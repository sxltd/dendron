import { IDendronError } from "../errorcommon";

export type RespV3ErrorResp = {
  error: IDendronError;
  data?: never;
};

export type RespV3SuccessResp<T> = {
  error?: never;
  data: T;
};

/**
 * This lets us use a discriminated union to see if result has error or data
 *
 * If you need to make sure it is an error (or a success),
 * use {@link ErrorUtils.isErrorResp} type guard to help typescript narrow it down.
 */
export type RespV3<T> = RespV3ErrorResp | RespV3SuccessResp<T>;
import { StatusCodes } from "http-status-codes";
import { ERROR_SEVERITY } from "./constants/enum";

export type DendronErrorProps<TCode = StatusCodes | undefined> = {
  /**
   * Arbitrary payload
   */
  payload?: any;

  /**
   * See {@link ERROR_SEVERITY}
   */
  severity?: ERROR_SEVERITY;

  /**
   * Optional HTTP status code for error
   */
  code?: TCode;

  /**
   * @deprecated - should only used in DendronServerError
   * Custom status errors
   */
  status?: string;

  /**
   * Inner Error object
   */
  innerError?: Error;
} & Error;

export type IDendronError<TCode = StatusCodes | undefined> =
  DendronErrorProps<TCode>;
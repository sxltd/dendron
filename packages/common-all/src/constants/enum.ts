export enum ERROR_STATUS {
  BACKUP_FAILED = "backup_failed",
  NODE_EXISTS = "node_exists",
  NO_SCHEMA_FOUND = "no_schema_found",
  NO_ROOT_SCHEMA_FOUND = "no_root_schema_found",
  MISSING_SCHEMA = "missing_schema",
  NO_ROOT_NOTE_FOUND = "no_root_note_found",
  BAD_PARSE_FOR_SCHEMA = "bad_parse_for_schema",
  NO_PARENT_FOR_NOTE = "no_parent_for_note",
  CANT_DELETE_ROOT = "no_delete_root_node",
  // --- 400, client errors
  // Bucket
  BAD_PARSE_FOR_NOTE = "bad_parse_for_note",
  ENGINE_NOT_SET = "no_engine_set",
  // 401
  NOT_AUTHORIZED = "not_authorized",
  // 402
  DOES_NOT_EXIST = "does_not_exist_error",
  INVALID_CONFIG = "invalid_config",
  INVALID_STATE = "invalid_state",
  // --- 500
  UNKNOWN = "unknown",

  // storage layer errors
  CONTENT_NOT_FOUND = "content_not_found",
  WRITE_FAILED = "write_failed",
  DELETE_FAILED = "delete_failed",
  RENAME_FAILED = "rename_failed",
}

/**
 * Labels whether error is recoverable or not
 */
export enum ERROR_SEVERITY {
  MINOR = "minor",
  FATAL = "fatal",
}
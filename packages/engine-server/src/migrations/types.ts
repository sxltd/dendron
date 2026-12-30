import {
  DendronConfig,
  DendronError,
  WorkspaceSettings,
} from "@sxltd/common-all";
import { IWorkspaceService } from "../workspace/workspaceServiceInterface";

export type MigrateFunction = (opts: {
  dendronConfig: DendronConfig;
  wsConfig?: WorkspaceSettings;
  wsService: IWorkspaceService;
}) => Promise<{
  error?: DendronError;
  data: {
    dendronConfig: DendronConfig;
    wsConfig?: WorkspaceSettings;
  };
}>;

export type MigrationChangeSet = {
  name: string;
  func: MigrateFunction;
};

export type Migrations = {
  version: string;
  changes: MigrationChangeSet[];
};

export type MigrationChangeSetStatus = {
  error?: DendronError;
  data: {
    version: string;
    changeName: string;
    status: "ok" | "error";
    dendronConfig: DendronConfig;
    wsConfig?: WorkspaceSettings;
  };
};

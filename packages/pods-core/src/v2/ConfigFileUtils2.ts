
export class ConfigFileUtils2 {
  static createExportConfig<T>(opts: { required: (keyof T)[]; properties: T }) {
    return {
      type: "object",
      required: ["podId", "podType", ...opts.required],
      properties: {
        podId: {
          description: "configuration ID",
          type: "string",
        },
        description: {
          description: "optional description for the pod",
          type: "string",
          nullable: true,
        },
        exportScope: {
          description: "export scope of the pod.",
          type: "string",
          note: "When a setting is missing from this config, you will get a UI prompt to select a value for that setting while running the export pod. For this particular exportScope setting, if you would rather not be prompted and always have the same exportScope, simply uncomment the line below.",
        },
        podType: {
          description: "type of pod",
          type: "string",
        },
        ...opts.properties,
      },
    };
  }
}
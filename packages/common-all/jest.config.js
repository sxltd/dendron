const commonConfig = {
  clearMocks: true,
  moduleFileExtensions: ["ts", "tsx", "js", "json"],
  modulePathIgnorePatterns: ["lib", "build", "docs"],
  notify: true,
  notifyMode: "always",
  snapshotSerializers: ["jest-serializer-path"],
  testPathIgnorePatterns: ["utils.ts"],
  transformIgnorePatterns: [
    // These are ESM modules that need to be transpiled before Jest can run them
    "/node_modules/(?!(d3.*|internmap|delaunator|robust-predicates)/)",
  ],
  setupFiles: ["./jest.setup.js"],
};

module.exports = {
  coverageDirectory: "coverage",
  coverageReporters: ["text", "clover"],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  ...commonConfig,
  projects: [
    {
      displayName: "common-all",
      testMatch: [
        "<rootDir>/__tests__/**/*.spec.[jt]s?(x)",
      ],
      ...commonConfig,
      testEnvironment: "node",
    }
  ],
};

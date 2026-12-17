const base = require('../../jest.setup.js');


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
  ...base,
  projects: [
    {
      displayName: "common-all",
      testMatch: [
        "<rootDir>/__tests__/**/*.spec.[jt]s?(x)",
      ],
      ...base,
      testEnvironment: "node",
    }
  ],
};

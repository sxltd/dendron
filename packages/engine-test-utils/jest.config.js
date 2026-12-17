const base = require('../../jest.config.js');


module.exports = {
  ...base,
  projects: [
    {
      testMatch: [
        "<rootDir>/**/?(*.)+(spec|test).[jt]s?(x)",
        // see https://github.com/facebook/jest/issues/7914
        "<rootDir>/**/__tests__/**/*.[jt]s?(x)",
        "<rootDir>/**/*(*.)@(spec|test).[tj]s?(x)",
      ],
      ...base,
      testEnvironment: "node",
    }
  ],
};

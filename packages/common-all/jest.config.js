const base = require('../../jest.setup.js');


module.exports = {
  ...base,
  projects: [
    {
      displayName: "common-all",
      testMatch: [
        "<rootDir>/__tests__/**/*.spec.[jt]s?(x)",
      ],
      testEnvironment: "node",
      ...base
    }
  ],
};

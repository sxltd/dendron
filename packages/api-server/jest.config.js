const base = require('../../jest.config.js');


module.exports = {
  ...base,
  projects: [
    {
      testMatch: [
        "<rootDir>/**/__tests__/**/*.[jt]s?(x)",
      ],
      testEnvironment: "node",
      ...base
    }
  ],
};

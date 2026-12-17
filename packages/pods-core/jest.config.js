const base = require('../../jest.config.js');


module.exports = {
  ...base,
  projects: [
    {
      testMatch: [
        "<rootDir>/**/__tests__/**/*.(spec|test).[jt]s?(x)",
      ],
      testEnvironment: "node",
      ...base
    }
  ],
};

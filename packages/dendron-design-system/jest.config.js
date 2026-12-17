const base = require('../../jest.setup.js');


module.exports = {
  ...base,
  projects: [
    {
      testMatch: [
        "<rootDir>/**/?(*.)+(spec|test).[jt]s?(x)",
      ],
      testEnvironment: "jsdom",
      ...base
    }
  ],
};

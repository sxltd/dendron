/* eslint-disable no-console */

const path = require("path");
/**
 * The export globalSetup function will build our application by spawning a new process that runs `npm run build`.
 * This enables our tests to later start one instance of the production build per spec file.
 *
 * The global setup also sets a new PLAYWRIGHT environment variable to true.
 */
async function globalSetup() {
  process.env.PLAYWRIGHT = "1";
}
export default globalSetup;

The Dockerfile in this folder is used for building an image for `dendron-cli` that allows for testing of the cli in an isolated environment.
This is necessary due to how nextjs and node satisfy dependencies; walking the parent directories while searching for `node_modules` causes compile errors.
Running in a container avoids this.
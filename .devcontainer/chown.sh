#!/usr/bin/env bash


sudo chown $(id -u):$(id -g) node_modules
sudo chown $(id -u):$(id -g) packages/api-server/node_modules
sudo chown $(id -u):$(id -g) packages/common-all/node_modules
sudo chown $(id -u):$(id -g) packages/common-assets/node_modules
sudo chown $(id -u):$(id -g) packages/common-frontend/node_modules
sudo chown $(id -u):$(id -g) packages/common-server/node_modules
sudo chown $(id -u):$(id -g) packages/common-test-utils/node_modules
sudo chown $(id -u):$(id -g) packages/dendron-cli/node_modules
sudo chown $(id -u):$(id -g) packages/dendron-design-system/node_modules
sudo chown $(id -u):$(id -g) packages/dendron-plugin-views/node_modules
sudo chown $(id -u):$(id -g) packages/dendron-viz/node_modules
sudo chown $(id -u):$(id -g) packages/engine-server/node_modules
sudo chown $(id -u):$(id -g) packages/engine-test-utils/node_modules
sudo chown $(id -u):$(id -g) packages/generator-dendron/node_modules
sudo chown $(id -u):$(id -g) packages/nextjs-template/node_modules
sudo chown $(id -u):$(id -g) packages/nodep-test-utils/node_modules
sudo chown $(id -u):$(id -g) packages/plugin-core/node_modules
sudo chown $(id -u):$(id -g) packages/plugin-extension/node_modules
sudo chown $(id -u):$(id -g) packages/pods-core/node_modules
sudo chown $(id -u):$(id -g) packages/unified/node_modules

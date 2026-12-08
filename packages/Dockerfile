FROM node:18-alpine
RUN apk add --no-cache git
# make all @sxltd/* packages resolve to localhost
# this will fail unless the package is already being installed, which is intentional
RUN npm config set @sxltd:registry http://127.0.0.1:1
WORKDIR /app
RUN npm init -y  
# allow npm to be reached for airtable and remark, as they are not part of the monorepo
RUN npm pkg set overrides.@sxltd/airtable=https://registry.npmjs.org/@sxltd/airtable/-/airtable-0.11.1.tgz
RUN npm pkg set overrides.@sxltd/remark-mermaid=https://registry.npmjs.org/@sxltd/remark-mermaid/-/remark-mermaid-0.4.0.tgz
COPY --parents **/*.tgz .
RUN ls -la /app
# fail fast in case a package required isn't installed
RUN npm install ./packages/*/*.tgz \
    --no-save \
    --fetch-retries=0 \
    --fetch-timeout=10000 \
    --fetch-retry-mintimeout=1000 \
    --fetch-retry-maxtimeout=2000 \
    --loglevel=http \
    --replace-registry-host=never
RUN npm cache clean --force
ENTRYPOINT ["npx", "@sxltd/dendron-cli"]
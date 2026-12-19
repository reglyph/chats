ARG PLAYWRIGHT_VERSION
ARG NODE_VERSION
FROM node:${NODE_VERSION}-bookworm-slim AS runtime
FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble

# Use the project's Node and bundled npm alongside Playwright's browsers.
COPY --from=runtime /usr/local/bin/node /opt/node/bin/node
COPY --from=runtime /usr/local/lib/node_modules/npm /opt/node/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /opt/node/bin/npm
ENV PATH="/opt/node/bin:${PATH}"
RUN node --version && npm --version

# ChatContainer's Linux snapshots use DejaVu Sans for text metrics.
RUN apt-get update \
    && apt-get install -y --no-install-recommends fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /playwright-test-runner

COPY package.json package-lock.json ./

RUN npm ci --ignore-scripts --no-audit --no-fund

ENV IS_DOCKER=1 CI=1
ENTRYPOINT ["npm", "run", "playwright", "--"]

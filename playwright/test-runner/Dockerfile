ARG PLAYWRIGHT_VERSION
FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble

WORKDIR /playwright-test-runner

COPY package.json package-lock.json ./

RUN npm ci --ignore-scripts --no-audit --no-fund

ENV IS_DOCKER=1 CI=1
ENTRYPOINT ["npm", "run", "playwright", "--"]

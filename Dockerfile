FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY scripts/monaco-assets.mjs ./scripts/monaco-assets.mjs
ARG NPM_LOGLEVEL=notice
RUN --mount=type=cache,id=codenothic-npm,target=/root/.npm \
    npm_command=install; \
    if [ -f package-lock.json ]; then npm_command=ci; fi; \
    npm "$npm_command" --prefer-offline --no-audit --no-fund --loglevel="$NPM_LOGLEVEL"

FROM dependencies AS build
COPY . .
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_GATEWAY_URL
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY NEXT_PUBLIC_GATEWAY_URL=$NEXT_PUBLIC_GATEWAY_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM dependencies AS services
COPY --from=docker:28-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --chown=node:node . .
RUN ./node_modules/.bin/prisma generate
USER node
CMD ["npm", "run", "worker"]

FROM dependencies AS web
COPY --from=build --chown=node:node /app /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
USER node
EXPOSE 3000
CMD ["npm", "run", "start"]

# Frontend (Next.js) image
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
# React 19 with deps that still declare React 18 peers (e.g. vaul) requires legacy resolution.
RUN npm ci --legacy-peer-deps

COPY . .

# NEXT_PUBLIC_* vars are inlined at build time, so pass it as a build arg.
ARG NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
ENV NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL

RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app ./

EXPOSE 3000

CMD ["npm", "start"]

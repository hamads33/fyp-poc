FROM node:20-alpine AS build
WORKDIR /app
COPY sample-server.js ./
RUN chmod +x sample-server.js

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/sample-server.js ./sample-server.js
EXPOSE 3000
CMD [\"node\",\"sample-server.js\"]
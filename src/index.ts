import "dotenv/config";

const port = process.env["PORT"] ?? "3000";
const env = process.env["NODE_ENV"] ?? "development";

console.warn(`Starting server on port ${port} (${env})`);

// Entry point - server implementation goes here

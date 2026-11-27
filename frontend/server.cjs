const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const backendUrl = process.env.BACKEND_URL;
const root = path.resolve(".");
const contentTypes = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript"};
const readRequestBody = (request) => new Promise((resolve, reject) => {
  const chunks = [];
  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", () => resolve(Buffer.concat(chunks)));
  request.on("error", reject);
});

const server = http.createServer(async (request, response) => {
  if (request.url === "/api/health") {
    try {
      const backendResponse = await fetch(`${backendUrl}/health`);
      const body = await backendResponse.text();
      response.writeHead(backendResponse.status, {"Content-Type": "application/json"});
      response.end(body);
    } catch (error) {
      response.writeHead(503, {"Content-Type": "application/json"});
      response.end(JSON.stringify({status: "error", message: "Backend is unavailable"}));
    }
    return;
  }
  if (request.url.startsWith("/api/inspirations") || request.url.startsWith("/api/sources")) {
    try {
      const requestBody = ["GET", "HEAD"].includes(request.method) ? undefined : await readRequestBody(request);
      const backendResponse = await fetch(`${backendUrl}${request.url}`, {
        method: request.method,
        headers: {"Content-Type": request.headers["content-type"] || "application/json"},
        body: requestBody,
        duplex: "half",
      });
      const body = await backendResponse.text();
      response.writeHead(backendResponse.status, {"Content-Type": "application/json"});
      response.end(body);
    } catch (error) {
      response.writeHead(503, {"Content-Type": "application/json"});
      response.end(JSON.stringify({error: "Backend is unavailable"}));
    }
    return;
  }
  const requestedPath = request.url.split("?")[0];
  const filePath = requestedPath === "/" ? path.join(root, "index.html")
    : requestedPath === "/styles.css" ? path.join(root, "styles.css")
    : path.join(root, "dist", requestedPath);
  if (fs.existsSync(filePath) && filePath !== path.join(root, "index.html")) {
    response.writeHead(200, {"Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream"});
    fs.createReadStream(filePath).pipe(response);
    return;
  }
  if (requestedPath === "/health" || requestedPath === "/") {
    response.writeHead(200, {"Content-Type": "text/html; charset=utf-8"});
    response.end(fs.readFileSync(path.join(root, "index.html")));
    return;
  }
  response.writeHead(404);
  response.end();
});

server.listen(5173, "0.0.0.0");

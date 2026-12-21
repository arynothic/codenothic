import { createServer } from "node:http";
import { Server } from "socket.io";
import { eventChannel, liveEventSchema } from "../../src/lib/events";
import { redisConnection } from "../../src/lib/redis";
import { verifyTicket } from "../../src/lib/realtime-ticket";

const origin = process.env.APP_ORIGIN;
if (!origin) throw new Error("APP_ORIGIN is required");
const port = Number(process.env.GATEWAY_PORT ?? 4001);
const subscriber = redisConnection(true);
const http = createServer((request, response) => {
  response.writeHead(request.url === "/health" && subscriber.status === "ready" ? 200 : 503, { "Content-Type": "text/plain" });
  response.end(subscriber.status);
});
const io = new Server(http, {
  transports: ["websocket"],
  cors: { origin, credentials: true },
  allowRequest: (request, done) => done(null, request.headers.origin === origin),
  maxHttpBufferSize: 4096,
});

io.use(async (socket, next) => {
  try {
    if (subscriber.status !== "ready") throw new Error("Event transport unavailable");
    const ticket: unknown = socket.handshake.auth.ticket;
    if (typeof ticket !== "string") throw new Error("Missing ticket");
    socket.data.userId = await verifyTicket(ticket);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  void socket.join(`user:${socket.data.userId}`);
  const timer = setTimeout(() => socket.disconnect(true), 5 * 60_000);
  socket.once("disconnect", () => clearTimeout(timer));
});

subscriber.on("message", (channel, value) => {
  if (channel !== eventChannel) return;
  try {
    const event = liveEventSchema.parse(JSON.parse(value));
    if (event.userId) io.to(`user:${event.userId}`).emit("event", event);
    else io.emit("event", event);
  } catch (error) {
    console.error("Invalid realtime event", error);
  }
});
subscriber.on("close", () => io.disconnectSockets(true));
await subscriber.subscribe(eventChannel);
http.listen(port, "0.0.0.0", () => console.log(`Gateway listening on ${port}`));
for (const signal of ["SIGINT","SIGTERM"] as const) process.once(signal, () => {
  io.close();
  subscriber.disconnect();
});

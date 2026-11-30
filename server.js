const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 4e6 });

app.use(express.static("public"));

// TURN ayarı (isteğe bağlı): TURN_URL, TURN_USER, TURN_PASS ortam değişkenleri
app.get("/ice", (req, res) => {
  const iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
  if (process.env.TURN_URL) {
    iceServers.push({
      urls: process.env.TURN_URL.split(","),
      username: process.env.TURN_USER || "",
      credential: process.env.TURN_PASS || "",
    });
  }
  res.json(iceServers);
});

const MAX_HISTORY = 50;
const MAX_IMAGE_CHARS = 3_000_000;
const history = new Map(); // oda -> mesaj listesi (bellekte, yeniden başlatınca silinir)

const cleanRoom = (r) =>
  String(r || "").toLowerCase().replace(/[^a-z0-9ğüşıöç_-]/gi, "").slice(0, 40) || "genel";
const cleanName = (n) => String(n || "").trim().slice(0, 24) || "Misafir";

function voiceList(room) {
  const ids = io.sockets.adapter.rooms.get(room) || new Set();
  return [...ids]
    .map((id) => io.sockets.sockets.get(id))
    .filter((s) => s && s.data.voice)
    .map((s) => ({ id: s.id, name: s.data.name }));
}

function pushHistory(room, msg) {
  const list = history.get(room) || [];
  list.push(msg);
  if (list.length > MAX_HISTORY) list.shift();
  history.set(room, list);
}

io.on("connection", (socket) => {
  socket.on("join", ({ room, name }, ack) => {
    room = cleanRoom(room);
    name = cleanName(name);
    socket.data.room = room;
    socket.data.name = name;
    socket.data.voice = false;
    socket.join(room);
    ack({ id: socket.id, room, history: history.get(room) || [], voice: voiceList(room) });
    socket.to(room).emit("system", `${name} odaya katıldı`);
  });

  socket.on("chat", ({ text, image }) => {
    const room = socket.data.room;
    if (!room) return;
    const msg = { id: socket.id, name: socket.data.name, time: Date.now() };
    if (typeof text === "string" && text.trim()) msg.text = text.trim().slice(0, 2000);
    if (
      typeof image === "string" &&
      image.length < MAX_IMAGE_CHARS &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)
    ) {
      msg.image = image;
    }
    if (!msg.text && !msg.image) return;
    pushHistory(room, msg);
    io.to(room).emit("chat", msg);
  });

  // Sesli görüşme
  socket.on("voice-join", (_, ack) => {
    const room = socket.data.room;
    if (!room) return;
    const others = voiceList(room).filter((p) => p.id !== socket.id);
    socket.data.voice = true;
    ack(others);
    io.to(room).emit("voice-list", voiceList(room));
  });

  socket.on("voice-leave", () => leaveVoice(socket));

  // WebRTC sinyalleşme (teklif / cevap / ICE adayı)
  socket.on("signal", ({ to, data }) => {
    const target = io.sockets.sockets.get(to);
    if (target && target.data.room === socket.data.room) {
      target.emit("signal", { from: socket.id, data });
    }
  });

  socket.on("disconnect", () => {
    const { room, name } = socket.data;
    if (!room) return;
    leaveVoice(socket);
    socket.to(room).emit("system", `${name} ayrıldı`);
  });
});

function leaveVoice(socket) {
  const room = socket.data.room;
  if (!room || !socket.data.voice) return;
  socket.data.voice = false;
  io.to(room).emit("voice-left", socket.id);
  io.to(room).emit("voice-list", voiceList(room));
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Sohbet çalışıyor: http://localhost:${PORT}`));

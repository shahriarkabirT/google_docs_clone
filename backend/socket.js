import { Server } from "socket.io";
import Document from "./models/Document.js";

export default function setupSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: [
        'http://localhost:3000',
        'http://103.191.51.232:3000',
        'http://103.191.51.232',
        'https://shahriarkabir.xyz',
      ],
      credentials: true,
    },
  });

  // Track users in each document room
  const userPresence = {};

  io.on("connection", (socket) => {
    socket.on("join-doc", ({ docId, user }) => {
      socket.join(docId);
      if (!userPresence[docId]) userPresence[docId] = [];
      if (!userPresence[docId].some(u => u._id === user._id)) {
        userPresence[docId].push(user);
      }
      io.to(docId).emit("presence", userPresence[docId]);
    });

    socket.on("leave-doc", ({ docId, userId }) => {
      socket.leave(docId);
      if (userPresence[docId]) {
        userPresence[docId] = userPresence[docId].filter(u => u._id !== userId);
        io.to(docId).emit("presence", userPresence[docId]);
      }
    });

    socket.on("doc-update", async ({ docId, content }) => {
      await Document.findByIdAndUpdate(docId, { content });
      socket.to(docId).emit("doc-update", content);
    });

    socket.on("disconnecting", () => {
      for (const docId of socket.rooms) {
        if (userPresence[docId]) {
          userPresence[docId] = userPresence[docId].filter(u => u.socketId !== socket.id);
          io.to(docId).emit("presence", userPresence[docId]);
        }
      }
    });
  });

  return io;
}

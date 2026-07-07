import { io, type Socket } from "socket.io-client";

/**
 * Socket.IO ulanish yordamchisi — JWT handshake auth bilan.
 * Token `access_token` localStorage'dan olinadi (App auth oqimida saqlanadi).
 * URL: VITE_SOCKET_URL berilsa o'sha, aks holda same-origin (API bilan bir xost).
 */
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined) || undefined;

let socket: Socket | null = null;

export function getSocket(): Socket {
  const token = localStorage.getItem("access_token") ?? "";
  if (socket && socket.connected) return socket;
  if (socket) {
    // Tokenni yangilash — qayta ulanishdan oldin auth'ni yangilaymiz.
    socket.auth = { token };
    socket.connect();
    return socket;
  }
  socket = io(SOCKET_URL ?? "/", {
    auth: { token },
    transports: ["websocket", "polling"],
    autoConnect: true,
  });
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

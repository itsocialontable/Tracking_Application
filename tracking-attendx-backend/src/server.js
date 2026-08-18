require("dotenv").config();
const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const bootstrapFirstAdmin = require("./utils/bootstrapAdmin.util");
const { initSocket } = require("./config/socket");

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  await bootstrapFirstAdmin();

  // Express app ko ek raw http server me wrap karna zaroori hai kyunki
  // socket.io ko wahi server chahiye (same port pe HTTP requests aur
  // WebSocket connections dono handle hote hain — do alag servers/ports
  // nahi chahiye).
  const server = http.createServer(app);

  // Socket.io ko isi server ke saath attach kar dete hain.
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🔌 Socket.io ready for real-time connections`);
  });
}

start();

const { Server } = require("socket.io");
const env = require("./env");

let io;

const initializeSocket = (httpServer) => {
    const clientUrls = (env.clientUrl || "")
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean);

    const allowedOrigins = [
        ...clientUrls,
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:19006",
    ];

    const isOriginAllowed = (origin) => {
        if (!origin) return true;
        if (allowedOrigins.includes(origin)) return true;
        if (/^https:\/\/[a-zA-Z0-9-]+\.pages\.dev$/.test(origin)) return true;
        return false;
    };

    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (isOriginAllowed(origin)) {
                    callback(null, true);
                } else {
                    callback(new Error(`Socket CORS: origin '${origin}' is not allowed`));
                }
            },
            methods: ["GET", "POST", "PUT", "DELETE"],
            credentials: true
        }
    });

    io.on("connection", (socket) => {
        console.log(`🔌 Socket.io client connected: ${socket.id}`);

        socket.on("join", (userId) => {
            if (userId) {
                socket.join(userId.toString());
                console.log(`🔌 User ${userId} joined their personal socket room`);
            }
        });

        socket.on("disconnect", () => {
            console.log(`🔌 Socket.io client disconnected: ${socket.id}`);
        });
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

module.exports = {
    initializeSocket,
    getIO
};

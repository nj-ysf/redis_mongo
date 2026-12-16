const { createClient } = require("redis");

const redisClient = createClient({
    url: process.env.REDIS_URL || "redis://localhost:6379",
    disableOfflineQueue: true
});

redisClient.on("error", (err) => {
    console.error("Redis error:", err.message);
});

async function connectRedis() {
    await redisClient.connect();
    console.log("Redis connected successfully");
}

module.exports = {
    redisClient,
    connectRedis
};

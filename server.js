const express = require("express");

try {
    process.loadEnvFile(".env");
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}

const connectMongoDB = require("./config/mongo");
const { redisClient, connectRedis } = require("./config/redis");
const app = express();
app.get("/", (req, res) => res.redirect("/products"));
app.use("/products", require("./routes/products"));
app.use("/seed", require("./routes/seed"));
app.use((error, req, res, next) => {
    console.error("Request failed:", error.message);
    res.status(500).json({ error: "Could not complete the request." });
});

async function start() {
    const db = await connectMongoDB();
    app.locals.db = db;
    app.locals.cacheVersionKey = `redis-mongodb-api:${db.databaseName}:products:version`;
    const server = app.listen(Number(process.env.PORT || 3000), async (error) => {
        if (error) {
            console.error("HTTP startup failed:", error.message);
            await connectMongoDB.close();
            process.exitCode = 1;
            return;
        }
        console.log(`API listening on port ${server.address().port}`);
        connectRedis().catch(error => console.error("Cache connection failed:", error.message));
    });
}

start().catch(error => {
    console.error("API startup failed:", error.message);
    process.exitCode = 1;
});

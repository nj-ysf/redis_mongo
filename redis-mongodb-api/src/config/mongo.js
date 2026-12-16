const { MongoClient } = require("mongodb");

const client = new MongoClient(process.env.MONGO_URI || "mongodb://localhost:27017", {
    serverSelectionTimeoutMS: 5000
});

async function connectMongoDB() {
    const db = client.db(process.env.MONGO_DB || "redis_tp");
    try {
        await client.connect();
        await db.collection("products").createIndex({ id: 1 }, { unique: true, sparse: true });
        return db;
    } catch (error) {
        await client.close();
        if (error.code === 13 || error.code === 18) {
            throw new Error("Check the credentials and authSource in MONGO_URI. The API needs read and write access to MONGO_DB.");
        }
        throw error;
    }
}

module.exports = connectMongoDB;
module.exports.close = () => client.close();

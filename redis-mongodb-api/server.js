const express = require("express");
const { MongoClient } = require("mongodb");
const { createClient } = require("redis");

const app = express();
const mongo = new MongoClient(process.env.MONGO_URI || "mongodb://127.0.0.1:27017");
const db = mongo.db(process.env.MONGO_DB || "redis_tp");
const products = db.collection("products");
const redis = createClient({ url: process.env.REDIS_URL || "redis://127.0.0.1:6379" });
redis.on("error", error => console.error("Redis:", error.message));
const versionKey = `redis-mongodb-api:${db.databaseName}:products:version`;

app.get("/", (req, res) => res.redirect("/products"));

app.post("/seed/products", async (req, res) => {
    const response = await fetch("https://dummyjson.com/products?limit=0", {
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return res.status(502).json({ error: "DummyJSON indisponible." });
    const catalogue = await response.json();
    if (catalogue.products.length !== catalogue.total) {
        return res.status(502).json({ error: "Catalogue incomplet." });
    }

    let inserted = 0;
    for (const product of catalogue.products) {
        const result = await products.updateOne(
            { id: product.id }, { $setOnInsert: product }, { upsert: true }
        );
        inserted += result.upsertedCount;
    }
    // Après un ajout, les prochaines lectures utilisent de nouvelles clés de cache.
    if (inserted > 0) await redis.incr(versionKey);
    res.status(inserted ? 201 : 200).json({ inserted });
});

app.get("/products", async (req, res) => {
    const start = performance.now();
    const duration = () => Number((performance.now() - start).toFixed(3));
    const { limit = "30", skip = "0" } = req.query;
    const valid = value => typeof value === "string" && /^\d+$/.test(value) && Number.isSafeInteger(Number(value));
    if (!valid(limit) || !valid(skip)) {
        return res.status(400).json({ error: "limit et skip doivent être des entiers positifs ou nuls.", duration: duration() });
    }

    const version = await redis.get(versionKey) || "0";
    const key = `${versionKey}:${version}:${req.originalUrl}`;
    const cached = await redis.get(key);
    if (cached !== null) {
        return res.json({ products: JSON.parse(cached), cache: "HIT", duration: duration() });
    }

    const page = await products.find({}, { projection: { _id: 0 } })
        .sort({ id: 1 }).skip(Number(skip)).limit(Number(limit)).toArray();
    await redis.setEx(key, 60, JSON.stringify(page));
    res.json({ products: page, cache: "MISS", duration: duration() });
});

app.use((error, req, res, next) => {
    console.error(error.message);
    res.status(500).json({ error: "La requête a échoué." });
});

async function start() {
    await mongo.connect();
    await products.createIndex({ id: 1 }, { unique: true, sparse: true });
    await redis.connect();
    const port = Number(process.env.PORT || 3000);
    app.listen(port, () => console.log(`API disponible sur le port ${port}`));
}

start().catch(error => {
    console.error(error.message);
    process.exit(1);
});

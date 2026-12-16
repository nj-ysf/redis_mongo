const express = require("express");
const { redisClient } = require("../config/redis");

const router = express.Router();

function readNumber(value, fallback) {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^\d+$/.test(value)) return NaN;
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : NaN;
}

router.get("/", async (req, res) => {
    const start = performance.now();
    const duration = () => Number((performance.now() - start).toFixed(3));
    const limit = readNumber(req.query.limit, 30);
    const skip = readNumber(req.query.skip, 0);
    if (Number.isNaN(limit) || Number.isNaN(skip)) {
        return res.status(400).json({ error: "limit et skip doivent être des entiers positifs ou nuls.", duration: duration() });
    }

    const { db, cacheVersionKey } = req.app.locals;
    let key;
    if (redisClient.isReady) {
        try {
            const version = await redisClient.get(cacheVersionKey) || "0";
            key = `${cacheVersionKey}:${version}:${req.originalUrl}`;
            const cached = await redisClient.get(key);
            if (cached !== null) {
                return res.json({ products: JSON.parse(cached), cache: "HIT", duration: duration() });
            }
        } catch (error) {
            console.error("Product cache read failed:", error.message);
        }
    }

    const products = await db.collection("products")
        .find({}, { projection: { _id: 0 } })
        .sort({ id: 1 }).skip(skip).limit(limit).toArray();
    if (key && redisClient.isReady) {
        try {
            await redisClient.set(key, JSON.stringify(products), { EX: 60 });
        } catch (error) {
            console.error("Product cache write failed:", error.message);
        }
    }
    res.json({ products, cache: "MISS", duration: duration() });
});

module.exports = router;

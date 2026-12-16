const express = require("express");
const { redisClient } = require("../config/redis");
const router = express.Router();

router.post("/products", async (req, res) => {
    let products;
    try {
        const response = await fetch("https://dummyjson.com/products?limit=0", {
            signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw new Error("DummyJSON indisponible");
        const data = await response.json();
        products = data.products;
        if (!Array.isArray(products) || products.length !== data.total) {
            throw new Error("Catalogue incomplet");
        }
    } catch (error) {
        return res.status(502).json({ error: "Impossible de charger le catalogue DummyJSON." });
    }

    if (products.length === 0) return res.json({ inserted: 0 });
    const collection = req.app.locals.db.collection("products");
    const operations = products.map(product => ({
        updateOne: {
            filter: { id: product.id },
            update: { $setOnInsert: product },
            upsert: true
        }
    }));
    const result = await collection.bulkWrite(operations);
    if (result.upsertedCount > 0 && redisClient.isReady) {
        try {
            await redisClient.incr(req.app.locals.cacheVersionKey);
        } catch (error) {
            console.error("Product cache invalidation failed:", error.message);
        }
    }
    res.status(result.upsertedCount ? 201 : 200).json({ inserted: result.upsertedCount });
});

module.exports = router;

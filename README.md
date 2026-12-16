# TP Express, MongoDB et Redis

L’API importe les produits de DummyJSON dans MongoDB et garde chaque page de résultats dans Redis pendant 60 secondes. Les deux routes sont dans [server.js](redis-mongodb-api/server.js).

## Démarrer

Avec Node.js 22.17 ou plus récent, démarrer MongoDB sur le port 27017 et Redis sur le port 6379. Si les services utilisent une autre adresse ou exigent un mot de passe, copier `.env.example` dans `.env` dans le dossier de l’API et adapter `MONGO_URI` ou `REDIS_URL`.

```sh
cd redis-mongodb-api
npm ci
npm start
```

## Tester les deux routes

1. Importer le catalogue. `inserted` indique le nombre de nouveaux produits. Répéter la commande renvoie `{"inserted":0}` si le catalogue est identique.

   ```sh
   curl -X POST http://localhost:3000/seed/products
   ```

2. Lire cinq produits après les dix premiers, dans l’ordre des identifiants.

   ```sh
   curl "http://localhost:3000/products?limit=5&skip=10"
   ```

   Le premier appel à cette URL renvoie `products`, `cache: "MISS"` et `duration` en millisecondes. Répéter la commande dans les 60 secondes renvoie `cache: "HIT"` avec la durée de cette nouvelle requête. Sans paramètres, l’API renvoie les 30 premiers produits.

# API produits avec MongoDB et Redis

Cette API Express importe le catalogue de [DummyJSON](https://dummyjson.com/docs/products) dans MongoDB. Redis garde chaque page de produits en cache pendant 60 secondes.

## Démarrer

1. Installer Node.js 22.17 ou plus récent et démarrer MongoDB et Redis.
2. Copier `.env.example` dans `.env`. Si MongoDB demande une authentification, renseigner `MONGO_URI` avec un utilisateur ayant le rôle `readWrite` sur `MONGO_DB`. Pour un utilisateur créé dans la base `admin`, utiliser la forme `mongodb://utilisateur:mot-de-passe@localhost:27017/?authSource=admin`.
3. Exécuter `npm ci`, puis `npm start`. Le port par défaut est 3000.

## Importer le catalogue

```sh
curl -X POST http://localhost:3000/seed/products
```

Le champ `inserted` indique combien de produits ont été ajoutés. L’import conserve les produits déjà présents en comparant leur identifiant DummyJSON. Relancer la commande sur le même catalogue renvoie `{"inserted":0}`.

## Lire une page

```sh
curl "http://localhost:3000/products?limit=5&skip=10"
```

Cette requête saute les dix premiers produits et renvoie les cinq suivants, dans l’ordre de leur identifiant. Par défaut, `limit=30` et `skip=0`. La valeur `limit=0` renvoie tous les produits à partir de `skip`.

La réponse contient le tableau `products`, le champ `cache` et la durée de traitement `duration` en millisecondes. Le premier appel à une URL lit MongoDB et renvoie `MISS`. Répéter la même URL dans les 60 secondes renvoie `HIT` si Redis est disponible. L’ajout de produits lors d’un import invalide les pages en cache.

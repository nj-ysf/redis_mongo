# Redis — API de produits

Cette API Express importe les produits de DummyJSON dans MongoDB. Redis garde les pages consultées en mémoire pendant 60 secondes. Chaque réponse de lecture indique la source des produits et la durée de la requête.

## Lancer le projet

Installer Node.js 22.17 ou plus récent, puis démarrer MongoDB et Redis. Depuis la racine du dépôt `Redis`, exécuter ces commandes dans PowerShell.

```powershell
cd redis-mongodb-api
npm ci
if (!(Test-Path .env)) { Copy-Item src/.env.example .env }
```

Dans `.env`, régler `MONGO_URI` et `REDIS_URL` pour les deux services. La base utilisée par défaut est `redis_tp`. Si MongoDB exige un mot de passe, utiliser un compte ayant le rôle `readWrite` sur cette base. Pour un compte créé dans `admin`, l’URI prend la forme `mongodb://utilisateur:mot-de-passe@localhost:27017/?authSource=admin`.

```powershell
npm start
```

Le serveur écoute sur le port 3000 par défaut. Garder ce terminal ouvert et utiliser un second terminal PowerShell pour les exemples ci-dessous.

## Importer les produits

```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/seed/products'
```

`POST /seed/products` télécharge le catalogue complet et ajoute les produits dont l’identifiant DummyJSON est absent de MongoDB. Le champ `inserted` indique le nombre d’ajouts. Un deuxième import du même catalogue renvoie `{"inserted":0}`.

## Lire une page et vérifier le cache

```powershell
$url = 'http://localhost:3000/products?limit=5&skip=10'
$page = Invoke-RestMethod $url
$page.products | Select-Object id, title, price
$page | Select-Object cache, duration
Invoke-RestMethod $url | Select-Object cache, duration
```

`GET /products` trie les produits par identifiant croissant. Dans cet exemple, `skip=10` saute les dix premiers et `limit=5` renvoie les cinq suivants. Par défaut, `skip=0` et `limit=30`. Utiliser `limit=0` pour lire tous les produits à partir de la position choisie.

Avec Redis connecté et une URL encore absente du cache, le premier appel affiche `MISS` car les produits proviennent de MongoDB. Répéter la même URL dans les 60 secondes affiche `HIT` car Redis fournit la page. Dans les deux cas, `duration` mesure le temps de traitement de l’appel en millisecondes. Chaque URL a sa propre entrée en cache.

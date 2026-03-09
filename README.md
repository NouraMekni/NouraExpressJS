# Recouvra+ API

API REST de gestion du recouvrement développée avec Express.js, MongoDB et JWT.

## 📋 Description

Recouvra+ est une API backend permettant de gérer :
- Les utilisateurs avec rôles (agent, manager, admin)
- Les clients
- Les factures et leurs statuts
- Les paiements manuels
- Les actions de recouvrement
- Les statistiques

## 🚀 Technologies

- **Node.js 22**
- **Express.js** - Framework web
- **MongoDB** - Base de données
- **Mongoose** - ODM pour MongoDB
- **JWT** - Authentification
- **Joi** - Validation des données
- **Swagger** - Documentation API
- **Jest** - Tests unitaires

## 📦 Installation

1. Cloner le projet et naviguer vers le dossier backend :
```bash
cd backend
```

2. Installer les dépendances :
```bash
npm install
```

3. Créer un fichier `.env` à la racine du dossier backend :
```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/recouvra
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000
```

   **Pour MongoDB Atlas (en ligne)** : Voir le guide `MONGODB_ATLAS_SETUP.md` pour configurer la connexion à MongoDB Atlas.

4. Démarrer MongoDB :
   - **MongoDB local** : Assurez-vous que MongoDB est installé et en cours d'exécution
   - **MongoDB Atlas** : Aucune installation nécessaire, utilisez l'URI de connexion dans `.env`

5. Démarrer le serveur :
```bash
# Mode développement (avec nodemon)
npm run dev

# Mode production
npm start
```

Le serveur sera accessible sur `http://localhost:3000`

## 📚 Documentation API

Une fois le serveur démarré, la documentation Swagger est disponible à :
- **http://localhost:3000/api-docs**

Pour un guide complet sur l'utilisation de Swagger UI, consultez **`SWAGGER_GUIDE.md`**

## 🔐 Authentification

L'API utilise JWT pour l'authentification. Pour accéder aux routes protégées :

1. Se connecter via `POST /api/auth/login`
2. Récupérer le token dans la réponse
3. Inclure le token dans les en-têtes : `Authorization: Bearer <token>`

### Création du premier utilisateur admin

Pour créer le premier utilisateur admin, utilisez le script fourni :

```bash
npm run create-admin [firstName] [lastName] [email] [password]
```

Exemple :
```bash
npm run create-admin John Doe admin@recouvra.com Admin123!
```

Si aucun argument n'est fourni, les valeurs par défaut seront utilisées :
- Prénom: Admin
- Nom: User
- Email: admin@recouvra.com
- Mot de passe: admin123

## 🎯 Endpoints principaux

### Authentification
- `POST /api/auth/register` - Créer un utilisateur (Admin uniquement)
- `POST /api/auth/login` - Se connecter
- `GET /api/auth/me` - Obtenir l'utilisateur actuel

### Utilisateurs
- `GET /api/users` - Liste des utilisateurs (Manager, Admin)
- `GET /api/users/:id` - Détails d'un utilisateur
- `PUT /api/users/:id` - Modifier un utilisateur (Admin)
- `DELETE /api/users/:id` - Supprimer un utilisateur (Admin)

### Clients
- `GET /api/clients` - Liste des clients
- `GET /api/clients/:id` - Détails d'un client
- `POST /api/clients` - Créer un client
- `PUT /api/clients/:id` - Modifier un client
- `DELETE /api/clients/:id` - Supprimer un client (Manager, Admin)

### Factures
- `GET /api/invoices` - Liste des factures
- `GET /api/invoices/:id` - Détails d'une facture
- `POST /api/invoices` - Créer une facture
- `PUT /api/invoices/:id` - Modifier une facture
- `DELETE /api/invoices/:id` - Supprimer une facture (Manager, Admin)

### Paiements
- `GET /api/payments` - Liste des paiements
- `GET /api/payments/:id` - Détails d'un paiement
- `POST /api/payments` - Enregistrer un paiement
- `PUT /api/payments/:id` - Modifier un paiement (Manager, Admin)
- `DELETE /api/payments/:id` - Supprimer un paiement (Manager, Admin)

### Actions de recouvrement
- `GET /api/collection-actions` - Liste des actions
- `GET /api/collection-actions/:id` - Détails d'une action
- `POST /api/collection-actions` - Créer une action
- `PUT /api/collection-actions/:id` - Modifier une action
- `DELETE /api/collection-actions/:id` - Supprimer une action (Manager, Admin)

### Statistiques
- `GET /api/statistics` - Obtenir les statistiques

## 🧪 Tests

Exécuter les tests :
```bash
# Tous les tests
npm test

# Mode watch (relance automatique)
npm run test:watch

# Avec couverture de code
npm run test:coverage
```

**Guides disponibles :**
- `TESTING_QUICKSTART.md` - Guide rapide pour démarrer
- `TESTING_GUIDE.md` - Guide complet avec exemples et bonnes pratiques

## 📁 Structure du projet

```
backend/
├── src/
│   ├── config/          # Configuration (DB, Swagger)
│   ├── controllers/     # Contrôleurs
│   ├── middleware/      # Middlewares (auth, validation, errors)
│   ├── models/          # Modèles Mongoose
│   ├── routes/          # Routes Express
│   ├── utils/           # Utilitaires
│   └── validators/      # Schémas de validation Joi
├── tests/               # Tests Jest
├── server.js            # Point d'entrée
└── package.json
```

## 🔒 Rôles et permissions

- **Agent** : Peut gérer les clients, factures, paiements et actions de recouvrement
- **Manager** : Toutes les permissions d'agent + gestion des utilisateurs (sauf suppression) + suppression de ressources
- **Admin** : Toutes les permissions + gestion complète des utilisateurs

## 📝 Notes

- Les mots de passe sont hashés avec bcrypt
- Les statuts de facture sont automatiquement mis à jour selon les paiements et dates d'échéance
- Les paiements mettent automatiquement à jour le montant payé des factures
- La validation des données est effectuée avec Joi avant traitement

## 🐛 Dépannage

**Erreur de connexion MongoDB** :
- Vérifiez que MongoDB est démarré
- Vérifiez l'URI dans le fichier `.env`

**Erreur JWT** :
- Vérifiez que `JWT_SECRET` est défini dans `.env`
- Vérifiez que le token est bien inclus dans les en-têtes

## 📄 Licence

ISC

// Configuration globale pour les tests
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Charger les variables d'environnement de test si le fichier existe
try {
  dotenv.config({ path: join(__dirname, '..', '.env.test') });
} catch (error) {
  // Si .env.test n'existe pas, utiliser .env normal
  dotenv.config();
}

// Note: Le timeout est configuré dans jest.config.js (testTimeout: 10000)

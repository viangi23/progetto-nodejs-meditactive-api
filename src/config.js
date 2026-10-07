import 'dotenv/config';

/** Configurazione letta dalle variabili d'ambiente (file .env), con valori predefiniti sensati. */
export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/meditactive',
};

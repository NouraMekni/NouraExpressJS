import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import connectDB from '../config/database.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await connectDB();

    const adminData = {
      firstName: process.argv[2] || 'Admin',
      lastName: process.argv[3] || 'User',
      email: process.argv[4] || 'admin@recouvra.com',
      password: process.argv[5] || 'admin123',
      role: 'admin',
    };

    const existingAdmin = await User.findOne({ email: adminData.email });

    if (existingAdmin) {
      console.log('Un utilisateur avec cet email existe déjà.');
      process.exit(1);
    }

    const admin = await User.create(adminData);

    console.log('✅ Administrateur créé avec succès !');
    console.log(`Email: ${admin.email}`);
    console.log(`Mot de passe: ${adminData.password}`);
    console.log('\n⚠️  N\'oubliez pas de changer le mot de passe après la première connexion.');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'administrateur:', error.message);
    process.exit(1);
  }
};

createAdmin();

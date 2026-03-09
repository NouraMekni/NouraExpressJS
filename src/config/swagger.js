import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Recouvra+ API',
      version: '1.0.0',
      description: 'API REST de gestion du recouvrement',
      contact: {
        name: 'Recouvra+',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}`,
        description: 'Serveur de développement',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Entrez votre token JWT obtenu via /api/auth/login',
        },
      },
    },
    tags: [
      {
        name: 'Authentication',
        description: 'Endpoints d\'authentification',
      },
      {
        name: 'Users',
        description: 'Gestion des utilisateurs',
      },
      {
        name: 'Clients',
        description: 'Gestion des clients',
      },
      {
        name: 'Invoices',
        description: 'Gestion des factures',
      },
      {
        name: 'Payments',
        description: 'Gestion des paiements',
      },
      {
        name: 'Collection Actions',
        description: 'Gestion des actions de recouvrement',
      },
      {
        name: 'Statistics',
        description: 'Statistiques et rapports',
      },
    ],
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;

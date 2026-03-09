import Client from '../models/Client.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @swagger
 * /api/clients:
 *   get:
 *     summary: Obtenir la liste des clients
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filtrer par statut actif
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Rechercher par nom, email ou nom d'entreprise
 *     responses:
 *       200:
 *         description: Liste des clients
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: number
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *   post:
 *     summary: Créer un nouveau client
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - phone
 *             properties:
 *               name:
 *                 type: string
 *                 example: Entreprise ABC
 *               email:
 *                 type: string
 *                 format: email
 *                 example: contact@entreprise-abc.com
 *               phone:
 *                 type: string
 *                 example: 0123456789
 *               address:
 *                 type: object
 *                 properties:
 *                   street:
 *                     type: string
 *                   city:
 *                     type: string
 *                   postalCode:
 *                     type: string
 *                   country:
 *                     type: string
 *               companyName:
 *                 type: string
 *               siret:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Client créé avec succès
 *       400:
 *         description: Erreur de validation
 */
export const getClients = asyncHandler(async (req, res) => {
  const { isActive, search } = req.query;
  const filter = {};

  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { companyName: { $regex: search, $options: 'i' } },
    ];
  }

  const clients = await Client.find(filter).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: clients.length,
    data: clients,
  });
});

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
export const getClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);

  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Client non trouvé',
    });
  }

  res.json({
    success: true,
    data: client,
  });
});

// @desc    Create client
// @route   POST /api/clients
// @access  Private
export const createClient = asyncHandler(async (req, res) => {
  const client = await Client.create(req.body);

  res.status(201).json({
    success: true,
    data: client,
  });
});

// @desc    Update client
// @route   PUT /api/clients/:id
// @access  Private
export const updateClient = asyncHandler(async (req, res) => {
  let client = await Client.findById(req.params.id);

  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Client non trouvé',
    });
  }

  client = await Client.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    data: client,
  });
});

// @desc    Delete client
// @route   DELETE /api/clients/:id
// @access  Private (Manager, Admin)
export const deleteClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);

  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Client non trouvé',
    });
  }

  await client.deleteOne();

  res.json({
    success: true,
    message: 'Client supprimé',
  });
});

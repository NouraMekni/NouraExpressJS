import CollectionAction from '../models/CollectionAction.js';
import Invoice from '../models/Invoice.js';
import Client from '../models/Client.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @swagger
 * /api/collection-actions:
 *   get:
 *     summary: Obtenir la liste des actions de recouvrement
 *     tags: [Collection Actions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: invoice
 *         schema:
 *           type: string
 *         description: Filtrer par ID facture
 *       - in: query
 *         name: client
 *         schema:
 *           type: string
 *         description: Filtrer par ID client
 *       - in: query
 *         name: actionType
 *         schema:
 *           type: string
 *           enum: [email, phone_call, letter, meeting, legal_notice, other]
 *         description: Filtrer par type d'action
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [planned, completed, cancelled]
 *         description: Filtrer par statut
 *       - in: query
 *         name: performedBy
 *         schema:
 *           type: string
 *         description: Filtrer par utilisateur
 *     responses:
 *       200:
 *         description: Liste des actions de recouvrement
 *   post:
 *     summary: Créer une action de recouvrement
 *     tags: [Collection Actions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoice
 *               - client
 *               - actionType
 *               - description
 *             properties:
 *               invoice:
 *                 type: string
 *                 description: ID de la facture
 *               client:
 *                 type: string
 *                 description: ID du client
 *               actionType:
 *                 type: string
 *                 enum: [email, phone_call, letter, meeting, legal_notice, other]
 *               description:
 *                 type: string
 *               actionDate:
 *                 type: string
 *                 format: date
 *               nextActionDate:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [planned, completed, cancelled]
 *                 default: completed
 *               result:
 *                 type: string
 *     responses:
 *       201:
 *         description: Action créée avec succès
 *       400:
 *         description: Erreur de validation
 */
export const getCollectionActions = asyncHandler(async (req, res) => {
  const { invoice, client, actionType, status, performedBy } = req.query;
  const filter = {};

  if (invoice) filter.invoice = invoice;
  if (client) filter.client = client;
  if (actionType) filter.actionType = actionType;
  if (status) filter.status = status;
  if (performedBy) filter.performedBy = performedBy;

  const actions = await CollectionAction.find(filter)
    .populate('invoice', 'invoiceNumber amount status')
    .populate('client', 'name email phone')
    .populate('performedBy', 'firstName lastName email')
    .sort({ actionDate: -1 });

  res.json({
    success: true,
    count: actions.length,
    data: actions,
  });
});

// @desc    Get single collection action
// @route   GET /api/collection-actions/:id
// @access  Private
export const getCollectionAction = asyncHandler(async (req, res) => {
  const action = await CollectionAction.findById(req.params.id)
    .populate('invoice')
    .populate('client')
    .populate('performedBy', 'firstName lastName email');

  if (!action) {
    return res.status(404).json({
      success: false,
      message: 'Action de recouvrement non trouvée',
    });
  }

  res.json({
    success: true,
    data: action,
  });
});

// @desc    Create collection action
// @route   POST /api/collection-actions
// @access  Private
export const createCollectionAction = asyncHandler(async (req, res) => {
  // Verify invoice exists
  const invoice = await Invoice.findById(req.body.invoice);
  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Facture non trouvée',
    });
  }

  // Verify client exists
  const client = await Client.findById(req.body.client);
  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Client non trouvé',
    });
  }

  const action = await CollectionAction.create({
    ...req.body,
    performedBy: req.user.id,
  });

  await action.populate('invoice', 'invoiceNumber amount status');
  await action.populate('client', 'name email phone');
  await action.populate('performedBy', 'firstName lastName email');

  res.status(201).json({
    success: true,
    data: action,
  });
});

// @desc    Update collection action
// @route   PUT /api/collection-actions/:id
// @access  Private
export const updateCollectionAction = asyncHandler(async (req, res) => {
  let action = await CollectionAction.findById(req.params.id);

  if (!action) {
    return res.status(404).json({
      success: false,
      message: 'Action de recouvrement non trouvée',
    });
  }

  // Only allow the user who created it or manager/admin to update
  if (action.performedBy.toString() !== req.user.id && 
      !['manager', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Vous n\'êtes pas autorisé à modifier cette action',
    });
  }

  action = await CollectionAction.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('invoice', 'invoiceNumber amount status')
    .populate('client', 'name email phone')
    .populate('performedBy', 'firstName lastName email');

  res.json({
    success: true,
    data: action,
  });
});

// @desc    Delete collection action
// @route   DELETE /api/collection-actions/:id
// @access  Private (Manager, Admin)
export const deleteCollectionAction = asyncHandler(async (req, res) => {
  const action = await CollectionAction.findById(req.params.id);

  if (!action) {
    return res.status(404).json({
      success: false,
      message: 'Action de recouvrement non trouvée',
    });
  }

  await action.deleteOne();

  res.json({
    success: true,
    message: 'Action de recouvrement supprimée',
  });
});

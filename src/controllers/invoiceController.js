import Invoice from '../models/Invoice.js';
import Client from '../models/Client.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @swagger
 * /api/invoices:
 *   get:
 *     summary: Obtenir la liste des factures
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, paid, overdue, cancelled]
 *         description: Filtrer par statut
 *       - in: query
 *         name: client
 *         schema:
 *           type: string
 *         description: Filtrer par ID client
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *         description: Filtrer par utilisateur assigné
 *       - in: query
 *         name: overdue
 *         schema:
 *           type: boolean
 *         description: Filtrer les factures en retard
 *     responses:
 *       200:
 *         description: Liste des factures
 *   post:
 *     summary: Créer une nouvelle facture
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoiceNumber
 *               - client
 *               - amount
 *               - dueDate
 *             properties:
 *               invoiceNumber:
 *                 type: string
 *                 example: FAC-2024-001
 *               client:
 *                 type: string
 *                 description: ID du client
 *               amount:
 *                 type: number
 *                 example: 1500.00
 *               dueDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-04-01"
 *               issueDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Facture créée avec succès
 *       400:
 *         description: Erreur de validation
 */
export const getInvoices = asyncHandler(async (req, res) => {
  const { status, client, assignedTo, overdue } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (client) filter.client = client;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (overdue === 'true') {
    filter.status = 'overdue';
  }

  const invoices = await Invoice.find(filter)
    .populate('client', 'name email phone')
    .populate('assignedTo', 'firstName lastName email')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: invoices.length,
    data: invoices,
  });
});

/**
 * @swagger
 * /api/invoices/{id}:
 *   get:
 *     summary: Obtenir les détails d'une facture
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la facture
 *     responses:
 *       200:
 *         description: Détails de la facture
 *       404:
 *         description: Facture non trouvée
 *   put:
 *     summary: Modifier une facture
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               invoiceNumber:
 *                 type: string
 *               client:
 *                 type: string
 *               amount:
 *                 type: number
 *               dueDate:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [pending, paid, overdue, cancelled]
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Facture modifiée
 *       404:
 *         description: Facture non trouvée
 *   delete:
 *     summary: Supprimer une facture
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Facture supprimée
 *       403:
 *         description: Accès refusé (manager ou admin requis)
 *       404:
 *         description: Facture non trouvée
 */
export const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id)
    .populate('client')
    .populate('assignedTo', 'firstName lastName email');

  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Facture non trouvée',
    });
  }

  res.json({
    success: true,
    data: invoice,
  });
});

// @desc    Create invoice
// @route   POST /api/invoices
// @access  Private
export const createInvoice = asyncHandler(async (req, res) => {
  // Verify client exists
  const client = await Client.findById(req.body.client);
  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Client non trouvé',
    });
  }

  const invoice = await Invoice.create(req.body);
  await invoice.populate('client', 'name email phone');
  await invoice.populate('assignedTo', 'firstName lastName email');

  res.status(201).json({
    success: true,
    data: invoice,
  });
});

// @desc    Update invoice
// @route   PUT /api/invoices/:id
// @access  Private
export const updateInvoice = asyncHandler(async (req, res) => {
  let invoice = await Invoice.findById(req.params.id);

  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Facture non trouvée',
    });
  }

  // Verify client if being updated
  if (req.body.client) {
    const client = await Client.findById(req.body.client);
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé',
      });
    }
  }

  invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('client', 'name email phone')
    .populate('assignedTo', 'firstName lastName email');

  res.json({
    success: true,
    data: invoice,
  });
});

// @desc    Delete invoice
// @route   DELETE /api/invoices/:id
// @access  Private (Manager, Admin)
export const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);

  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Facture non trouvée',
    });
  }

  await invoice.deleteOne();

  res.json({
    success: true,
    message: 'Facture supprimée',
  });
});

import Payment from '../models/Payment.js';
import Invoice from '../models/Invoice.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @swagger
 * /api/payments:
 *   get:
 *     summary: Obtenir la liste des paiements
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: invoice
 *         schema:
 *           type: string
 *         description: Filtrer par ID facture
 *       - in: query
 *         name: paymentMethod
 *         schema:
 *           type: string
 *           enum: [cash, check, bank_transfer, card, other]
 *         description: Filtrer par méthode de paiement
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de début
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de fin
 *     responses:
 *       200:
 *         description: Liste des paiements
 *   post:
 *     summary: Enregistrer un paiement
 *     tags: [Payments]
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
 *               - amount
 *             properties:
 *               invoice:
 *                 type: string
 *                 description: ID de la facture
 *               amount:
 *                 type: number
 *                 example: 500.00
 *               paymentDate:
 *                 type: string
 *                 format: date
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, check, bank_transfer, card, other]
 *                 default: bank_transfer
 *               reference:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Paiement enregistré avec succès
 *       400:
 *         description: Erreur de validation ou montant invalide
 */
export const getPayments = asyncHandler(async (req, res) => {
  const { invoice, paymentMethod, startDate, endDate } = req.query;
  const filter = {};

  if (invoice) filter.invoice = invoice;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (startDate || endDate) {
    filter.paymentDate = {};
    if (startDate) filter.paymentDate.$gte = new Date(startDate);
    if (endDate) filter.paymentDate.$lte = new Date(endDate);
  }

  const payments = await Payment.find(filter)
    .populate('invoice', 'invoiceNumber amount client')
    .populate('recordedBy', 'firstName lastName email')
    .sort({ paymentDate: -1 });

  res.json({
    success: true,
    count: payments.length,
    data: payments,
  });
});

// @desc    Get single payment
// @route   GET /api/payments/:id
// @access  Private
export const getPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('invoice')
    .populate('recordedBy', 'firstName lastName email');

  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Paiement non trouvé',
    });
  }

  res.json({
    success: true,
    data: payment,
  });
});

// @desc    Create payment
// @route   POST /api/payments
// @access  Private
export const createPayment = asyncHandler(async (req, res) => {
  const { invoice: invoiceId, amount } = req.body;

  // Verify invoice exists
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Facture non trouvée',
    });
  }

  // Check if payment amount exceeds remaining amount
  const remainingAmount = invoice.amount - invoice.paidAmount;
  if (amount > remainingAmount) {
    return res.status(400).json({
      success: false,
      message: `Le montant du paiement (${amount}) dépasse le montant restant (${remainingAmount})`,
    });
  }

  // Create payment
  const payment = await Payment.create({
    ...req.body,
    recordedBy: req.user.id,
  });

  // Update invoice paid amount
  invoice.paidAmount = (invoice.paidAmount || 0) + amount;
  if (invoice.paidAmount >= invoice.amount) {
    invoice.status = 'paid';
    invoice.paidDate = req.body.paymentDate || new Date();
  }
  await invoice.save();

  await payment.populate('invoice', 'invoiceNumber amount client');
  await payment.populate('recordedBy', 'firstName lastName email');

  res.status(201).json({
    success: true,
    data: payment,
  });
});

// @desc    Update payment
// @route   PUT /api/payments/:id
// @access  Private (Manager, Admin)
export const updatePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);

  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Paiement non trouvé',
    });
  }

  // If amount is being updated, need to recalculate invoice
  if (req.body.amount !== undefined) {
    const invoice = await Invoice.findById(payment.invoice);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture associée non trouvée',
      });
    }

    // Revert old payment amount
    invoice.paidAmount = Math.max(0, invoice.paidAmount - payment.amount);
    
    // Add new payment amount
    const newAmount = req.body.amount;
    const remainingAmount = invoice.amount - invoice.paidAmount;
    
    if (newAmount > remainingAmount) {
      return res.status(400).json({
        success: false,
        message: `Le montant du paiement (${newAmount}) dépasse le montant restant (${remainingAmount})`,
      });
    }

    invoice.paidAmount += newAmount;
    if (invoice.paidAmount >= invoice.amount) {
      invoice.status = 'paid';
      invoice.paidDate = req.body.paymentDate || payment.paymentDate;
    }
    await invoice.save();
  }

  const updatedPayment = await Payment.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('invoice', 'invoiceNumber amount client')
    .populate('recordedBy', 'firstName lastName email');

  res.json({
    success: true,
    data: updatedPayment,
  });
});

// @desc    Delete payment
// @route   DELETE /api/payments/:id
// @access  Private (Manager, Admin)
export const deletePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);

  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Paiement non trouvé',
    });
  }

  // Revert payment from invoice
  const invoice = await Invoice.findById(payment.invoice);
  if (invoice) {
    invoice.paidAmount = Math.max(0, invoice.paidAmount - payment.amount);
    if (invoice.paidAmount < invoice.amount && invoice.status === 'paid') {
      invoice.status = invoice.dueDate < new Date() ? 'overdue' : 'pending';
      invoice.paidDate = undefined;
    }
    await invoice.save();
  }

  await payment.deleteOne();

  res.json({
    success: true,
    message: 'Paiement supprimé',
  });
});

import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import CollectionAction from '../models/CollectionAction.js';
import Client from '../models/Client.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @swagger
 * /api/statistics:
 *   get:
 *     summary: Obtenir les statistiques
 *     tags: [Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de début pour filtrer les statistiques
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de fin pour filtrer les statistiques
 *     responses:
 *       200:
 *         description: Statistiques récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     invoices:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                         pending:
 *                           type: number
 *                         overdue:
 *                           type: number
 *                         paid:
 *                           type: number
 *                     amounts:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                         paid:
 *                           type: number
 *                         outstanding:
 *                           type: number
 *                     payments:
 *                       type: object
 *                     collectionActions:
 *                       type: object
 *                     clients:
 *                       type: object
 */
export const getStatistics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};

  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  // Invoice statistics
  const totalInvoices = await Invoice.countDocuments(dateFilter);
  const pendingInvoices = await Invoice.countDocuments({ ...dateFilter, status: 'pending' });
  const overdueInvoices = await Invoice.countDocuments({ ...dateFilter, status: 'overdue' });
  const paidInvoices = await Invoice.countDocuments({ ...dateFilter, status: 'paid' });

  // Amount statistics
  const invoices = await Invoice.find(dateFilter);
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.amount, 0);
  const totalPaidAmount = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalOutstandingAmount = totalAmount - totalPaidAmount;

  // Payment statistics
  const paymentFilter = {};
  if (startDate || endDate) {
    paymentFilter.paymentDate = {};
    if (startDate) paymentFilter.paymentDate.$gte = new Date(startDate);
    if (endDate) paymentFilter.paymentDate.$lte = new Date(endDate);
  }
  const totalPayments = await Payment.countDocuments(paymentFilter);
  const payments = await Payment.find(paymentFilter);
  const totalPaymentAmount = payments.reduce((sum, pay) => sum + pay.amount, 0);

  // Collection action statistics
  const actionFilter = {};
  if (startDate || endDate) {
    actionFilter.actionDate = {};
    if (startDate) actionFilter.actionDate.$gte = new Date(startDate);
    if (endDate) actionFilter.actionDate.$lte = new Date(endDate);
  }
  const totalActions = await CollectionAction.countDocuments(actionFilter);
  const actionsByType = await CollectionAction.aggregate([
    { $match: actionFilter },
    { $group: { _id: '$actionType', count: { $sum: 1 } } },
  ]);

  // Client statistics
  const totalClients = await Client.countDocuments();
  const activeClients = await Client.countDocuments({ isActive: true });

  res.json({
    success: true,
    data: {
      invoices: {
        total: totalInvoices,
        pending: pendingInvoices,
        overdue: overdueInvoices,
        paid: paidInvoices,
      },
      amounts: {
        total: totalAmount,
        paid: totalPaidAmount,
        outstanding: totalOutstandingAmount,
      },
      payments: {
        total: totalPayments,
        totalAmount: totalPaymentAmount,
      },
      collectionActions: {
        total: totalActions,
        byType: actionsByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
      },
      clients: {
        total: totalClients,
        active: activeClients,
      },
    },
  });
});

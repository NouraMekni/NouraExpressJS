import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: [true, 'Le numéro de facture est requis'],
    unique: true,
    trim: true,
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Le client est requis'],
  },
  amount: {
    type: Number,
    required: [true, 'Le montant est requis'],
    min: [0, 'Le montant doit être positif'],
  },
  dueDate: {
    type: Date,
    required: [true, 'La date d\'échéance est requise'],
  },
  issueDate: {
    type: Date,
    required: [true, 'La date d\'émission est requise'],
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'cancelled'],
    default: 'pending',
    required: true,
  },
  description: {
    type: String,
    trim: true,
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: [0, 'Le montant payé doit être positif'],
  },
  paidDate: {
    type: Date,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update status based on paidAmount and dueDate
invoiceSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  
  // Auto-update status
  if (this.paidAmount >= this.amount) {
    this.status = 'paid';
    if (!this.paidDate) {
      this.paidDate = new Date();
    }
  } else if (this.status === 'paid' && this.paidAmount < this.amount) {
    this.status = 'pending';
  } else if (this.status !== 'cancelled' && this.dueDate < new Date() && this.paidAmount < this.amount) {
    this.status = 'overdue';
  }
  
  next();
});

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;

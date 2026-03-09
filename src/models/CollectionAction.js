import mongoose from 'mongoose';

const collectionActionSchema = new mongoose.Schema({
  invoice: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    required: [true, 'La facture est requise'],
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Le client est requis'],
  },
  actionType: {
    type: String,
    enum: ['email', 'phone_call', 'letter', 'meeting', 'legal_notice', 'other'],
    required: [true, 'Le type d\'action est requis'],
  },
  description: {
    type: String,
    required: [true, 'La description est requise'],
    trim: true,
  },
  actionDate: {
    type: Date,
    required: [true, 'La date d\'action est requise'],
    default: Date.now,
  },
  nextActionDate: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['planned', 'completed', 'cancelled'],
    default: 'completed',
    required: true,
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  result: {
    type: String,
    trim: true,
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

collectionActionSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

const CollectionAction = mongoose.model('CollectionAction', collectionActionSchema);

export default CollectionAction;

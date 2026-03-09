import Joi from 'joi';

export const createInvoiceSchema = Joi.object({
  invoiceNumber: Joi.string().trim().required().messages({
    'string.empty': 'Le numéro de facture est requis',
    'any.required': 'Le numéro de facture est requis',
  }),
  client: Joi.string().required().messages({
    'string.empty': 'Le client est requis',
    'any.required': 'Le client est requis',
  }),
  amount: Joi.number().positive().required().messages({
    'number.positive': 'Le montant doit être positif',
    'any.required': 'Le montant est requis',
  }),
  dueDate: Joi.date().required().messages({
    'date.base': 'La date d\'échéance est requise',
    'any.required': 'La date d\'échéance est requise',
  }),
  issueDate: Joi.date().default(Date.now),
  status: Joi.string().valid('pending', 'paid', 'overdue', 'cancelled').default('pending'),
  description: Joi.string().trim(),
  assignedTo: Joi.string(),
});

export const updateInvoiceSchema = Joi.object({
  invoiceNumber: Joi.string().trim(),
  client: Joi.string(),
  amount: Joi.number().positive(),
  dueDate: Joi.date(),
  issueDate: Joi.date(),
  status: Joi.string().valid('pending', 'paid', 'overdue', 'cancelled'),
  description: Joi.string().trim(),
  paidAmount: Joi.number().min(0),
  paidDate: Joi.date(),
  assignedTo: Joi.string(),
});

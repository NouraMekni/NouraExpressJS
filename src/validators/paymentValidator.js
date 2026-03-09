import Joi from 'joi';

export const createPaymentSchema = Joi.object({
  invoice: Joi.string().required().messages({
    'string.empty': 'La facture est requise',
    'any.required': 'La facture est requise',
  }),
  amount: Joi.number().positive().required().messages({
    'number.positive': 'Le montant doit être positif',
    'any.required': 'Le montant est requis',
  }),
  paymentDate: Joi.date().default(Date.now),
  paymentMethod: Joi.string().valid('cash', 'check', 'bank_transfer', 'card', 'other').default('bank_transfer'),
  reference: Joi.string().trim(),
  notes: Joi.string().trim(),
});

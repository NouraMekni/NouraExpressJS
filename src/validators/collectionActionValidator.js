import Joi from 'joi';

export const createCollectionActionSchema = Joi.object({
  invoice: Joi.string().required().messages({
    'string.empty': 'La facture est requise',
    'any.required': 'La facture est requise',
  }),
  client: Joi.string().required().messages({
    'string.empty': 'Le client est requis',
    'any.required': 'Le client est requis',
  }),
  actionType: Joi.string().valid('email', 'phone_call', 'letter', 'meeting', 'legal_notice', 'other').required().messages({
    'any.only': 'Type d\'action invalide',
    'any.required': 'Le type d\'action est requis',
  }),
  description: Joi.string().trim().required().messages({
    'string.empty': 'La description est requise',
    'any.required': 'La description est requise',
  }),
  actionDate: Joi.date().default(Date.now),
  nextActionDate: Joi.date(),
  status: Joi.string().valid('planned', 'completed', 'cancelled').default('completed'),
  result: Joi.string().trim(),
});

export const updateCollectionActionSchema = Joi.object({
  actionType: Joi.string().valid('email', 'phone_call', 'letter', 'meeting', 'legal_notice', 'other'),
  description: Joi.string().trim(),
  actionDate: Joi.date(),
  nextActionDate: Joi.date(),
  status: Joi.string().valid('planned', 'completed', 'cancelled'),
  result: Joi.string().trim(),
});

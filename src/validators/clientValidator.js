import Joi from 'joi';

export const createClientSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    'string.empty': 'Le nom du client est requis',
    'any.required': 'Le nom du client est requis',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Email invalide',
    'string.empty': 'L\'email est requis',
    'any.required': 'L\'email est requis',
  }),
  phone: Joi.string().trim().required().messages({
    'string.empty': 'Le téléphone est requis',
    'any.required': 'Le téléphone est requis',
  }),
  address: Joi.object({
    street: Joi.string().trim(),
    city: Joi.string().trim(),
    postalCode: Joi.string().trim(),
    country: Joi.string().trim().default('France'),
  }),
  companyName: Joi.string().trim(),
  siret: Joi.string().trim(),
  notes: Joi.string().trim(),
  isActive: Joi.boolean().default(true),
});

export const updateClientSchema = Joi.object({
  name: Joi.string().trim(),
  email: Joi.string().email().lowercase().trim(),
  phone: Joi.string().trim(),
  address: Joi.object({
    street: Joi.string().trim(),
    city: Joi.string().trim(),
    postalCode: Joi.string().trim(),
    country: Joi.string().trim(),
  }),
  companyName: Joi.string().trim(),
  siret: Joi.string().trim(),
  notes: Joi.string().trim(),
  isActive: Joi.boolean(),
});

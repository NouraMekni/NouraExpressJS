import Joi from 'joi';

export const registerSchema = Joi.object({
  firstName: Joi.string().trim().required().messages({
    'string.empty': 'Le prénom est requis',
    'any.required': 'Le prénom est requis',
  }),
  lastName: Joi.string().trim().required().messages({
    'string.empty': 'Le nom est requis',
    'any.required': 'Le nom est requis',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Email invalide',
    'string.empty': 'L\'email est requis',
    'any.required': 'L\'email est requis',
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Le mot de passe doit contenir au moins 6 caractères',
    'string.empty': 'Le mot de passe est requis',
    'any.required': 'Le mot de passe est requis',
  }),
  role: Joi.string().valid('agent', 'manager', 'admin').default('agent'),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Email invalide',
    'string.empty': 'L\'email est requis',
    'any.required': 'L\'email est requis',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Le mot de passe est requis',
    'any.required': 'Le mot de passe est requis',
  }),
});

export const updateUserSchema = Joi.object({
  firstName: Joi.string().trim(),
  lastName: Joi.string().trim(),
  email: Joi.string().email().lowercase().trim(),
  role: Joi.string().valid('agent', 'manager', 'admin'),
  isActive: Joi.boolean(),
});

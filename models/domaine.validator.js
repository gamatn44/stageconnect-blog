const Joi = require('joi');

const create = Joi.object({
  nom: Joi.string().min(2).max(80).required(),
  description: Joi.string().allow(''),
  motsCles: Joi.array().items(Joi.string()).default([]),
  actif: Joi.boolean().default(true),
});
const update = Joi.object({
  nom: Joi.string().min(2).max(80),
  description: Joi.string().allow(''),
  motsCles: Joi.array().items(Joi.string()),
  actif: Joi.boolean(),
}).min(1);

module.exports = { create, update };

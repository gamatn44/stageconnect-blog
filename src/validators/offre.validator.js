const Joi = require('joi');
const { TYPES } = require('../models/Offre');

const objectId = Joi.string().hex().length(24);

const create = Joi.object({
  titre: Joi.string().min(3).max(150).required(),
  description: Joi.string().min(10).required(),
  domaine: objectId.required(),
  ville: Joi.string().min(2).required(),
  dureeMois: Joi.number().integer().min(1).max(12).required(),
  typeStage: Joi.string().valid(...TYPES).default('AUTRE'),
  competences: Joi.array().items(Joi.string().min(1)).default([]),
  dateLimite: Joi.date().greater('now'),
  // réservés à l'admin (publication au nom d'une entreprise)
  entrepriseId: Joi.string(),
  entrepriseNom: Joi.string(),
});

const update = Joi.object({
  titre: Joi.string().min(3).max(150),
  description: Joi.string().min(10),
  domaine: objectId,
  ville: Joi.string().min(2),
  dureeMois: Joi.number().integer().min(1).max(12),
  typeStage: Joi.string().valid(...TYPES),
  competences: Joi.array().items(Joi.string().min(1)),
  dateLimite: Joi.date().greater('now').allow(null),
}).min(1);

const list = Joi.object({
  q: Joi.string().max(100),
  domaine: objectId,
  ville: Joi.string(),
  typeStage: Joi.string(),
  dureeMin: Joi.number().integer().min(1),
  dureeMax: Joi.number().integer().max(12),
  competences: Joi.string(),
  statut: Joi.string().valid('ouverte', 'cloturee', 'all'),
  entrepriseId: Joi.string(),
  source: Joi.string().valid('interne', 'externe'),
  dateLimiteAvant: Joi.date(),
  sort: Joi.string(),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(50),
});

const forceQuery = Joi.object({ force: Joi.boolean().default(false) });

const shopping = Joi.object({
  domaine: objectId.required(),
  providers: Joi.string(), // ex: remotive,arbeitnow
  limit: Joi.number().integer().min(1).max(100).default(20),
  internOnly: Joi.boolean().default(true),
});

module.exports = { create, update, list, forceQuery, shopping };

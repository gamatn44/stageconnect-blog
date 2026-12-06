const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../controller/ApiError');

/** Le JWT est déjà vérifié par la Gateway ; on le revérifie ici (défense en profondeur). */
function authenticate(req, _res, next) {
  // Mode test : on saute l'authentification (DISABLE_AUTH=true dans .env)
  if (process.env.DISABLE_AUTH === 'true') {
    req.user = { id: 'dev-001', role: 'admin', nom: 'Entreprise Dev', email: 'dev@example.com', valide: true };
    return next();
  }

  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Token manquant'));
  try {
    const p = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: String(p.id || p.sub),
      role: String(p.role || '').toLowerCase(), // etudiant | entreprise | encadrant | admin
      email: p.email,
      nom: p.nom || p.name,
      valide: p.valide === true,
    };
    next();
  } catch (_e) {
    next(new ApiError(401, 'Token invalide ou expiré'));
  }
}

const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, 'Accès refusé pour ce rôle'));


/** Une entreprise doit avoir été validée par l'admin pour publier. */
function requireValidatedCompany(req, _res, next) {
  if (req.user.role === 'entreprise' && env.requireCompanyValidation && !req.user.valide) {
    return next(new ApiError(403, "Votre entreprise n'a pas encore été validée par l'administrateur"));
  }
  next();
}

module.exports = { authenticate, authorize, requireValidatedCompany };
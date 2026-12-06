function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route introuvable: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'CastError') { status = 400; message = `Identifiant invalide: ${err.value}`; }
  if (err.code === 11000) { status = 409; message = 'Valeur déjà existante (doublon)'; }
  if (status === 500) { console.error(err); message = 'Erreur interne du serveur'; }
  res.status(status).json({ success: false, message, details: err.details });
}

module.exports = { notFound, errorHandler };

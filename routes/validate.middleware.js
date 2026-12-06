const ApiError = require('../controller/ApiError');

const validate = (schema, source = 'body') => (req, _res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
  if (error) {
    return next(new ApiError(400, 'Données invalides', error.details.map((d) => d.message)));
  }
  if (source === 'query') {
    Object.defineProperty(req, 'query', { value, writable: true, configurable: true });
  } else {
    req[source] = value;
  }
  next();
};

module.exports = validate;

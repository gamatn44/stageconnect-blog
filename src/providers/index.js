const providers = {
  remotive: require('./remotive'),
  arbeitnow: require('./arbeitnow'),
  linkedin: require('./linkedin'),
};
const DEFAULT_PROVIDERS = ['remotive', 'arbeitnow'];

const resolve = (names) =>
  (names && names.length ? names : DEFAULT_PROVIDERS).map((n) => providers[n]).filter(Boolean);

module.exports = { providers, resolve, DEFAULT_PROVIDERS };

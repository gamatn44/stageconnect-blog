const providers = {
  remotive: require('./remotive.provider'),
  arbeitnow: require('./arbeitnow.provider'),
  linkedin: require('./linkedin.provider'),
};
const DEFAULT_PROVIDERS = ['remotive', 'arbeitnow'];

const resolve = (names) =>
  (names && names.length ? names : DEFAULT_PROVIDERS).map((n) => providers[n]).filter(Boolean);

module.exports = { providers, resolve, DEFAULT_PROVIDERS };

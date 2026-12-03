const createError = require('http-errors');
const express = require('express');
const logger = require('morgan');
const mongoose = require('mongoose');

const dbconnection = require('./config/dbconnection.json');

mongoose
  .connect(dbconnection.url)
  .then(() => console.log('database connected!'))
  .catch((err) => console.log(err));

const healthRouter = require('./routes/health');
const apiRouter = require('./routes/api');

const app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use('/', healthRouter);
app.use('/api', apiRouter);

// catch 404 and forward to error handler
app.use((req, res, next) => {
  next(createError(404, 'Route introuvable'));
});

// error handler (JSON)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message,
    data: null,
    ...(req.app.get('env') === 'development' && { stack: err.stack }),
  });
});

const { register } = require('./config/consul');
const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`[user-service] port ${PORT}`);
  await register('user-service', PORT);
});

module.exports = app;

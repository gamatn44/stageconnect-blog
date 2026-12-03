const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const mongoose = require('mongoose');

const swaggerSpec = require('./docs/swagger');
const offreRoutes = require('./routes/offre.routes');
const domaineRoutes = require('./routes/domaine.routes');
const internalRoutes = require('./routes/internal.routes');
const { notFound, errorHandler } = require('./middlewares/error');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('tiny'));

app.get('/health', (_req, res) =>
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ status: mongoose.connection.readyState === 1 ? 'UP' : 'DOWN', db: mongoose.connection.readyState === 1 }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/offres', offreRoutes);
app.use('/api/domaines', domaineRoutes);
app.use('/internal', internalRoutes); // service-à-service uniquement (non routé par la Gateway)

app.use(notFound);
app.use(errorHandler);

module.exports = app;

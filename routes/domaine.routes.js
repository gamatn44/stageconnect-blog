const router = require('express').Router();
const c = require('../controller/domaine.controller');
const v = require('../models/domaine.validator');
const validate = require('./validate.middleware');
const { authenticate, authorize } = require('./auth.middleware');

router.use(authenticate);
router.get('/', c.list);
router.get('/:id', c.getOne);
router.post('/', authorize('admin'), validate(v.create), c.create);
router.put('/:id', authorize('admin'), validate(v.update), c.update);
router.delete('/:id', authorize('admin'), c.remove);

module.exports = router;

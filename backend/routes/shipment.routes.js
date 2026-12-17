const express = require('express');
const shipmentController = require('../controllers/shipment.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { createShipmentSchema, updateShipmentSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', shipmentController.list);
router.get('/:id', shipmentController.getById);
router.post('/', validate({ body: createShipmentSchema }), shipmentController.create);
router.patch('/:id', validate({ body: updateShipmentSchema }), shipmentController.update);

module.exports = router;

const ShipmentModel = require('../models/Shipment.model');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

async function list(req, res) {
  const shipments = await ShipmentModel.findAllByUser(req.user.id, {
    q: req.query.q || '',
    status: req.query.status || '',
  });
  return sendSuccess(res, {
    message: 'Shipments fetched',
    data: { shipments },
  });
}

async function getById(req, res) {
  const shipment = await ShipmentModel.findByIdAndUser(req.params.id, req.user.id);
  if (!shipment) {
    throw new AppError('Shipment not found', 404, 'SHIPMENT_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: 'Shipment fetched',
    data: { shipment },
  });
}

async function create(req, res) {
  const shipment = await ShipmentModel.createBooking(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Shipment ${shipment.reference} booked successfully`,
    data: { shipment },
  });
}

async function update(req, res) {
  const existing = await ShipmentModel.findByIdAndUser(req.params.id, req.user.id);
  if (!existing) {
    throw new AppError('Shipment not found', 404, 'SHIPMENT_NOT_FOUND');
  }

  if (req.body.status === 'Cancelled' && existing.status !== 'Booked') {
    throw new AppError(
      'Only newly Booked shipments can be cancelled online. Please open a support ticket for active dispatches.',
      400,
      'CANNOT_CANCEL_ACTIVE_SHIPMENT'
    );
  }

  const shipment = await ShipmentModel.updateByIdAndUser(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    message: 'Shipment updated',
    data: { shipment },
  });
}

module.exports = {
  list,
  getById,
  create,
  update,
};

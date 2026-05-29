const catchAsync = require("./catchAsync");
const AppError = require("./AppError");

const crudFactory = (Model, notFoundMessage) => ({
  getAll: catchAsync(async (_req, res) => {
    res.json(await Model.find());
  }),

  getById: catchAsync(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new AppError(notFoundMessage, 404);
    res.json(doc);
  }),

  create: catchAsync(async (req, res) => {
    const doc = await new Model(req.body).save();
    res.status(201).json(doc);
  }),

  update: catchAsync(async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!doc) throw new AppError(notFoundMessage, 404);
    res.json(doc);
  }),

  remove: catchAsync(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw new AppError(notFoundMessage, 404);
    res.status(204).send();
  }),
});

module.exports = crudFactory;

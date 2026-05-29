const Motorcycle = require("../models/Motorcycle");
const crudFactory = require("../utils/crudFactory");

module.exports = crudFactory(Motorcycle, "Moto não encontrada");

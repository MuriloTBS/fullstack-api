const Car = require("../models/Car");
const crudFactory = require("../utils/crudFactory");

module.exports = crudFactory(Car, "Carro não encontrado");

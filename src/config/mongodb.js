const mongoose = require("mongoose");

const connect = async () => {
  await mongoose.connect(process.env.MONGO_URL);
};

const close = async () => {
  await mongoose.disconnect();
};

module.exports = { connect, close };

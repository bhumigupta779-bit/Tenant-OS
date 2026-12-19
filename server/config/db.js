const mongoose = require('mongoose');

/**
 * Connect Mongoose's default connection to the master database.
 * @returns {Promise<import('mongoose').Connection>}
 */
async function connectDB() {
  const { MASTER_DB_URI } = process.env;

  if (!MASTER_DB_URI) {
    throw new Error('MASTER_DB_URI is required to connect to the master database.');
  }

  try {
    const connection = await mongoose.connect(MASTER_DB_URI);
    console.log(`MongoDB master database connected: ${connection.connection.name}`);

    return connection;
  } catch (error) {
    const connectionError = new Error(
      'MongoDB connection failed. Check the Atlas URI, database user credentials, and IP access list.'
    );
    connectionError.cause = error;
    throw connectionError;
  }
}

module.exports = connectDB;

const mongoose = require('mongoose');

const DATABASE_NAME_PATTERN = /^tenant_[a-z0-9_]+$/;
const TENANT_SCHEMAS = Object.freeze({
  User: require('../models/User'),
  Role: require('../models/Role'),
  Permission: require('../models/Permission'),
  ApiUsage: require('../models/ApiUsage'),
});

/**
 * Get the cached database connection for a validated tenant record.
 * @param {{ dbName?: string } | null | undefined} tenant Master-database tenant record.
 * @returns {import('mongoose').Connection}
 */
function getTenantConnection(tenant) {
  if (!tenant || typeof tenant !== 'object') {
    throw new TypeError('A tenant record is required.');
  }

  if (
    typeof tenant.dbName !== 'string' ||
    !DATABASE_NAME_PATTERN.test(tenant.dbName)
  ) {
    throw new Error('Tenant database name is missing or unsafe.');
  }

  if (mongoose.connection.readyState !== 1) {
    throw new Error('Connect to the master database before opening a tenant database.');
  }

  return mongoose.connection.useDb(tenant.dbName, { useCache: true });
}

/**
 * Get or register a supported model on a tenant database connection.
 * @param {import('mongoose').Connection} connection Valid tenant database connection.
 * @param {'User' | 'Role' | 'Permission' | 'ApiUsage'} modelName Tenant model to register.
 * @returns {import('mongoose').Model}
 */
function getTenantModel(connection, modelName) {
  if (
    !connection ||
    connection === mongoose.connection ||
    typeof connection.model !== 'function' ||
    !DATABASE_NAME_PATTERN.test(connection.name || '')
  ) {
    throw new TypeError('A tenant database connection is required.');
  }

  const schema = TENANT_SCHEMAS[modelName];
  if (!schema) {
    throw new Error(`Unsupported tenant model: ${modelName}`);
  }

  return connection.models[modelName] || connection.model(modelName, schema);
}

module.exports = { getTenantConnection, getTenantModel };

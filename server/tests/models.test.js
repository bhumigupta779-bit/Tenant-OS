const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');

const PermissionSchema = require('../models/Permission');
const RoleSchema = require('../models/Role');
const ApiUsageSchema = require('../models/ApiUsage');
const Tenant = require('../models/tenant/Tenant');
const UserSchema = require('../models/User');
const { getTenantModel } = require('../config/tenantConnection');
const { seedTenantData } = require('../scripts/seed');

const tenantConnection = mongoose.createConnection();
const Permission = tenantConnection.model('Permission', PermissionSchema);
const Role = tenantConnection.model('Role', RoleSchema);
const User = tenantConnection.model('User', UserSchema);
const ApiUsage = tenantConnection.model('ApiUsage', ApiUsageSchema);

function hasUniqueIndex(schema, fields) {
  return schema.indexes().some(([indexFields, options]) => {
    const sameFields =
      Object.keys(indexFields).length === Object.keys(fields).length &&
      Object.entries(fields).every(
        ([field, direction]) => indexFields[field] === direction
      );
    return sameFields && options.unique === true;
  });
}

test('Tenant validates and normalizes its company name and subdomain', async () => {
  const tenant = new Tenant({
    name: ' Acme Inc ',
    subdomain: 'Acme-Group',
    dbName: 'tenant_acme',
  });

  await tenant.validate();

  assert.equal(tenant.name, 'Acme Inc');
  assert.equal(tenant.subdomain, 'acme-group');
  assert.equal(tenant.dbName, 'tenant_acme');
  assert.equal(tenant.primaryColor, '#2563eb');
  assert.equal(tenant.status, 'active');
  assert.equal(Tenant.schema.options.timestamps, true);
  assert.equal(hasUniqueIndex(Tenant.schema, { subdomain: 1 }), true);
});

test('Tenant rejects invalid subdomains and statuses', async () => {
  const tenant = new Tenant({
    name: 'Acme Inc',
    subdomain: '-invalid-',
    dbName: 'unsafe-name',
    status: 'pending',
  });

  await assert.rejects(tenant.validate(), (error) => {
    assert.ok(error.errors.subdomain);
    assert.ok(error.errors.dbName);
    assert.ok(error.errors.status);
    return true;
  });
});

test('Tenant model registration is cached and rejects master connections', () => {
  const connection = mongoose.connection.useDb('tenant_model_test', {
    useCache: true,
  });
  const firstUserModel = getTenantModel(connection, 'User');
  const secondUserModel = getTenantModel(connection, 'User');
  const usageModel = getTenantModel(connection, 'ApiUsage');

  assert.strictEqual(firstUserModel, secondUserModel);
  assert.strictEqual(firstUserModel.db, connection);
  assert.strictEqual(usageModel, connection.models.ApiUsage);
  assert.throws(
    () => getTenantModel(mongoose.connection, 'User'),
    /tenant database connection is required/i
  );
  assert.throws(
    () => getTenantModel(connection, 'Tenant'),
    /unsupported tenant model/i
  );
});

test('Tenant validates its database name and branding fields', async () => {
  const tenant = new Tenant({
    name: 'Acme Inc',
    subdomain: 'acme',
    dbName: 'TENANT_ABC',
    primaryColor: '#7C3AED',
    logoUrl: 'https://example.test/acme.svg',
  });

  await tenant.validate();

  assert.equal(tenant.dbName, 'tenant_abc');
  assert.equal(tenant.primaryColor, '#7c3aed');
  assert.equal(tenant.logoUrl, 'https://example.test/acme.svg');
  assert.equal(hasUniqueIndex(Tenant.schema, { dbName: 1 }), true);
});

test('User hashes passwords and verifies them without serializing the hash', async () => {
  const user = new User({
    tenantId: new mongoose.Types.ObjectId(),
    name: 'Avery Admin',
    email: ' ADMIN@EXAMPLE.COM ',
    roleId: new mongoose.Types.ObjectId(),
    password: 'correct horse battery staple',
  });

  await user.validate();

  assert.equal(user.email, 'admin@example.com');
  assert.match(user.passwordHash, /^scrypt\$32768\$8\$1\$/);
  assert.notEqual(user.passwordHash, 'correct horse battery staple');
  assert.equal(user.toJSON().passwordHash, undefined);
  assert.equal(await user.verifyPassword('correct horse battery staple'), true);
  assert.equal(await user.verifyPassword('incorrect password'), false);
  assert.equal(User.schema.options.timestamps, true);
  assert.equal(User.schema.path('tenantId').instance, 'ObjectId');
  assert.equal(User.schema.path('roleId').options.ref, 'Role');
  assert.equal(
    hasUniqueIndex(User.schema, { tenantId: 1, email: 1 }),
    true
  );
});

test('User rejects plaintext passwordHash values and short passwords', async () => {
  const plaintextHash = new User({
    tenantId: new mongoose.Types.ObjectId(),
    name: 'Avery Admin',
    email: 'admin@example.com',
    roleId: new mongoose.Types.ObjectId(),
    passwordHash: 'plaintext-password',
  });

  await assert.rejects(plaintextHash.validate(), (error) => {
    assert.ok(error.errors.passwordHash);
    return true;
  });

  const shortPassword = new User({
    tenantId: new mongoose.Types.ObjectId(),
    name: 'Avery Admin',
    email: 'admin@example.com',
    roleId: new mongoose.Types.ObjectId(),
    password: 'short',
  });

  await assert.rejects(shortPassword.validate(), (error) => {
    assert.ok(error.errors.password);
    return true;
  });
});

test('Role references tenant and permission documents with tenant-scoped uniqueness', async () => {
  const permissionId = new mongoose.Types.ObjectId();
  const role = new Role({
    tenantId: new mongoose.Types.ObjectId(),
    name: ' Tenant Admin ',
    permissions: [permissionId],
  });

  await role.validate();

  assert.equal(role.name, 'tenant admin');
  assert.equal(role.permissions[0].toString(), permissionId.toString());
  assert.equal(Role.schema.path('tenantId').instance, 'ObjectId');
  assert.equal(Role.schema.path('permissions').embeddedSchemaType.options.ref, 'Permission');
  assert.equal(Role.schema.options.timestamps, true);
  assert.equal(hasUniqueIndex(Role.schema, { tenantId: 1, name: 1 }), true);
});

test('Role rejects duplicate permission references', async () => {
  const permissionId = new mongoose.Types.ObjectId();
  const role = new Role({
    tenantId: new mongoose.Types.ObjectId(),
    name: 'tenant admin',
    permissions: [permissionId, permissionId],
  });

  await assert.rejects(role.validate(), (error) => {
    assert.ok(error.errors.permissions);
    return true;
  });
});

test('Permission validates and normalizes its globally unique key', async () => {
  const permission = new Permission({
    key: ' USERS:READ ',
    description: 'Read tenant users.',
  });

  await permission.validate();

  assert.equal(permission.key, 'users:read');
  assert.equal(hasUniqueIndex(Permission.schema, { key: 1 }), true);
});

test('Permission rejects invalid keys and missing descriptions', async () => {
  const permission = new Permission({
    key: 'invalid key',
  });

  await assert.rejects(permission.validate(), (error) => {
    assert.ok(error.errors.key);
    assert.ok(error.errors.description);
    return true;
  });
});

test('Seed refuses a short password before requiring a database connection', async () => {
  await assert.rejects(seedTenantData('too-short'), /SEED_PASSWORD/);
});

test('Seed data validates CSVs before requiring a master database connection', async () => {
  await assert.rejects(
    seedTenantData('valid-long-seed-password'),
    /Connect to the master database/
  );
});

test('ApiUsage validates rows and declares the tenant/day/endpoint unique index', async () => {
  const usage = new ApiUsage({
    tenantId: new mongoose.Types.ObjectId(),
    date: new Date('2026-12-19T00:00:00.000Z'),
    endpoint: ' /api/health ',
    requests: 42,
  });

  await usage.validate();

  assert.equal(usage.endpoint, '/api/health');
  assert.equal(ApiUsage.schema.options.timestamps, true);
  assert.equal(
    hasUniqueIndex(ApiUsage.schema, {
      tenantId: 1,
      date: 1,
      endpoint: 1,
    }),
    true
  );
  const usageUniqueIndex = ApiUsage.schema.indexes().find(
    ([fields, options]) =>
      options.unique &&
      fields.tenantId === 1 &&
      fields.date === 1 &&
      fields.endpoint === 1
  );
  assert.equal(usageUniqueIndex[1].name, 'uniq_usage_per_tenant_day_endpoint');

  const invalidUsage = new ApiUsage({
    tenantId: new mongoose.Types.ObjectId(),
    date: 'not-a-date',
    endpoint: '/api/health',
    requests: 1.5,
  });
  await assert.rejects(invalidUsage.validate(), (error) => {
    assert.ok(error.errors.date);
    assert.ok(error.errors.requests);
    return true;
  });
});

require('dotenv').config();

const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');

const connectDB = require('../config/db');
const {
  getTenantConnection,
  getTenantModel,
} = require('../config/tenantConnection');
const { seedTenantData } = require('../scripts/seed');
const Tenant = require('../models/tenant/Tenant');

test('Tenant connection manager rejects missing tenants', () => {
  assert.throws(() => getTenantConnection(null), /tenant record is required/i);
  assert.throws(() => getTenantConnection(undefined), /tenant record is required/i);
});

test('Tenant connection manager rejects unsafe database names', () => {
  assert.throws(
    () => getTenantConnection({ dbName: 'tenant_abc/other' }),
    /missing or unsafe/i
  );
  assert.throws(
    () => getTenantConnection({ dbName: 'Tenant_abc' }),
    /missing or unsafe/i
  );
});

const hasIntegrationConfig =
  Boolean(process.env.MASTER_DB_URI) && Boolean(process.env.SEED_PASSWORD);

test(
  'ABC and XYZ tenant database connections isolate users',
  { skip: hasIntegrationConfig ? false : 'requires MASTER_DB_URI and SEED_PASSWORD' },
  async () => {
    try {
      await connectDB();
      await seedTenantData(process.env.SEED_PASSWORD);

      const abcTenant = await Tenant.findOne({ subdomain: 'abc' });
      const xyzTenant = await Tenant.findOne({ subdomain: 'xyz' });
      assert.ok(abcTenant);
      assert.ok(xyzTenant);

      const abcConnection = getTenantConnection(abcTenant);
      const xyzConnection = getTenantConnection(xyzTenant);
      assert.strictEqual(getTenantConnection(abcTenant), abcConnection);
      assert.strictEqual(getTenantConnection(xyzTenant), xyzConnection);

      const ABCUser = getTenantModel(abcConnection, 'User');
      const XYZUser = getTenantModel(xyzConnection, 'User');
      assert.strictEqual(getTenantModel(abcConnection, 'User'), ABCUser);

      const adminEmail = 'admin@tenantos.example';
      const abcViewerEmail = 'viewer+abc@tenantos.example';
      const xyzViewerEmail = 'viewer+xyz@tenantos.example';
      const seedEmails = [adminEmail, abcViewerEmail, xyzViewerEmail];
      const [abcUsers, xyzUsers] = await Promise.all([
        ABCUser.find({ email: { $in: seedEmails } }).lean(),
        XYZUser.find({ email: { $in: seedEmails } }).lean(),
      ]);

      assert.deepEqual(
        abcUsers.map((user) => user.email).sort(),
        [adminEmail, abcViewerEmail].sort()
      );
      assert.deepEqual(
        xyzUsers.map((user) => user.email).sort(),
        [adminEmail, xyzViewerEmail].sort()
      );

      const [abcAdmin, xyzAdmin] = await Promise.all([
        ABCUser.findOne({ email: adminEmail }),
        XYZUser.findOne({ email: adminEmail }),
      ]);
      assert.ok(abcAdmin);
      assert.ok(xyzAdmin);
      assert.equal(abcAdmin.name, 'ABC Technologies Admin');
      assert.equal(xyzAdmin.name, 'XYZ Solutions Admin');
    } finally {
      await mongoose.disconnect();
    }
  }
);

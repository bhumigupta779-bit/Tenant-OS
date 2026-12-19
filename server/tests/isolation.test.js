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

async function getTenantCounts(tenant) {
  const connection = getTenantConnection(tenant);
  const User = getTenantModel(connection, 'User');
  const Role = getTenantModel(connection, 'Role');
  const Permission = getTenantModel(connection, 'Permission');
  const ApiUsage = getTenantModel(connection, 'ApiUsage');
  const [users, roles, permissions, usage] = await Promise.all([
    User.countDocuments({ tenantId: tenant._id }),
    Role.countDocuments({ tenantId: tenant._id }),
    Permission.countDocuments(),
    ApiUsage.countDocuments({ tenantId: tenant._id }),
  ]);

  return { users, roles, permissions, usage };
}

test(
  'CSV seed data is isolated by tenant database and idempotent',
  {
    skip: hasIntegrationConfig
      ? false
      : 'requires MASTER_DB_URI and SEED_PASSWORD',
  },
  async () => {
    try {
      await connectDB();
      await seedTenantData(process.env.SEED_PASSWORD, { reset: true });

      const tenants = await Tenant.find({
        subdomain: { $in: ['abc', 'xyz', 'globex'] },
      });
      assert.equal(await Tenant.countDocuments(), 3);
      assert.equal(tenants.length, 3);

      const tenantsBySubdomain = new Map(
        tenants.map((tenant) => [tenant.subdomain, tenant])
      );
      const abc = tenantsBySubdomain.get('abc');
      const xyz = tenantsBySubdomain.get('xyz');
      const globex = tenantsBySubdomain.get('globex');
      assert.ok(abc);
      assert.ok(xyz);
      assert.ok(globex);
      assert.equal(globex.status, 'inactive');
      assert.equal(abc.primaryColor, '#2563eb');
      assert.equal(xyz.primaryColor, '#7c3aed');

      const expectedCounts = new Map([
        ['abc', { users: 7, roles: 4, permissions: 8, usage: 56 }],
        ['xyz', { users: 7, roles: 4, permissions: 8, usage: 56 }],
        ['globex', { users: 2, roles: 2, permissions: 8, usage: 0 }],
      ]);
      const firstCounts = new Map();
      for (const [subdomain, tenant] of tenantsBySubdomain) {
        const counts = await getTenantCounts(tenant);
        assert.deepEqual(counts, expectedCounts.get(subdomain));
        firstCounts.set(subdomain, counts);
      }

      const abcConnection = getTenantConnection(abc);
      const xyzConnection = getTenantConnection(xyz);
      const globexConnection = getTenantConnection(globex);
      const ABCUser = getTenantModel(abcConnection, 'User');
      const XYZUser = getTenantModel(xyzConnection, 'User');
      const GlobexUser = getTenantModel(globexConnection, 'User');
      const [abcUsers, xyzUsers] = await Promise.all([
        ABCUser.find().lean(),
        XYZUser.find().lean(),
      ]);
      assert.equal(abcUsers.length, 7);
      assert.equal(xyzUsers.length, 7);
      assert.equal(
        abcUsers.some((user) => user.email === 'priya.singh@xyz.example'),
        false
      );
      assert.equal(
        xyzUsers.some((user) => user.email === 'bhumi.sharma@abc.example'),
        false
      );

      const adminEmail = 'admin@tenantos.example';
      const adminRecords = await Promise.all(
        [ABCUser, XYZUser, GlobexUser].map((User) =>
          User.findOne({ email: adminEmail })
        )
      );
      assert.ok(adminRecords.every(Boolean));
      assert.equal(
        new Set(adminRecords.map((user) => user._id.toString())).size,
        3
      );

      const ABCRole = getTenantModel(abcConnection, 'Role');
      const XYZRole = getTenantModel(xyzConnection, 'Role');
      assert.ok(await ABCRole.exists({ tenantId: abc._id, name: 'auditor' }));
      assert.equal(
        await XYZRole.exists({ tenantId: xyz._id, name: 'auditor' }),
        null
      );
      assert.ok(
        await XYZRole.exists({ tenantId: xyz._id, name: 'billing-manager' })
      );
      assert.equal(
        await ABCRole.exists({ tenantId: abc._id, name: 'billing-manager' }),
        null
      );

      const manager = await ABCRole.findOne({
        tenantId: abc._id,
        name: 'manager',
      }).populate('permissions');
      const managerPermissionKeys = manager.permissions.map(
        (permission) => permission.key
      );
      assert.ok(managerPermissionKeys.includes('billing:read'));
      assert.equal(managerPermissionKeys.includes('billing:edit'), false);

      const adminRole = await ABCRole.findOne({
        tenantId: abc._id,
        name: 'admin',
      }).populate('permissions');
      assert.deepEqual(
        adminRole.permissions.map((permission) => permission.key).sort(),
        [
          'users:read',
          'users:write',
          'users:invite',
          'roles:manage',
          'billing:read',
          'billing:edit',
          'usage:read',
          'branding:edit',
        ].sort()
      );

      const defaultAdmin = await ABCUser.findOne({ email: adminEmail });
      const selectedAdmin = await ABCUser.findOne({ email: adminEmail }).select(
        '+passwordHash'
      );
      assert.equal(defaultAdmin.passwordHash, undefined);
      assert.match(selectedAdmin.passwordHash, /^scrypt\$/);
      assert.equal(selectedAdmin.toJSON().passwordHash, undefined);

      const masterCollectionNames = (
        await mongoose.connection.db
          .listCollections({}, { nameOnly: true })
          .toArray()
      ).map((collection) => collection.name.toLowerCase());
      for (const collectionName of ['users', 'roles', 'permissions', 'apiusages']) {
        assert.equal(masterCollectionNames.includes(collectionName), false);
      }

      await seedTenantData(process.env.SEED_PASSWORD);
      for (const [subdomain, tenant] of tenantsBySubdomain) {
        assert.deepEqual(
          await getTenantCounts(tenant),
          firstCounts.get(subdomain)
        );
      }
    } finally {
      await mongoose.disconnect();
    }
  }
);

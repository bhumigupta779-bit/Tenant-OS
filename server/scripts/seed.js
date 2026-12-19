const mongoose = require('mongoose');
const connectDB = require('../config/db');
const {
  getTenantConnection,
  getTenantModel,
} = require('../config/tenantConnection');
const Tenant = require('../models/tenant/Tenant');

const TENANT_SEEDS = [
  {
    name: 'ABC Technologies',
    subdomain: 'abc',
    dbName: 'tenant_abc',
    primaryColor: '#2563eb',
    label: 'ABC Technologies',
    viewerEmail: 'viewer+abc@tenantos.example',
  },
  {
    name: 'XYZ Solutions',
    subdomain: 'xyz',
    dbName: 'tenant_xyz',
    primaryColor: '#7c3aed',
    label: 'XYZ Solutions',
    viewerEmail: 'viewer+xyz@tenantos.example',
  },
];

const PERMISSION_SEEDS = [
  { key: 'users:read', description: 'View users in this tenant.' },
  { key: 'users:write', description: 'Create and update users in this tenant.' },
  { key: 'billing:edit', description: 'Manage billing settings for this tenant.' },
  { key: 'roles:manage', description: 'Manage roles and their permissions.' },
];

const ROLE_SEEDS = [
  {
    name: 'admin',
    permissions: ['users:read', 'users:write', 'billing:edit', 'roles:manage'],
  },
  {
    name: 'manager',
    permissions: ['users:read', 'users:write', 'billing:edit'],
  },
  {
    name: 'viewer',
    permissions: ['users:read'],
  },
];

const ADMIN_EMAIL = 'admin@tenantos.example';

/**
 * Seed the master tenant registry and each tenant's initial RBAC data.
 * @param {string} seedPassword Password used for the seed users; never logged.
 * @returns {Promise<Array<import('mongoose').Document>>} Seeded tenant records.
 */
async function seedTenantData(seedPassword) {
  if (typeof seedPassword !== 'string' || seedPassword.length < 12) {
    throw new Error('SEED_PASSWORD must contain at least 12 characters.');
  }

  if (mongoose.connection.readyState !== 1) {
    throw new Error('Connect to the master database before running the seed.');
  }

  await Tenant.createIndexes();
  const tenants = [];

  for (const tenantSeed of TENANT_SEEDS) {
    const tenant = await Tenant.findOneAndUpdate(
      { subdomain: tenantSeed.subdomain },
      {
        $set: {
          name: tenantSeed.name,
          dbName: tenantSeed.dbName,
          primaryColor: tenantSeed.primaryColor,
          status: 'active',
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );
    tenants.push(tenant);

    const connection = getTenantConnection(tenant);
    const User = getTenantModel(connection, 'User');
    const Role = getTenantModel(connection, 'Role');
    const Permission = getTenantModel(connection, 'Permission');

    await Promise.all([
      User.createIndexes(),
      Role.createIndexes(),
      Permission.createIndexes(),
    ]);

    const permissions = new Map();
    for (const permissionSeed of PERMISSION_SEEDS) {
      const permission = await Permission.findOneAndUpdate(
        { key: permissionSeed.key },
        { $set: { description: permissionSeed.description } },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
      permissions.set(permission.key, permission._id);
    }

    const roles = new Map();
    for (const roleSeed of ROLE_SEEDS) {
      const permissionIds = roleSeed.permissions.map((key) => permissions.get(key));
      const role = await Role.findOneAndUpdate(
        { tenantId: tenant._id, name: roleSeed.name },
        { $set: { permissions: permissionIds } },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
      roles.set(role.name, role._id);
    }

    const userSeeds = [
      {
        name: `${tenantSeed.label} Admin`,
        email: ADMIN_EMAIL,
        roleId: roles.get('admin'),
      },
      {
        name: `${tenantSeed.label} Viewer`,
        email: tenantSeed.viewerEmail,
        roleId: roles.get('viewer'),
      },
    ];

    for (const userSeed of userSeeds) {
      const filter = {
        tenantId: tenant._id,
        email: userSeed.email,
      };
      let user = await User.findOne(filter).select('+passwordHash');
      if (!user) {
        user = new User(filter);
      }

      user.name = userSeed.name;
      user.roleId = userSeed.roleId;
      user.status = 'active';
      user.password = seedPassword;
      await user.save();
    }

    console.log(
      `Seeded ${tenant.name} (${tenant.dbName}): 4 permissions, 3 roles, 2 users.`
    );
  }

  return tenants;
}

async function main() {
  const seedPassword = process.env.SEED_PASSWORD;
  if (typeof seedPassword !== 'string' || seedPassword.length < 12) {
    throw new Error('SEED_PASSWORD must contain at least 12 characters.');
  }

  try {
    await connectDB();
    await seedTenantData(seedPassword);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  require('dotenv').config();
  main().catch((error) => {
    console.error('Tenant seed failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { seedTenantData };

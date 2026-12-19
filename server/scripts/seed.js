const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const { parse } = require('csv-parse/sync');
const connectDB = require('../config/db');
const {
  getTenantConnection,
  getTenantModel,
} = require('../config/tenantConnection');
const Tenant = require('../models/tenant/Tenant');

const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data', 'seed');
const DATABASE_NAME_PATTERN = /^tenant_[a-z0-9_]+$/;
const SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const PERMISSION_KEY_PATTERN = /^[a-z][a-z0-9]*(?:[.:_-][a-z0-9]+)*$/;
const ROLE_NAME_PATTERN = /^[a-z0-9][a-z0-9 _-]*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUS_VALUES = new Set(['active', 'inactive']);
const CSV_HEADERS = {
  'tenants.csv': [
    'name',
    'subdomain',
    'dbName',
    'primaryColor',
    'logoUrl',
    'status',
  ],
  'permissions.csv': ['key', 'description'],
  'roles.csv': ['tenant', 'name', 'permissions'],
  'users.csv': ['tenant', 'name', 'email', 'role', 'status'],
  'api_usage.csv': ['tenant', 'date', 'endpoint', 'requests'],
};

function rowError(file, rowNumber, message) {
  throw new Error(`${file} row ${rowNumber}: ${message}`);
}

function readCsvRows(dataDir, filename) {
  let contents;
  try {
    contents = fs.readFileSync(path.join(dataDir, filename), 'utf8');
  } catch (error) {
    throw new Error(`${filename}: unable to read the CSV file.`, { cause: error });
  }

  let records;
  try {
    records = parse(contents, {
      bom: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch (error) {
    const rowNumber = error.lines || error.line || 'unknown';
    rowError(filename, rowNumber, `invalid CSV format: ${error.message}`);
  }

  if (!records.length) {
    rowError(filename, 1, 'missing CSV header.');
  }

  const headers = records[0];
  if (
    headers.length !== CSV_HEADERS[filename].length ||
    headers.some((header, index) => header !== CSV_HEADERS[filename][index])
  ) {
    rowError(
      filename,
      1,
      `expected headers ${CSV_HEADERS[filename].join(',')}.`
    );
  }

  return records.slice(1).map((values, index) => {
    const rowNumber = index + 2;
    if (values.length !== headers.length) {
      rowError(filename, rowNumber, 'column count does not match the header.');
    }

    return {
      ...Object.fromEntries(headers.map((header, column) => [header, values[column]])),
      _file: filename,
      _rowNumber: rowNumber,
    };
  });
}

function assertUnique(seen, key, file, rowNumber, description) {
  if (seen.has(key)) {
    rowError(file, rowNumber, `duplicate ${description}: ${key}.`);
  }
  seen.add(key);
}

function parseDate(value, file, rowNumber) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    rowError(file, rowNumber, `invalid date "${value}"; expected YYYY-MM-DD.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    rowError(file, rowNumber, `invalid date "${value}".`);
  }

  return date;
}

function loadSeedData(dataDir) {
  const tenantRows = readCsvRows(dataDir, 'tenants.csv');
  const permissionRows = readCsvRows(dataDir, 'permissions.csv');
  const roleRows = readCsvRows(dataDir, 'roles.csv');
  const userRows = readCsvRows(dataDir, 'users.csv');
  const usageRows = readCsvRows(dataDir, 'api_usage.csv');

  const subdomains = new Set();
  const dbNames = new Set();
  const tenants = tenantRows.map((row) => {
    const name = row.name.trim();
    const subdomain = row.subdomain.trim().toLowerCase();
    const dbName = row.dbName.trim().toLowerCase();
    const primaryColor = row.primaryColor.trim().toLowerCase();
    const logoUrl = row.logoUrl.trim();
    const status = row.status.trim().toLowerCase();

    if (name.length < 2 || name.length > 120) {
      rowError(row._file, row._rowNumber, 'name must be 2 to 120 characters.');
    }
    if (!SUBDOMAIN_PATTERN.test(subdomain)) {
      rowError(row._file, row._rowNumber, `invalid tenant subdomain "${subdomain}".`);
    }
    if (!DATABASE_NAME_PATTERN.test(dbName)) {
      rowError(row._file, row._rowNumber, `invalid tenant database name "${dbName}".`);
    }
    if (!/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/.test(primaryColor)) {
      rowError(row._file, row._rowNumber, `invalid primaryColor "${row.primaryColor}".`);
    }
    if (!STATUS_VALUES.has(status)) {
      rowError(row._file, row._rowNumber, `invalid status "${row.status}".`);
    }
    if (logoUrl.length > 2048) {
      rowError(row._file, row._rowNumber, 'logoUrl must not exceed 2048 characters.');
    }

    assertUnique(subdomains, subdomain, row._file, row._rowNumber, 'subdomain');
    assertUnique(dbNames, dbName, row._file, row._rowNumber, 'dbName');

    return {
      ...row,
      name,
      subdomain,
      dbName,
      primaryColor,
      logoUrl,
      status,
    };
  });
  const tenantsBySubdomain = new Map(
    tenants.map((tenant) => [tenant.subdomain, tenant])
  );

  const permissionKeys = new Set();
  const permissions = permissionRows.map((row) => {
    const key = row.key.trim().toLowerCase();
    const description = row.description.trim();
    if (!PERMISSION_KEY_PATTERN.test(key)) {
      rowError(row._file, row._rowNumber, `invalid permission key "${key}".`);
    }
    if (description.length < 1 || description.length > 500) {
      rowError(
        row._file,
        row._rowNumber,
        'description must be 1 to 500 characters.'
      );
    }
    assertUnique(permissionKeys, key, row._file, row._rowNumber, 'permission key');
    return { ...row, key, description };
  });

  const rolesSeen = new Set();
  const roles = roleRows.map((row) => {
    const tenant = row.tenant.trim().toLowerCase();
    const name = row.name.trim().toLowerCase();
    if (!tenantsBySubdomain.has(tenant)) {
      rowError(row._file, row._rowNumber, `unknown tenant subdomain "${tenant}".`);
    }
    if (!ROLE_NAME_PATTERN.test(name) || name.length < 2 || name.length > 64) {
      rowError(row._file, row._rowNumber, `invalid role name "${name}".`);
    }

    const roleKey = `${tenant}:${name}`;
    assertUnique(rolesSeen, roleKey, row._file, row._rowNumber, 'tenant role');

    const rawPermissionKeys = row.permissions.trim();
    const permissionList = rawPermissionKeys
      ? rawPermissionKeys.split(';').map((key) => key.trim().toLowerCase())
      : [];
    const rolePermissionKeys = new Set();
    for (const key of permissionList) {
      if (!key || !permissionKeys.has(key)) {
        rowError(
          row._file,
          row._rowNumber,
          `unknown permission key "${key}" in role "${name}".`
        );
      }
      assertUnique(
        rolePermissionKeys,
        key,
        row._file,
        row._rowNumber,
        `permission key in role "${name}"`
      );
    }

    return { ...row, tenant, name, permissionKeys: permissionList };
  });
  const roleKeys = new Set(roles.map((role) => `${role.tenant}:${role.name}`));

  const usersSeen = new Set();
  const users = userRows.map((row) => {
    const tenant = row.tenant.trim().toLowerCase();
    const name = row.name.trim();
    const email = row.email.trim().toLowerCase();
    const role = row.role.trim().toLowerCase();
    const status = row.status.trim().toLowerCase();

    if (!tenantsBySubdomain.has(tenant)) {
      rowError(row._file, row._rowNumber, `unknown tenant subdomain "${tenant}".`);
    }
    if (name.length < 2 || name.length > 120) {
      rowError(row._file, row._rowNumber, 'name must be 2 to 120 characters.');
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      rowError(row._file, row._rowNumber, `invalid email "${email}".`);
    }
    if (!roleKeys.has(`${tenant}:${role}`)) {
      rowError(row._file, row._rowNumber, `unknown role name "${role}" for tenant "${tenant}".`);
    }
    if (!STATUS_VALUES.has(status)) {
      rowError(row._file, row._rowNumber, `invalid status "${row.status}".`);
    }

    assertUnique(
      usersSeen,
      `${tenant}:${email}`,
      row._file,
      row._rowNumber,
      'tenant user email'
    );
    return { ...row, tenant, name, email, role, status };
  });

  const usageRowsSeen = new Set();
  const usage = usageRows.map((row) => {
    const tenant = row.tenant.trim().toLowerCase();
    const endpoint = row.endpoint.trim();
    const date = parseDate(row.date.trim(), row._file, row._rowNumber);
    const requestsText = row.requests.trim();
    const requests = Number(requestsText);

    if (!tenantsBySubdomain.has(tenant)) {
      rowError(row._file, row._rowNumber, `unknown tenant subdomain "${tenant}".`);
    }
    if (!endpoint || endpoint.length > 200) {
      rowError(row._file, row._rowNumber, 'endpoint must be 1 to 200 characters.');
    }
    if (!requestsText || !Number.isSafeInteger(requests) || requests < 0) {
      rowError(
        row._file,
        row._rowNumber,
        `requests must be a non-negative integer; received "${requestsText}".`
      );
    }

    const dateKey = date.toISOString().slice(0, 10);
    assertUnique(
      usageRowsSeen,
      `${tenant}:${dateKey}:${endpoint}`,
      row._file,
      row._rowNumber,
      'tenant/date/endpoint usage row'
    );
    return { ...row, tenant, date, endpoint, requests };
  });

  return { tenants, permissions, roles, users, usage };
}

function withRowContext(row, operation) {
  return operation().catch((error) => {
    const contextualError = new Error(
      `${row._file} row ${row._rowNumber}: ${error.message}`,
      { cause: error }
    );
    throw contextualError;
  });
}

function getTenantModels(tenant) {
  const connection = getTenantConnection(tenant);
  return {
    connection,
    User: getTenantModel(connection, 'User'),
    Role: getTenantModel(connection, 'Role'),
    Permission: getTenantModel(connection, 'Permission'),
    ApiUsage: getTenantModel(connection, 'ApiUsage'),
  };
}

async function resetTenantDatabases(tenantRecords) {
  for (const tenant of tenantRecords) {
    const models = getTenantModels(tenant);
    await Promise.all(
      [models.User, models.Role, models.Permission, models.ApiUsage].map(
        (Model) => Model.deleteMany({})
      )
    );
  }
}

async function upsertUser(User, tenant, row, roleId, seedPassword) {
  const filter = { tenantId: tenant._id, email: row.email };
  const candidate = new User({
    ...filter,
    name: row.name,
    roleId,
    status: row.status,
    password: seedPassword,
  });
  await candidate.validate();

  return withRowContext(row, () =>
    User.findOneAndUpdate(
      filter,
      {
        $set: {
          tenantId: tenant._id,
          name: row.name,
          email: row.email,
          roleId,
          status: row.status,
          passwordHash: candidate.passwordHash,
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    )
  );
}

/**
 * Import the CSV dataset into the master tenant registry and tenant databases.
 * @param {string} seedPassword Seed-user password; must be at least 12 characters.
 * @param {{ reset?: boolean, dataDir?: string }} options Optional reset and CSV directory.
 * @returns {Promise<Array<import('mongoose').Document>>} Seeded master tenant records.
 */
async function seedTenantData(seedPassword, options = {}) {
  if (
    typeof seedPassword !== 'string' ||
    seedPassword.length < 12 ||
    seedPassword.length > 128
  ) {
    throw new Error('SEED_PASSWORD must contain 12 to 128 characters.');
  }

  const { reset = false, dataDir = DEFAULT_DATA_DIR } = options;
  if (typeof reset !== 'boolean') {
    throw new TypeError('The seed reset option must be a boolean.');
  }
  if (typeof dataDir !== 'string' || !dataDir.trim()) {
    throw new TypeError('The seed dataDir option must be a non-empty path.');
  }

  const seedData = loadSeedData(path.resolve(dataDir));
  if (mongoose.connection.readyState !== 1) {
    throw new Error('Connect to the master database before running the seed.');
  }

  await Tenant.createIndexes();
  const tenantRecords = new Map();
  for (const row of seedData.tenants) {
    const update = {
      $set: {
        name: row.name,
        dbName: row.dbName,
        primaryColor: row.primaryColor,
        status: row.status,
      },
    };
    if (row.logoUrl) {
      update.$set.logoUrl = row.logoUrl;
    }

    const tenant = await withRowContext(row, () =>
      Tenant.findOneAndUpdate({ subdomain: row.subdomain }, update, {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      })
    );
    tenantRecords.set(row.subdomain, tenant);
  }

  if (reset) {
    await resetTenantDatabases([...tenantRecords.values()]);
  }

  const summary = [];
  for (const tenantRow of seedData.tenants) {
    const tenant = tenantRecords.get(tenantRow.subdomain);
    const models = getTenantModels(tenant);
    const { User, Role, Permission, ApiUsage } = models;

    await Promise.all([
      User.createIndexes(),
      Role.createIndexes(),
      Permission.createIndexes(),
      ApiUsage.createIndexes(),
    ]);

    const permissionIds = new Map();
    for (const row of seedData.permissions) {
      const permission = await withRowContext(row, () =>
        Permission.findOneAndUpdate(
          { key: row.key },
          { $set: { description: row.description } },
          {
            returnDocument: 'after',
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        )
      );
      permissionIds.set(permission.key, permission._id);
    }

    const roleIds = new Map();
    for (const row of seedData.roles.filter(
      (role) => role.tenant === tenantRow.subdomain
    )) {
      const role = await withRowContext(row, () =>
        Role.findOneAndUpdate(
          { tenantId: tenant._id, name: row.name },
          {
            $set: {
              permissions: row.permissionKeys.map((key) => permissionIds.get(key)),
            },
          },
          {
            returnDocument: 'after',
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        )
      );
      roleIds.set(role.name, role._id);
    }

    for (const row of seedData.users.filter(
      (user) => user.tenant === tenantRow.subdomain
    )) {
      await upsertUser(User, tenant, row, roleIds.get(row.role), seedPassword);
    }

    for (const row of seedData.usage.filter(
      (usageRow) => usageRow.tenant === tenantRow.subdomain
    )) {
      await withRowContext(row, () =>
        ApiUsage.findOneAndUpdate(
          {
            tenantId: tenant._id,
            date: row.date,
            endpoint: row.endpoint,
          },
          {
            $set: {
              tenantId: tenant._id,
              date: row.date,
              endpoint: row.endpoint,
              requests: row.requests,
            },
          },
          {
            returnDocument: 'after',
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        )
      );
    }

    const [permissionCount, roleCount, userCount, usageCount] =
      await Promise.all([
        Permission.countDocuments(),
        Role.countDocuments({ tenantId: tenant._id }),
        User.countDocuments({ tenantId: tenant._id }),
        ApiUsage.countDocuments({ tenantId: tenant._id }),
      ]);
    summary.push({
      tenant: tenant.name,
      dbName: tenant.dbName,
      permissions: permissionCount,
      roles: roleCount,
      users: userCount,
      usageRows: usageCount,
    });
  }

  console.log('\nSeed summary');
  console.table(summary);
  return [...tenantRecords.values()];
}

async function main(args = process.argv.slice(2)) {
  try {
    const unknownArguments = args.filter((argument) => argument !== '--reset');
    if (unknownArguments.length) {
      throw new Error(`Unknown seed argument: ${unknownArguments[0]}`);
    }

    require('dotenv').config();
    const seedPassword = process.env.SEED_PASSWORD;
    if (
      typeof seedPassword !== 'string' ||
      seedPassword.length < 12 ||
      seedPassword.length > 128
    ) {
      throw new Error('SEED_PASSWORD must contain 12 to 128 characters.');
    }

    await connectDB();
    await seedTenantData(seedPassword, { reset: args.includes('--reset') });
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Tenant seed failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { seedTenantData };

const { randomBytes, scrypt: scryptCallback, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const mongoose = require('mongoose');

const scrypt = promisify(scryptCallback);
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const SCRYPT_OPTIONS = {
  N: SCRYPT_N,
  r: SCRYPT_R,
  p: SCRYPT_P,
  maxmem: 64 * 1024 * 1024,
};
const HASH_PATTERN = /^scrypt\$32768\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/;

async function deriveKey(password, salt) {
  return scrypt(password, salt, KEY_BYTES, SCRYPT_OPTIONS);
}

async function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = await deriveKey(password, salt);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString(
    'hex'
  )}$${derivedKey.toString('hex')}`;
}

const userSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: HASH_PATTERN,
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, result) {
        delete result.passwordHash;
        return result;
      },
    },
    toObject: {
      transform(_document, result) {
        delete result.passwordHash;
        return result;
      },
    },
  }
);

userSchema.virtual('password').set(function setPassword(password) {
  this.$locals.pendingPassword = password;
});

userSchema.pre('validate', async function hashPendingPassword() {
  if (this.$locals.pendingPassword === undefined) {
    return;
  }

  const password = this.$locals.pendingPassword;
  delete this.$locals.pendingPassword;

  if (
    typeof password !== 'string' ||
    password.length < 12 ||
    password.length > 128
  ) {
    this.invalidate('password', 'Password must be between 12 and 128 characters.');
    return;
  }

  this.passwordHash = await hashPassword(password);
});

userSchema.methods.verifyPassword = async function verifyPassword(password) {
  if (typeof password !== 'string' || !HASH_PATTERN.test(this.passwordHash || '')) {
    return false;
  }

  const [, , , , saltHex, expectedHex] = this.passwordHash.split('$');
  const expectedKey = Buffer.from(expectedHex, 'hex');
  const derivedKey = await deriveKey(password, Buffer.from(saltHex, 'hex'));

  return (
    expectedKey.length === derivedKey.length &&
    timingSafeEqual(expectedKey, derivedKey)
  );
};

userSchema.index(
  { tenantId: 1, email: 1 },
  { unique: true, name: 'uniq_user_email_per_tenant' }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);

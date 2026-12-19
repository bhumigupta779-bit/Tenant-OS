const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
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
      lowercase: true,
      minlength: 2,
      maxlength: 64,
      match: /^[a-z0-9][a-z0-9 _-]*$/,
    },
    permissions: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Permission',
        },
      ],
      default: [],
      validate: {
        validator(permissionIds) {
          const ids = permissionIds.map((id) => id.toString());
          return new Set(ids).size === ids.length;
        },
        message: 'A role cannot contain duplicate permissions.',
      },
    },
  },
  { timestamps: true }
);

roleSchema.index(
  { tenantId: 1, name: 1 },
  { unique: true, name: 'uniq_role_name_per_tenant' }
);

module.exports = mongoose.models.Role || mongoose.model('Role', roleSchema);

const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 128,
      match: /^[a-z][a-z0-9]*(?:[.:_-][a-z0-9]+)*$/,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

permissionSchema.index(
  { key: 1 },
  { unique: true, name: 'uniq_permission_key' }
);

module.exports =
  mongoose.models.Permission || mongoose.model('Permission', permissionSchema);

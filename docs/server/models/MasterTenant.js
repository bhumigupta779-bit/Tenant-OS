const mongoose = require('mongoose');

const masterTenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    subdomain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    dbUri: {
      type: String,
      required: true,
    },
    branding: {
      primaryColor: { type: String, default: '#2563eb' },
      logoUrl: { type: String, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MasterTenant', masterTenantSchema);
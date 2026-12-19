const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    subdomain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 1,
      maxlength: 63,
      match: /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/,
    },
    dbName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^tenant_[a-z0-9_]+$/,
    },
    primaryColor: {
      type: String,
      trim: true,
      lowercase: true,
      match: /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i,
      default: '#2563eb',
      required: true,
    },
    logoUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      required: true,
    },
  },
  { timestamps: true }
);

tenantSchema.index(
  { subdomain: 1 },
  { unique: true, name: 'uniq_tenant_subdomain' }
);
tenantSchema.index({ dbName: 1 }, { unique: true, name: 'uniq_tenant_db_name' });

module.exports =
  mongoose.models.Tenant || mongoose.model('Tenant', tenantSchema);

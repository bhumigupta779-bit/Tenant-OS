const mongoose = require('mongoose');

const apiUsageSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    requests: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Requests must be an integer.',
      },
    },
  },
  { timestamps: true }
);

apiUsageSchema.index(
  { tenantId: 1, date: 1, endpoint: 1 },
  {
    unique: true,
    name: 'uniq_usage_per_tenant_day_endpoint',
  }
);

module.exports = apiUsageSchema;

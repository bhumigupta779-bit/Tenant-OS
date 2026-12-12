const MasterTenant = require('../models/MasterTenant');

const resolveTenant = async (req, res, next) => {
  try {
    const rawHost = req.headers.host || '';
    const hostname = rawHost.split(':')[0].toLowerCase();
    const parts = hostname.split('.');

    // Require a subdomain (e.g., companya.localhost or companya.tenantos.com)
    if (parts.length < 2 || parts[0] === 'www' || parts[0] === 'localhost') {
      return res.status(400).json({
        success: false,
        message: 'A valid tenant subdomain is required in the Host header.',
      });
    }

    const subdomain = parts[0];
    const tenant = await MasterTenant.findOne({ subdomain, isActive: true });

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: `Workspace not found for subdomain: ${subdomain}`,
      });
    }

    req.tenant = tenant;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to resolve tenant workspace.',
      error: error.message,
    });
  }
};

module.exports = resolveTenant;
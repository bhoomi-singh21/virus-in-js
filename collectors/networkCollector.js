'use strict';

/**
 * networkCollector.js
 * Collects network interface information using Node.js's built-in `os`
 * module. Only locally-known interface addresses are reported (the same
 * information visible via `ipconfig`/`ifconfig`); no remote scanning or
 * external network calls are made.
 */

const os = require('os');
const logger = require('../utils/logger');
const { safeObject, safeArray, safeString } = require('../utils/validator');

/**
 * Collects network interface information, organized by interface name.
 * Loopback-only interfaces are still included but flagged, since some
 * environments (e.g. minimal containers) may only have a loopback adapter.
 * @returns {object} Structured network info, never throws.
 */
function collectNetworkInfo() {
  try {
    const rawInterfaces = safeObject(os.networkInterfaces(), {});
    const interfaceNames = Object.keys(rawInterfaces);

    if (interfaceNames.length === 0) {
      logger.warn('No network interfaces were reported by the OS.');
    }

    const interfaces = interfaceNames.map((name) => {
      const addresses = safeArray(rawInterfaces[name], []);

      const formattedAddresses = addresses.map((addr) => ({
        address: safeString(addr.address, 'Unknown'),
        family: safeString(addr.family, 'Unknown'),
        internal: Boolean(addr.internal),
        mac: safeString(addr.mac, '00:00:00:00:00:00'),
        cidr: addr.cidr ? safeString(addr.cidr, 'Unknown') : null,
      }));

      const externalIPv4 = formattedAddresses.find(
        (a) => a.family === 'IPv4' && !a.internal
      );
      const externalIPv6 = formattedAddresses.find(
        (a) => a.family === 'IPv6' && !a.internal
      );

      return {
        name,
        addresses: formattedAddresses,
        primaryIPv4: externalIPv4 ? externalIPv4.address : null,
        primaryIPv6: externalIPv6 ? externalIPv6.address : null,
        isLoopbackOnly: formattedAddresses.every((a) => a.internal),
      };
    });

    const activeInterfaces = interfaces.filter((i) => !i.isLoopbackOnly);

    return {
      totalInterfaceCount: interfaces.length,
      activeInterfaceCount: activeInterfaces.length,
      interfaces,
      hasNetworkConnectivity: activeInterfaces.length > 0,
    };
  } catch (err) {
    logger.error('Failed to collect network information', { error: err });
    return {
      totalInterfaceCount: 0,
      activeInterfaceCount: 0,
      interfaces: [],
      hasNetworkConnectivity: false,
      collectionError: err.message,
    };
  }
}

module.exports = { collectNetworkInfo };

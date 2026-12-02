/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "services-must-not-import-routes",
      severity: "error",
      comment:
        "Server services contain domain logic and must stay independent of Express route handlers.",
      from: { path: "^server/src/services" },
      to: { path: "^server/src/routes" },
    },
    {
      name: "client-must-not-import-server",
      severity: "error",
      comment: "Client code must never directly import server modules.",
      from: { path: "^client/src" },
      to: { path: "^server/src" },
    },
    {
      name: "no-circular",
      severity: "error",
      comment: "Modules must not form circular dependencies.",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: "node_modules",
    },
    exclude: {
      path: "(\\.test\\.(js|jsx)$|^client/src/test/)",
    },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
  },
};

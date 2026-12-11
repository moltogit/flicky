/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-stays-pure',
      comment: 'El dominio no puede depender de ninguna otra capa.',
      severity: 'error',
      from: { path: '^src/core' },
      to: { pathNot: '^src/core' },
    },
    {
      name: 'application-no-infrastructure',
      comment: 'La aplicación solo conoce el dominio y sus propios puertos/casos de uso.',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: '^src/(adapters|composition)' },
    },
    {
      name: 'application-no-schemas',
      comment: 'La validación de formatos de disco vive en adaptadores, no en la aplicación.',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: '^src/schemas' },
    },
    {
      name: 'no-circular',
      comment: 'Sin dependencias circulares.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-unresolvable',
      comment: 'Todo import debe resolverse.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['\\.d\\.ts$', '^virtual:'] },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
    reporterOptions: {
      dot: { collapsePattern: 'node_modules/[^/]+' },
    },
  },
};

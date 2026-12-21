import { Generator, getConfig } from '@tanstack/router-generator';

const config = getConfig({
  target: 'react',
  routesDirectory: './src/routes',
  generatedRouteTree: './src/routeTree.gen.ts',
});

const generator = new Generator({
  config,
  root: process.cwd(),
});

await generator.run();

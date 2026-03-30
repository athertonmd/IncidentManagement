import React from 'react';
import { ApiProvider } from './ApiContext.js';
import { useDemoApis } from '../demo/useDemoApis.js';

export function DemoApiProvider({ children }: { children: React.ReactNode }) {
  const apis = useDemoApis();
  return <ApiProvider apis={apis}>{children}</ApiProvider>;
}

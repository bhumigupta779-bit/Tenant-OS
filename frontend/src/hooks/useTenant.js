import { useContext } from 'react';
import { TenantContext } from '../context/TenantContext.jsx';

export function useTenant() {
  const context = useContext(TenantContext);

  if (!context) {
    throw new Error('useTenant must be used inside a TenantProvider.');
  }

  return context;
}

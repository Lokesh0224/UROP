import { UserRole } from '../types';
import { getAuthDestination, governmentLoginUrl, loginUrl } from './authNavigation';

export type RouteArea = 'citizen' | 'government' | 'citizen-login' | 'government-login' | 'landing';
export type GuardDecision = { kind: 'loading' } | { kind: 'allow' } | { kind: 'redirect'; to: string };
export function roleGuard(input: { loading: boolean; authenticated: boolean; role?: UserRole; area: RouteArea; path: string; search?: string }): GuardDecision {
  if (input.loading) return { kind: 'loading' };
  const government = input.authenticated && input.role === 'government';
  if (input.area === 'government-login') {
    return government ? { kind: 'redirect', to: getAuthDestination(input.search ?? '', 'government') } : { kind: 'allow' };
  }
  if (input.area === 'government') {
    return government ? { kind: 'allow' } : { kind: 'redirect', to: governmentLoginUrl(input.path) };
  }
  if (government) return { kind: 'redirect', to: '/government/dashboard' };
  if (input.area === 'landing') return { kind: 'allow' };
  if (input.area === 'citizen-login') {
    return input.authenticated ? { kind: 'redirect', to: getAuthDestination(input.search ?? '', 'citizen') } : { kind: 'allow' };
  }
  return input.authenticated ? { kind: 'allow' } : { kind: 'redirect', to: loginUrl(input.path) };
}

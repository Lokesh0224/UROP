import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GOVERNMENT_SESSION_EXPIRED, governmentAPI, governmentHttp } from './governmentApi';

let stored = 'test-session';
const assign = vi.fn(), dispatch = vi.fn();
beforeEach(() => {
  stored = 'test-session'; assign.mockClear(); dispatch.mockClear();
  vi.stubGlobal('localStorage', { getItem: () => stored || null, removeItem: () => { stored = ''; } });
  vi.stubGlobal('window', { dispatchEvent: dispatch, location: { pathname: '/government/issues/abc123', search: '', assign } });
});
afterEach(() => { vi.unstubAllGlobals(); governmentHttp.defaults.adapter = undefined; });
const failure = (status: number) => async (config: InternalAxiosRequestConfig) => {
  throw new AxiosError('Request failed', undefined, config, undefined, { status, data: { message: 'Denied' }, statusText: 'Denied', headers: {}, config });
};
describe('government API session handling', () => {
  it('attaches the existing token', async () => {
    let authorization: unknown;
    governmentHttp.defaults.adapter = async config => {
      authorization = config.headers.Authorization;
      return { status: 200, data: {}, statusText: 'OK', headers: {}, config };
    };
    await governmentAPI.getIssue('abc123');
    expect(authorization).toBe('Bearer test-session');
  });
  it('clears and redirects a protected-request 401', async () => {
    governmentHttp.defaults.adapter = failure(401);
    await expect(governmentAPI.getIssue('abc123')).rejects.toThrow();
    expect(stored).toBe(''); expect(dispatch.mock.calls[0][0].type).toBe(GOVERNMENT_SESSION_EXPIRED);
    expect(assign).toHaveBeenCalledWith('/government/login?next=%2Fgovernment%2Fissues%2Fabc123');
  });
  it.each([401, 429])('keeps login failure %s inline without clearing a citizen session or redirecting', async status => {
    governmentHttp.defaults.adapter = failure(status);
    await expect(governmentAPI.login('test@example.test', 'test-password')).rejects.toThrow();
    expect(stored).toBe('test-session'); expect(assign).not.toHaveBeenCalled(); expect(dispatch).not.toHaveBeenCalled();
  });
  it('does not clear a session on 403', async () => {
    governmentHttp.defaults.adapter = failure(403);
    await expect(governmentAPI.getIssue('abc123')).rejects.toThrow();
    expect(stored).toBe('test-session'); expect(assign).not.toHaveBeenCalled();
  });
  it('does not let an old request clear a newer login session', async () => {
    governmentHttp.defaults.adapter = async config => {
      stored = 'new-test-session';
      throw new AxiosError('Old session expired', undefined, config, undefined, { status: 401, data: {}, statusText: 'Unauthorized', headers: new AxiosHeaders(), config });
    };
    await expect(governmentAPI.getIssue('abc123')).rejects.toThrow();
    expect(stored).toBe('new-test-session'); expect(assign).not.toHaveBeenCalled();
  });
});

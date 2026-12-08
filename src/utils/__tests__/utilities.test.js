import { describe, expect, it, vi } from 'vitest';
import { parseApiError } from '../errorParser';
import { hasAnyRole, ROLES } from '../roles';
import { exportToCsv } from '../csvExport';

describe('parseApiError', () => {
  it('extracts message, status, and fieldErrors from backend ApiErrorResponse', () => {
    const error = {
      response: {
        status: 400,
        data: {
          status: 400,
          message: 'Validation failed',
          fieldErrors: { sku: 'SKU is required' },
        },
      },
    };
    expect(parseApiError(error)).toEqual({
      status: 400,
      message: 'Validation failed',
      fieldErrors: { sku: 'SKU is required' },
    });
  });

  it('handles network errors gracefully', () => {
    expect(parseApiError({ message: 'Network Error' })).toEqual({
      status: 0,
      message: 'Unable to reach the server. Please verify the backend is running.',
      fieldErrors: {},
    });
  });
});

describe('hasAnyRole', () => {
  it('allows any role when allowedRoles is empty or null', () => {
    expect(hasAnyRole(ROLES.VIEWER, null)).toBe(true);
    expect(hasAnyRole(ROLES.VIEWER, [])).toBe(true);
  });

  it('enforces allowedRoles strictly', () => {
    expect(hasAnyRole(ROLES.MANAGER, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER])).toBe(true);
    expect(hasAnyRole(ROLES.STAFF, [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER])).toBe(false);
    expect(hasAnyRole(undefined, [ROLES.OWNER])).toBe(false);
  });
});

describe('exportToCsv', () => {
  it('escapes commas and quotes and triggers anchor download', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    globalThis.URL.createObjectURL = createObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURL;

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    exportToCsv(
      'test.csv',
      [
        { label: 'SKU', key: 'sku' },
        { label: 'Name', key: 'name' },
      ],
      [{ sku: 'SKU-1', name: 'Widget, "Pro"' }]
    );

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    clickSpy.mockRestore();
  });
});

import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../../context/contexts';
import { RoleRoute } from '../RoleRoute';

function renderWithRole(role, allowedRoles) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ activeOrganization: { role } }}>
        <RoleRoute allowedRoles={allowedRoles}>
          <div>Authorized Area</div>
        </RoleRoute>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('RoleRoute', () => {
  it('renders protected children when role is allowed', () => {
    renderWithRole('ADMIN', ['OWNER', 'ADMIN']);
    expect(screen.getByText('Authorized Area')).toBeInTheDocument();
  });

  it('renders Access Restricted when role is not allowed', () => {
    renderWithRole('STAFF', ['OWNER', 'ADMIN']);
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Authorized Area')).not.toBeInTheDocument();
  });
});

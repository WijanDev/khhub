// @vitest-environment jsdom
import { Component, type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

class CatchRenderError extends Component<{ children: ReactNode }, { message: string }> {
  state = { message: '' };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <p>{this.state.message}</p> : this.props.children;
  }
}

const getInvitationContextFn = vi.fn();
const createInvitationFn = vi.fn();
const previewInvitationFn = vi.fn();
const acceptInvitationFn = vi.fn();
const inviteSearch = { token: 'invite-token' };

const translate = (key: string, values?: Record<string, unknown>) => {
  if (values?.email && values?.congregation) {
    return `${key}:${values.email}:${values.congregation}`;
  }
  return values?.email ? `${key}:${values.email}` : key;
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: translate,
    i18n: { language: 'es' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({
      to,
      children,
      ...props
    }: {
      to: string;
      children: React.ReactNode;
    }) => React.createElement('a', { href: to, ...props }, children),
    getRouteApi: () => ({
      useSearch: () => inviteSearch,
    }),
  };
});

vi.mock('@/functions/invitations', () => ({
  getInvitationContextFn: (...args: unknown[]) => getInvitationContextFn(...args),
  createInvitationFn: (...args: unknown[]) => createInvitationFn(...args),
  previewInvitationFn: (...args: unknown[]) => previewInvitationFn(...args),
  acceptInvitationFn: (...args: unknown[]) => acceptInvitationFn(...args),
}));

describe('invitation pages', () => {
  beforeEach(() => {
    getInvitationContextFn.mockReset();
    createInvitationFn.mockReset();
    previewInvitationFn.mockReset();
    acceptInvitationFn.mockReset();
    inviteSearch.token = 'invite-token';
  });

  it('lets an admin invite a publisher or coordinator and shows send errors', async () => {
    const user = userEvent.setup();
    getInvitationContextFn.mockResolvedValue({
      canInvite: true,
      canInviteAnyone: true,
      canAssignCoordinator: true,
      tenants: [
        { id: 'acme', name: 'Acme Corp' },
        { id: 'stark', name: 'Stark Industries' },
      ],
    });
    createInvitationFn.mockRejectedValueOnce(new Error('Invitation email was not sent'));
    createInvitationFn.mockResolvedValueOnce({ invitation: { id: 'inv-1' } });

    const { InvitationsPage } = await import(
      '@/features/invitations/presentation/pages/invitations'
    );
    render(<InvitationsPage />);

    expect(await screen.findByLabelText('auth.signUp.email')).toBeDefined();
    await screen.findByRole('option', { name: 'Stark Industries' });
    const tenantSelect = screen.getByLabelText('app.invitations.congregation') as HTMLSelectElement;
    fireEvent.change(tenantSelect, { target: { value: 'stark' } });
    expect(tenantSelect.value).toBe('stark');
    const roleSelect = screen.getByLabelText('app.invitations.role') as HTMLSelectElement;
    fireEvent.change(roleSelect, { target: { value: 'coordinator' } });
    expect(roleSelect.value).toBe('coordinator');
    await user.type(screen.getByLabelText('auth.signUp.email'), 'coord@example.test');
    await user.click(screen.getByRole('button', { name: 'app.invitations.send' }));
    expect(await screen.findByText('Invitation email was not sent')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'app.invitations.send' }));
    expect(await screen.findByText('app.invitations.sent:coord@example.test')).toBeDefined();
    expect(createInvitationFn).toHaveBeenLastCalledWith({
      data: {
        email: 'coord@example.test',
        tenantId: 'stark',
        membershipRole: 'coordinator',
      },
    });
  });

  it('lets a coordinator invite only publishers and rejects a publisher context', async () => {
    const user = userEvent.setup();
    getInvitationContextFn.mockResolvedValue({
      canInvite: true,
      canInviteAnyone: false,
      canAssignCoordinator: false,
      tenants: [{ id: 'acme', name: 'Acme Corp' }],
    });
    createInvitationFn.mockResolvedValue({ invitation: { id: 'inv-2' } });

    const { InvitationsPage } = await import(
      '@/features/invitations/presentation/pages/invitations'
    );
    const view = render(<InvitationsPage />);

    expect(await screen.findByText('app.invitations.publisherOnly')).toBeDefined();
    await user.type(screen.getByLabelText('auth.signUp.email'), 'elder@example.test');
    await user.click(screen.getByRole('button', { name: 'app.invitations.send' }));
    expect(await screen.findByText('app.invitations.sent:elder@example.test')).toBeDefined();
    expect(createInvitationFn).toHaveBeenCalledWith({
      data: {
        email: 'elder@example.test',
        tenantId: 'acme',
        membershipRole: 'member',
      },
    });
    view.unmount();

    getInvitationContextFn.mockResolvedValue({
      canInvite: false,
      canInviteAnyone: false,
      canAssignCoordinator: false,
      tenants: [],
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <CatchRenderError>
        <InvitationsPage />
      </CatchRenderError>,
    );
    expect(await screen.findByText('Forbidden: invitation not allowed')).toBeDefined();
    consoleError.mockRestore();
  });

  it('shows a load error when invitation context fails', async () => {
    getInvitationContextFn.mockRejectedValue(new Error('Unauthorized'));
    const { InvitationsPage } = await import(
      '@/features/invitations/presentation/pages/invitations'
    );
    const view = render(<InvitationsPage />);
    expect(await screen.findByText('Unauthorized')).toBeDefined();
    view.unmount();

    getInvitationContextFn.mockReset();
    getInvitationContextFn.mockRejectedValue('offline');
    render(<InvitationsPage />);
    expect(await screen.findByText('app.invitations.loadError')).toBeDefined();
  });

  it('accepts a new invited account and an existing account', async () => {
    const user = userEvent.setup();
    previewInvitationFn.mockResolvedValue({
      invitation: {
        email: 'new@example.test',
        tenantName: 'Acme Corp',
        accountExists: false,
      },
    });
    acceptInvitationFn.mockRejectedValueOnce(new Error('Invitation is not valid'));
    acceptInvitationFn.mockResolvedValueOnce({ accepted: { userId: 'user-1' } });

    const { InviteAcceptPage, validateInviteSearch } = await import(
      '@/features/auth/presentation/pages/invite'
    );
    expect(validateInviteSearch({})).toEqual({ token: '' });
    expect(validateInviteSearch({ token: 'abc' })).toEqual({ token: 'abc' });

    const view = render(<InviteAcceptPage />);
    expect(screen.getByText('auth.invite.loading')).toBeDefined();
    expect(await screen.findByLabelText('auth.signUp.name')).toBeDefined();
    await user.type(screen.getByLabelText('auth.signUp.name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('auth.signUp.password'), 'password1');
    await user.type(screen.getByLabelText('auth.signUp.confirmPassword'), 'password1');
    await user.click(screen.getByRole('button', { name: 'auth.invite.accept' }));
    expect(await screen.findByText('Invitation is not valid')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'auth.invite.accept' }));
    expect(await screen.findByText('auth.invite.acceptedTitle')).toBeDefined();
    view.unmount();

    previewInvitationFn.mockResolvedValue({
      invitation: {
        email: 'existing@example.test',
        tenantName: 'Acme Corp',
        accountExists: true,
      },
    });
    acceptInvitationFn.mockRejectedValueOnce(new Error('This person already belongs to a congregation'));
    acceptInvitationFn.mockResolvedValueOnce({ accepted: { userId: 'user-2' } });
    render(<InviteAcceptPage />);
    expect(await screen.findByText('auth.invite.existingDescription:existing@example.test')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'auth.invite.accept' }));
    expect(await screen.findByText('This person already belongs to a congregation')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'auth.invite.accept' }));
    expect(await screen.findByText('auth.invite.acceptedTitle')).toBeDefined();
  });

  it('shows invalid invitation copy when preview fails', async () => {
    previewInvitationFn.mockRejectedValue(new Error('Invitation is not valid'));
    const { InviteAcceptPage } = await import('@/features/auth/presentation/pages/invite');
    render(<InviteAcceptPage />);
    expect(await screen.findByText('auth.invite.invalid')).toBeDefined();
  });
});

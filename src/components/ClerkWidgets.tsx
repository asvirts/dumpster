import { createContext, useContext, type ReactNode } from 'react';
import {
  CreateOrganization,
  OrganizationList,
  OrganizationSwitcher,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from '@clerk/tanstack-react-start';

export const ClerkEnabledContext = createContext(false);

export function useClerkEnabled() {
  return useContext(ClerkEnabledContext);
}

export function SafeClerkShow({
  when,
  children,
}: {
  when: 'signed-in' | 'signed-out';
  children: ReactNode;
}) {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return <Show when={when}>{children}</Show>;
}

export function SafeSignInButton() {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return <SignInButton mode="modal" />;
}

export function SafeSignUpButton() {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return <SignUpButton mode="modal" />;
}

export function SafeUserButton() {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return <UserButton />;
}

export function SafeOrganizationSwitcher({
  afterUrl = '/portal',
}: {
  afterUrl?: string;
}) {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return (
    <OrganizationSwitcher
      hidePersonal={true}
      afterSelectOrganizationUrl={afterUrl}
      afterCreateOrganizationUrl={afterUrl}
    />
  );
}

export function SafeOrganizationList({ afterUrl = '/portal' }: { afterUrl?: string }) {
  const enabled = useClerkEnabled();
  if (!enabled) {
    return (
      <p className="text-sm text-muted">
        Clerk is not configured in this environment. Set VITE_CLERK_PUBLISHABLE_KEY and
        CLERK_SECRET_KEY.
      </p>
    );
  }
  return (
    <OrganizationList
      hidePersonal={true}
      afterSelectOrganizationUrl={afterUrl}
      afterCreateOrganizationUrl={afterUrl}
    />
  );
}

export function SafeCreateOrganization({ afterUrl = '/portal' }: { afterUrl?: string }) {
  const enabled = useClerkEnabled();
  if (!enabled) return null;
  return <CreateOrganization afterCreateOrganizationUrl={afterUrl} />;
}

import { createFileRoute } from '@tanstack/react-router';
import {
  SafeCreateOrganization,
  SafeOrganizationList,
} from '../../components/ClerkWidgets';

export const Route = createFileRoute('/portal/select-org')({
  component: PortalSelectOrgPage,
});

function PortalSelectOrgPage() {
  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Operator accounts are company organizations. Create or select one to continue.
      </p>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Your organizations</h2>
          <SafeOrganizationList afterUrl="/portal" />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold text-ink">Create company</h2>
          <SafeCreateOrganization afterUrl="/portal" />
        </div>
      </div>
    </>
  );
}

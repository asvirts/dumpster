import { useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { OperatorForm, type OperatorFormValues } from '../../components/admin/OperatorForm';
import { adminCreateOperator, getAdminAllCities } from '../../server/admin';

export const Route = createFileRoute('/admin/operators/new')({
  loader: async () => getAdminAllCities(),
  component: AdminNewOperatorPage,
});

function AdminNewOperatorPage() {
  const { cities } = Route.useLoaderData();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(values: OperatorFormValues) {
    setError(null);
    const res = await adminCreateOperator({ data: values });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate({ to: '/admin/operators/$id', params: { id: res.id } });
  }

  return <OperatorForm cities={cities} onSubmit={handleSubmit} error={error} />;
}

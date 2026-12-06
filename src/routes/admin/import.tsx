import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { adminImportCsv } from '../../server/admin';

export const Route = createFileRoute('/admin/import')({
  component: AdminImportPage,
});

function AdminImportPage() {
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get('csv');
    if (!(file instanceof File)) {
      setMessage('Please upload a CSV file.');
      setErrors([]);
      return;
    }
    if (file.size > 1_000_000) {
      setMessage('CSV too large (max 1MB).');
      setErrors([]);
      return;
    }

    setSubmitting(true);
    setMessage('');
    setErrors([]);
    try {
      const csvText = await file.text();
      const res = await adminImportCsv({ data: { csvText } });
      setMessage(res.message);
      setErrors(res.errors);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card max-w-2xl p-6">
      <p className="text-sm text-muted">
        Upload operators as <strong>pending</strong> (not published). Required column:{' '}
        <code>name</code>. Optional: phone, email, website, description, city, state, pricing_min,
        pricing_max, sizes (e.g. <code>10|15|20</code>), materials (e.g.{' '}
        <code>construction|mixed</code>).
      </p>

      {message && (
        <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900" role="status">
          {message}
        </p>
      )}
      {errors.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-sm text-red-700">
          {errors.slice(0, 20).map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="csv">
            CSV file
          </label>
          <input className="input" id="csv" name="csv" type="file" accept=".csv,text/csv" required />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Importing…' : 'Import'}
        </button>
      </form>

      <pre className="mt-6 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
        {`name,phone,email,city,state,sizes,materials,pricing_min,pricing_max
Acme Dumpsters,5551234567,hi@acme.example,Houston,TX,10|15|20,construction|mixed,350,600`}
      </pre>
    </div>
  );
}

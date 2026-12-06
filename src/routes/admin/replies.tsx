import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { adminReplyAction, getAdminReplies } from '../../server/admin';

export const Route = createFileRoute('/admin/replies')({
  loader: async () => getAdminReplies(),
  component: AdminRepliesPage,
});

function AdminRepliesPage() {
  const { open, done } = Route.useLoaderData();
  const router = useRouter();
  const [flash, setFlash] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = (submitter?.value ?? 'answer') as 'answer' | 'done' | 'reopen';
    const fd = new FormData(e.currentTarget);
    const text = fd.get('text')?.toString();

    setBusyId(id);
    setFlash(null);
    try {
      const res = await adminReplyAction({ data: { id, intent, text } });
      setFlash(res.flash);
      if (res.ok) await router.invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Replies to lead emails arrive here (reply-to <code>leads@eeildoiint.resend.app</code>).
        Opt-out requests and out-of-office replies are handled automatically. Answers go out from{' '}
        <code>leads@findadumpster.net</code> in the same thread.
      </p>

      {flash && (
        <p className="mb-6 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {flash}
        </p>
      )}

      <h2 className="mb-3 font-bold text-ink">Needs an answer ({open.length})</h2>
      {open.length === 0 ? (
        <p className="mb-8 text-sm text-muted">Nothing waiting.</p>
      ) : (
        <div className="mb-10 space-y-4">
          {open.map((reply) => (
            <section key={reply.id} id={reply.id} className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-bold text-ink">{reply.subject}</h3>
                <span className="text-xs text-muted">{reply.receivedAt}</span>
              </div>
              <p className="mt-1 text-sm">
                {reply.from}
                {reply.operatorName && reply.operatorSlug && (
                  <>
                    {' · '}
                    <Link to="/operator/$slug" params={{ slug: reply.operatorSlug }}>
                      {reply.operatorName}
                    </Link>
                  </>
                )}
              </p>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm">
                {reply.replyText ?? '(Reply text unavailable — set RESEND_RECEIVING_API_KEY.)'}
              </pre>
              <form onSubmit={(e) => handleSubmit(e, reply.id)} className="mt-4 space-y-2">
                <textarea
                  name="text"
                  rows={4}
                  className="input w-full"
                  placeholder="Your answer (sent from leads@findadumpster.net)"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    name="intent"
                    value="answer"
                    disabled={busyId === reply.id}
                    className="btn-primary text-xs"
                  >
                    Send answer
                  </button>
                  <button
                    type="submit"
                    name="intent"
                    value="done"
                    disabled={busyId === reply.id}
                    className="btn-secondary text-xs"
                  >
                    Mark done without answering
                  </button>
                </div>
              </form>
            </section>
          ))}
        </div>
      )}

      <h2 className="mb-3 font-bold text-ink">Handled</h2>
      {done.length === 0 ? (
        <p className="text-sm text-muted">None yet.</p>
      ) : (
        <ul className="space-y-2">
          {done.map((reply) => (
            <li
              key={reply.id}
              className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <span>
                <strong>{reply.who}</strong> — {reply.subject}
                <span className="text-muted"> · {reply.state}</span>
              </span>
              <form onSubmit={(e) => handleSubmit(e, reply.id)}>
                <button
                  type="submit"
                  name="intent"
                  value="reopen"
                  disabled={busyId === reply.id}
                  className="btn-secondary px-2 py-1 text-xs"
                >
                  Reopen
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

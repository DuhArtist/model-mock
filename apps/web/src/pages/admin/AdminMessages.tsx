import { useState } from 'react';
import { toast } from 'sonner';
import {
  useContactMessages,
  useUpdateContactMessage,
  useDeleteContactMessage,
} from '@/lib/queries/contact';
import type { ContactMessage, ContactListQuery } from '@duhartist/shared';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function AdminMessages() {
  const [readFilter, setReadFilter] = useState<ContactListQuery['read']>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading, error } = useContactMessages({ read: readFilter, search, page });

  function toggle(message: ContactMessage) {
    setExpandedId((prev) => (prev === message.id ? null : message.id));
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Messages</h1>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={readFilter}
            onChange={(e) => {
              setReadFilter(e.target.value as ContactListQuery['read']);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="all">All</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, subject…"
            className={inputClass}
          />
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">Error loading messages.</p>}
      {data && data.messages.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">No messages match.</p>
        </div>
      )}

      {data && data.messages.length > 0 && (
        <>
          <ul className="divide-y rounded-lg border">
            {data.messages.map((m) => (
              <MessageRow
                key={m.id}
                message={m}
                expanded={expandedId === m.id}
                onToggle={() => toggle(m)}
              />
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {data.total} message{data.total === 1 ? '' : 's'}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border px-3 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                disabled={page * data.limit >= data.total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MessageRow({
  message,
  expanded,
  onToggle,
}: {
  message: ContactMessage;
  expanded: boolean;
  onToggle: () => void;
}) {
  const update = useUpdateContactMessage(message.id);
  const del = useDeleteContactMessage();
  const [confirming, setConfirming] = useState(false);

  // Proton Mail compose deep link — opens Proton in the browser with the
  // recipient + subject prefilled. Works when the admin is logged into
  // iamduhartist@pm.me in the same browser.
  const protonComposeUrl =
    `https://mail.proton.me/u/0/inbox?action=compose` +
    `&to=${encodeURIComponent(message.email)}` +
    `&subject=${encodeURIComponent(`Re: ${message.subject ?? ''}`)}`;

  function handleToggle() {
    if (!expanded && message.readAt === null) {
      update.mutate(
        { read: true },
        { onError: (e) => toast.error(e.message) },
      );
    }
    onToggle();
  }

  function markUnread(e: React.MouseEvent) {
    e.stopPropagation();
    update.mutate(
      { read: false },
      {
        onSuccess: () => toast.success('Marked unread'),
        onError: (err) => toast.error(err.message),
      },
    );
  }

  function handleDelete() {
    del.mutate(message.id, {
      onSuccess: () => toast.success('Message deleted'),
      onError: (err) => toast.error(err.message),
    });
  }

  return (
    <li>
      <button
        onClick={handleToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {message.readAt === null && (
              <span className="h-2 w-2 rounded-full bg-foreground" aria-label="Unread" />
            )}
            <span className={`truncate ${message.readAt === null ? 'font-medium' : ''}`}>
              {message.subject || '(no subject)'}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {message.name} · {message.email}
          </p>
        </div>
        <span className="text-xs text-muted-foreground">
          {message.createdAt.slice(0, 10)}
        </span>
      </button>

      {expanded && (
        <div className="border-t px-4 py-4 text-sm">
          <p className="whitespace-pre-wrap">{message.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={protonComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border px-3 py-1 text-xs hover:bg-muted"
            >
              Reply in Proton
            </a>
            <a
              href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject ?? '')}`}
              className="rounded border px-3 py-1 text-xs hover:bg-muted"
            >
              Reply by email
            </a>
            <button
              onClick={markUnread}
              disabled={update.isPending || message.readAt === null}
              className="rounded border px-3 py-1 text-xs hover:bg-muted disabled:opacity-40"
            >
              Mark unread
            </button>
            <button
              onClick={() => setConfirming(true)}
              disabled={del.isPending || confirming}
              className="rounded border border-destructive/40 px-3 py-1 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-40"
            >
              Delete
            </button>
          </div>

          {confirming && (
            <div className="mt-3 rounded border border-destructive/40 bg-destructive/5 p-3 text-xs">
              <p className="mb-2">Delete this message permanently?</p>
              <div className="flex gap-2">
                <button
                  onClick={handleDelete}
                  disabled={del.isPending}
                  className="rounded bg-destructive px-3 py-1 text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                >
                  {del.isPending ? 'Deleting…' : 'Delete'}
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  disabled={del.isPending}
                  className="rounded border px-3 py-1 hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
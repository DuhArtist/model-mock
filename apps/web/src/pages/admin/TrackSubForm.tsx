import { useState } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { useUploadFile } from '@/lib/queries/uploads';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export type TrackDraft = {
  // Stable key for React + diffing. `new:` prefix for unsaved, id for existing.
  key: string;
  id: string | null; // null = not yet persisted
  title: string;
  trackNumber: number;
  durationSec: number;
  audioUrl: string | null;
  lyrics: string | null;
  credits: string | null;
  _dirty: boolean; // true if any field changed since load
};

type Props = {
  track: TrackDraft;
  index: number;
  onChange: (updated: TrackDraft) => void;
  onRemove: () => void;
};

export function TrackSubForm({ track, index, onChange, onRemove }: Props) {
  const upload = useUploadFile();
  const [uploading, setUploading] = useState(false);

  function update<K extends keyof TrackDraft>(field: K, value: TrackDraft[K]) {
    onChange({ ...track, [field]: value, _dirty: true });
  }

  async function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await upload.mutateAsync({ file, kind: 'audio' });
      update('audioUrl', url);
      toast.success('Audio uploaded');
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : 'Audio upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Track {index + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="text-xs text-destructive hover:underline"
        >
          Remove
        </button>
      </div>

      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-5">
          <label className="mb-1 block text-xs font-medium">Title *</label>
          <input
            value={track.title}
            onChange={(e) => update('title', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="mb-1 block text-xs font-medium">#</label>
          <input
            type="number"
            min={1}
            value={track.trackNumber}
            onChange={(e) => update('trackNumber', Number(e.target.value))}
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="mb-1 block text-xs font-medium">Duration (s)</label>
          <input
            type="number"
            min={0}
            value={track.durationSec}
            onChange={(e) => update('durationSec', Number(e.target.value))}
            className={inputClass}
          />
        </div>

        <div className="col-span-3">
          <label className="mb-1 block text-xs font-medium">Audio (optional)</label>
          <input
            type="file"
            accept="audio/*"
            onChange={handleAudioUpload}
            disabled={uploading}
            className="block w-full text-xs"
          />
          {uploading && <p className="mt-1 text-xs text-muted-foreground">Uploading…</p>}
          {track.audioUrl && (
            <p className="mt-1 truncate text-xs text-green-600">Audio set</p>
          )}
        </div>
      </div>
    </div>
  );
}
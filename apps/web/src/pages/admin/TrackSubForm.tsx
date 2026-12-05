import { useRef, useState } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { Upload, Loader2 } from 'lucide-react';
import { useUploadFile } from '@/lib/queries/uploads';

const inputClass =
  'flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 type-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export type TrackDraft = {
  key: string;
  id: string | null;
  title: string;
  trackNumber: number;
  durationSec: number;
  audioUrl: string | null;
  lyrics: string | null;
  credits: string | null;
  _dirty: boolean;
};

type Props = {
  track: TrackDraft;
  index: number;
  onChange: (updated: TrackDraft) => void;
  onRemove: () => void;
};

/**
 * Read audio duration from a URL by loading it into an <audio> element.
 * Returns 0 on failure — caller decides what to do with that.
 */
function probeAudioDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = url;
    const done = (val: number) => {
      audio.removeAttribute('src');
      audio.load();
      resolve(val);
    };
    audio.onloadedmetadata = () => {
      const d = audio.duration;
      done(Number.isFinite(d) && d > 0 ? Math.round(d) : 0);
    };
    audio.onerror = () => done(0);
    // Timeout: if metadata doesn't load in 15s, give up.
    setTimeout(() => done(0), 15000);
  });
}

export function TrackSubForm({ track, index, onChange, onRemove }: Props) {
  const upload = useUploadFile();
  const [uploading, setUploading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

      // Auto-fill duration from the uploaded audio
      setDetecting(true);
      const duration = await probeAudioDuration(url);
      if (duration > 0) {
        update('durationSec', duration);
        toast.success(`Duration detected: ${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}`);
      }
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : 'Audio upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
      setDetecting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  const hasAudio = !!track.audioUrl;

  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="type-caption text-muted-foreground">
          Track {index + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="type-caption text-destructive hover:underline"
        >
          Remove
        </button>
      </div>

      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-5">
          <label className="type-caption mb-1 block">Title *</label>
          <input
            value={track.title}
            onChange={(e) => update('title', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">#</label>
          <input
            type="number"
            min={1}
            value={track.trackNumber}
            onChange={(e) => update('trackNumber', Number(e.target.value))}
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">
            Duration (s)
            {detecting && (
              <Loader2 className="ml-1 inline size-3 animate-spin" aria-hidden="true" />
            )}
          </label>
          <input
            type="number"
            min={0}
            value={track.durationSec}
            onChange={(e) => update('durationSec', Number(e.target.value))}
            className={inputClass}
            disabled={detecting}
          />
        </div>

        <div className="col-span-3">
          <label className="type-caption mb-1 block">Audio (optional)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleAudioUpload}
            disabled={uploading || detecting}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || detecting}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 type-caption text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Uploading…
              </>
            ) : hasAudio ? (
              <>
                <Upload className="size-3.5" aria-hidden="true" />
                Replace audio
              </>
            ) : (
              <>
                <Upload className="size-3.5" aria-hidden="true" />
                Upload audio
              </>
            )}
          </button>
          {hasAudio && !uploading && (
            <audio src={track.audioUrl!} controls className="mt-1 w-full" />
          )}
        </div>
      </div>
    </div>
  );
}
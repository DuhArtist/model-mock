import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  createMusicReleaseSchema,
  type CreateMusicReleaseInput,
  type MusicRelease,
  type Track,
} from '@duhartist/shared';
import {
  useMusicRelease,
  useCreateMusicRelease,
  useUpdateMusicRelease,
  useCreateTrack,
  useUpdateTrack,
  useDeleteTrack,
} from '@/lib/queries/music';
import { useUploadFile } from '@/lib/queries/uploads';
import { TrackSubForm, type TrackDraft } from './TrackSubForm';

const inputClass =
  'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const textareaClass =
  'flex min-h-[80px] w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

type ReleaseFormValues = Omit<CreateMusicReleaseInput, 'tracks'>;

type Props = {
  release: MusicRelease | null;
  onClose: () => void;
};

function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.error) {
    return err.response.data.error;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

function releaseToForm(r: MusicRelease | null): {
  values: ReleaseFormValues;
  tracks: TrackDraft[];
} {
  if (!r) {
    return {
      values: {
        title: '',
        slug: '',
        description: null,
        coverImage: '',
        releaseDate: new Date().toISOString(),
        type: 'SINGLE',
        sortOrder: 0,
        spotifyUrl: null,
        appleMusicUrl: null,
        bandcampUrl: null,
        youtubeUrl: null,
        soundcloudUrl: null,
      },
      tracks: [],
    };
  }

  const tracks: TrackDraft[] = (r.tracks ?? []).map((t: Track) => ({
    key: t.id,
    id: t.id,
    title: t.title,
    trackNumber: t.trackNumber,
    durationSec: t.durationSec,
    audioUrl: t.audioUrl,
    lyrics: t.lyrics,
    credits: t.credits,
    _dirty: false,
  }));

  return {
    values: {
      title: r.title,
      slug: r.slug,
      description: r.description,
      coverImage: r.coverImage,
      releaseDate: r.releaseDate,
      type: r.type,
      sortOrder: r.sortOrder,
      spotifyUrl: r.spotifyUrl,
      appleMusicUrl: r.appleMusicUrl,
      bandcampUrl: r.bandcampUrl,
      youtubeUrl: r.youtubeUrl,
      soundcloudUrl: r.soundcloudUrl,
    },
    tracks,
  };
}

export function MusicReleaseFormModal({ release, onClose }: Props) {
  const isEdit = !!release;
  const releaseId = release?.id;

  // In edit mode, fetch full release (with tracks) — list only returns partial data.
  const { data: fullRelease, isLoading: loadingDetail } = useMusicRelease(releaseId);

  const createRelease = useCreateMusicRelease();
  const updateRelease = useUpdateMusicRelease(releaseId ?? '');
  const createTrack = useCreateTrack(releaseId ?? '');
  const updateTrack = useUpdateTrack(releaseId ?? '');
  const deleteTrack = useDeleteTrack(releaseId ?? '');
  const upload = useUploadFile();

  const [coverUploading, setCoverUploading] = useState(false);
  const [trackDrafts, setTrackDrafts] = useState<TrackDraft[]>([]);
  const [originalTracks, setOriginalTracks] = useState<TrackDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const form = useForm<ReleaseFormValues>({
    resolver: zodResolver(createMusicReleaseSchema.omit({ tracks: true })),
    defaultValues: releaseToForm(null).values,
  });

  // Populate form when detail arrives (edit mode) or immediately (create mode).
  useEffect(() => {
    const source = isEdit ? (fullRelease ?? null) : null;
    if (isEdit && !fullRelease) return; // wait for detail
    const { values, tracks } = releaseToForm(source);
    form.reset(values);
    setTrackDrafts(tracks);
    setOriginalTracks(tracks);
  }, [isEdit, fullRelease, form]);

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    try {
      const { url } = await upload.mutateAsync({ file, kind: 'image' });
      form.setValue('coverImage', url, { shouldValidate: true });
      toast.success('Cover image uploaded');
    } catch (err) {
      toast.error(errorMessage(err, 'Cover upload failed'));
    } finally {
      setCoverUploading(false);
    }
  }

  function addTrack() {
    const nextNumber =
      trackDrafts.length === 0
        ? 1
        : Math.max(...trackDrafts.map((t) => t.trackNumber)) + 1;
    setTrackDrafts([
      ...trackDrafts,
      {
        key: `new:${Date.now()}:${Math.random()}`,
        id: null,
        title: '',
        trackNumber: nextNumber,
        durationSec: 0,
        audioUrl: null,
        lyrics: null,
        credits: null,
        _dirty: true,
      },
    ]);
  }

  function updateTrackDraft(index: number, updated: TrackDraft) {
    const next = [...trackDrafts];
    next[index] = updated;
    setTrackDrafts(next);
  }

  function removeTrackDraft(index: number) {
    setTrackDrafts(trackDrafts.filter((_, i) => i !== index));
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const numbers = trackDrafts.map((t) => t.trackNumber);
    if (new Set(numbers).size !== numbers.length) {
      toast.error('Duplicate track numbers — fix before saving');
      return;
    }

    setSaving(true);
    try {
      if (!isEdit) {
        await createRelease.mutateAsync({
          ...values,
          tracks: trackDrafts.map((t) => ({
            title: t.title,
            trackNumber: t.trackNumber,
            durationSec: t.durationSec,
            audioUrl: t.audioUrl,
            lyrics: t.lyrics,
            credits: t.credits,
          })),
        });
        toast.success('Release created');
        onClose();
        return;
      }

      await updateRelease.mutateAsync(values);

      const currentIds = new Set(
        trackDrafts.filter((t) => t.id).map((t) => t.id!),
      );

      // Deletions
      for (const original of originalTracks) {
        if (original.id && !currentIds.has(original.id)) {
          await deleteTrack.mutateAsync(original.id);
        }
      }

      // Creates + updates
      for (const draft of trackDrafts) {
        const payload = {
          title: draft.title,
          trackNumber: draft.trackNumber,
          durationSec: draft.durationSec,
          audioUrl: draft.audioUrl,
          lyrics: draft.lyrics,
          credits: draft.credits,
        };
        if (!draft.id) {
          await createTrack.mutateAsync(payload);
        } else if (draft._dirty) {
          await updateTrack.mutateAsync({ trackId: draft.id, input: payload });
        }
      }

      toast.success('Release updated');
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'Save failed'));
    } finally {
      setSaving(false);
    }
  });

  const currentCover = form.watch('coverImage');
  const isBusy = saving || coverUploading || loadingDetail;

  if (isEdit && loadingDetail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="rounded-lg border border-border bg-background p-6">
          <p className="type-body text-muted-foreground">Loading release…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg border border-border bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="type-h3 mb-4">
          {isEdit ? 'Edit Release' : 'New Release'}
        </h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="type-caption mb-1 block">Title *</label>
              <input {...form.register('title')} className={inputClass} />
              {form.formState.errors.title && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Slug *</label>
              <input {...form.register('slug')} className={inputClass} />
              {form.formState.errors.slug && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Type *</label>
              <select {...form.register('type')} className={inputClass}>
                <option value="SINGLE">Single</option>
                <option value="EP">EP</option>
                <option value="ALBUM">Album</option>
                <option value="MIXTAPE">Mixtape</option>
                <option value="FEATURE">Feature</option>
                <option value="APPEARANCE">Appearance</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Description</label>
              <textarea
                {...form.register('description')}
                className={textareaClass}
                rows={2}
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Cover Image *</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                disabled={coverUploading}
                className="block w-full type-body"
              />
              {coverUploading && (
                <p className="type-body mt-1 text-muted-foreground">Uploading…</p>
              )}
              {currentCover && (
                <img
                  src={currentCover}
                  alt="Cover"
                  className="mt-2 h-32 w-auto rounded border border-border object-cover"
                />
              )}
              {form.formState.errors.coverImage && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.coverImage.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Release Date *</label>
              <input
                type="date"
                value={form.watch('releaseDate')?.slice(0, 10) ?? ''}
                onChange={(e) => {
                  const d = e.target.value; // "YYYY-MM-DD" or ""
                  // Store as noon UTC — safely inside the chosen day in every timezone from UTC-12 to UTC+12.
                  const iso = d ? `${d}T12:00:00.000Z` : new Date().toISOString();
                  form.setValue('releaseDate', iso, { shouldValidate: true });
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Sort Order</label>
              <input
                type="number"
                {...form.register('sortOrder', {
                  setValueAs: (v) => (v === '' ? 0 : Number(v)),
                })}
                className={inputClass}
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Streaming Links</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  {...form.register('spotifyUrl')}
                  className={inputClass}
                  placeholder="Spotify"
                />
                <input
                  {...form.register('appleMusicUrl')}
                  className={inputClass}
                  placeholder="Apple Music"
                />
                <input
                  {...form.register('bandcampUrl')}
                  className={inputClass}
                  placeholder="Bandcamp"
                />
                <input
                  {...form.register('youtubeUrl')}
                  className={inputClass}
                  placeholder="YouTube"
                />
                <input
                  {...form.register('soundcloudUrl')}
                  className={inputClass}
                  placeholder="SoundCloud"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="type-caption">
                Tracks ({trackDrafts.length})
              </h3>
              <button
                type="button"
                onClick={addTrack}
                className="rounded border border-border px-3 py-1 type-caption hover:bg-muted"
              >
                + Add Track
              </button>
            </div>

            {trackDrafts.length === 0 && (
              <p className="type-body text-muted-foreground">
                No tracks yet. Add at least one.
              </p>
            )}

            <div className="space-y-2">
              {trackDrafts.map((t, i) => (
                <TrackSubForm
                  key={t.key}
                  track={t}
                  index={i}
                  onChange={(updated) => updateTrackDraft(i, updated)}
                  onRemove={() => removeTrackDraft(i)}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="rounded-md border border-border px-4 py-2 type-body hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy || !currentCover}
              className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
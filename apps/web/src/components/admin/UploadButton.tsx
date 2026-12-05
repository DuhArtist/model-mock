import { useRef, useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { useUploadFile, type UploadKind } from '@/lib/queries/uploads';
import { cn } from '@/lib/utils';

export interface UploadButtonProps {
  kind: UploadKind;
  value: string | null;
  onChange: (url: string, publicId: string | null) => void;
  accept?: string;
  label?: string;
  previewClassName?: string;
  /** Called after upload succeeds. Use for e.g. extracting audio duration. */
  onUploaded?: (url: string, file: File) => void;
  disabled?: boolean;
}

/**
 * Styled upload button. Shows a preview when `value` is set, allows
 * replace or remove. Uses the existing useUploadFile hook.
 *
 * Drop-in replacement for <input type="file" /> across all admin forms.
 */
export function UploadButton({
  kind,
  value,
  onChange,
  accept = kind === 'image' ? 'image/*' : 'audio/*',
  label = kind === 'image' ? 'Upload image' : 'Upload audio',
  previewClassName,
  onUploaded,
  disabled,
}: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadFile();
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url, publicId } = await upload.mutateAsync({ file, kind });
      onChange(url, publicId);
      onUploaded?.(url, file);
      toast.success(`${kind === 'image' ? 'Image' : 'Audio'} uploaded`);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : 'Upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
      // reset input so re-picking the same file triggers onChange again
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function handleRemove() {
    onChange('', null);
  }

  const isImage = kind === 'image';

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFile}
        disabled={disabled || uploading}
        className="hidden"
      />

      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border',
            'px-4 py-6 type-body text-muted-foreground transition-colors',
            'hover:border-foreground/40 hover:text-foreground',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Uploading…
            </>
          ) : (
            <>
              <Upload className="size-4" aria-hidden="true" />
              {label}
            </>
          )}
        </button>
      ) : (
        <div className="space-y-2">
          {isImage && (
            <div className="overflow-hidden rounded-md border border-border bg-muted">
              <img
                src={value}
                alt="Upload preview"
                className={cn('h-40 w-full object-cover', previewClassName)}
              />
            </div>
          )}
          {!isImage && (
            <audio src={value} controls className="w-full" />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled || uploading}
              className="rounded-md border border-border px-3 py-1 type-caption hover:bg-muted disabled:opacity-50"
            >
              {uploading ? 'Replacing…' : 'Replace'}
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled || uploading}
              className="flex items-center gap-1 rounded-md border border-destructive/40 px-3 py-1 type-caption text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              <X className="size-3" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
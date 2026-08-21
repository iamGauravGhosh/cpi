"use client";

import { FileText, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useUploadThing } from "@/lib/uploadthing/client";
import { cn } from "@/lib/utils";

export type UploadedMedia = {
  url: string;
  key: string;
  name: string;
  type: string;
};

export function FileUploader({
  files,
  onChange,
  disabled,
}: {
  files: UploadedMedia[];
  onChange: (files: UploadedMedia[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const { startUpload, isUploading } = useUploadThing("issueMedia", {
    onClientUploadComplete(results) {
      const uploaded = results.map((file) => ({
        url: file.ufsUrl || file.url,
        key: file.key,
        name: file.name,
        type: file.type,
      }));
      onChange([...files, ...uploaded].slice(0, 6));
      toast.success("Files uploaded");
    },
    onUploadError(error) {
      toast.error(error.message || "Upload failed. Check UPLOADTHING_TOKEN.");
    },
  });

  async function handleFiles(list: FileList | null) {
    if (!list?.length) {
      return;
    }
    await startUpload(Array.from(list));
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center text-sm",
          dragOver ? "border-primary bg-primary/5" : "border-input bg-muted/30",
        )}
      >
        {isUploading ? (
          <Loader2 className="size-5 animate-spin text-primary" />
        ) : (
          <Upload className="size-5 text-muted-foreground" />
        )}
        <p className="font-medium">
          {isUploading ? "Uploading…" : "Photos or PDF evidence"}
        </p>
        <p className="text-xs text-muted-foreground">
          Images up to 4MB, PDFs up to 8MB. Stored with UploadThing.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
        >
          Choose files
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/*,application/pdf"
          multiple
          onChange={(event) => void handleFiles(event.target.files)}
        />
      </div>
      {files.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {files.map((file) => {
            const isImage = file.type.startsWith("image/");
            return (
              <li
                key={file.key}
                className="flex items-center gap-2 rounded-lg border bg-background px-2 py-2"
              >
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={file.url}
                    alt=""
                    className="size-10 rounded-md object-cover"
                  />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-md bg-muted">
                    {file.type.includes("pdf") ? (
                      <FileText className="size-4" />
                    ) : (
                      <ImageIcon className="size-4" />
                    )}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-xs">{file.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onChange(files.filter((item) => item.key !== file.key))}
                >
                  <X className="size-3.5" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

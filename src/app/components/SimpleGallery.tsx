import { useState, useRef, useCallback } from "react";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Upload, X, Loader2, GripVertical } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { uploadFile, deleteFile } from "../utils/storage-upload";

export interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface SimpleGalleryProps {
  label: string;
  value: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  maxItems?: number;
}

export function SimpleGallery({ label, value, onChange, maxItems }: SimpleGalleryProps) {
  const [uploading, setUploading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ensure value is always an array
  const safeValue = Array.isArray(value) ? value : [];

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedItems: MediaItem[] = [];

      for (const file of Array.from(files)) {
        try {
          const result = await uploadFile(file);
          uploadedItems.push({
            id: result.id,
            url: result.url,
            filename: result.filename,
            type: result.type,
          });
        } catch (err: any) {
          console.error("Failed to upload file:", file.name, err);
          toast.error(`Failed to upload ${file.name}: ${err?.message || 'Unknown error'}`);
        }
      }

      if (uploadedItems.length > 0) {
        const newValue = [...safeValue, ...uploadedItems];
        onChange(newValue);
        toast.success(`Uploaded ${uploadedItems.length} file(s)`);
      }
    } catch (err) {
      toast.error('Error uploading files');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (id: string) => {
    const item = safeValue.find(i => i.id === id);
    if (item?.url?.includes('/storage/v1/object/public/media/')) {
      const path = item.url.split('/storage/v1/object/public/media/')[1];
      if (path) {
        deleteFile(decodeURIComponent(path)).catch(() => {});
      }
    }
    onChange(safeValue.filter(item => item.id !== id));
    toast.success("Item removed");
  };

  // ── Drag & drop reorder ────────────────────────────────────
  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    // Use a transparent drag image for smoother feel
    const el = e.currentTarget as HTMLElement;
    e.dataTransfer.setDragImage(el, el.offsetWidth / 2, el.offsetHeight / 2);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverIndex(index);
  }, []);

  const handleDragEnd = useCallback(() => {
    if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
      const items = [...safeValue];
      const [moved] = items.splice(dragIndex, 1);
      items.splice(dragOverIndex, 0, moved);
      onChange(items);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  }, [dragIndex, dragOverIndex, safeValue, onChange]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    // Only clear if leaving the gallery grid entirely
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (!relatedTarget || !e.currentTarget.contains(relatedTarget)) {
      setDragOverIndex(null);
    }
  }, []);

  const canAddMore = !maxItems || safeValue.length < maxItems;

  return (
    <div className="space-y-3">
      {label && <Label>{label}</Label>}

      {/* Gallery Grid with drag & drop */}
      {safeValue.length > 0 && (
        <div
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
          onDragLeave={handleDragLeave}
        >
          {safeValue.map((item, index) => {
            if (!item || !item.url) return null;

            const isDragging = dragIndex === index;
            const isDragOver = dragOverIndex === index && dragIndex !== index;

            return (
              <div
                key={item.id || index}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`
                  relative aspect-square rounded-lg overflow-hidden bg-gray-800 border-2 group cursor-grab active:cursor-grabbing transition-all duration-150
                  ${isDragging ? "opacity-40 scale-95 border-blue-500" : "border-gray-700"}
                  ${isDragOver ? "border-blue-400 ring-2 ring-blue-400/30 scale-[1.02]" : ""}
                `}
              >
                {/* Drag handle indicator */}
                <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 rounded p-1">
                  <GripVertical className="size-4 text-white/80" />
                </div>

                {/* Position badge */}
                <div className="absolute top-2 left-9 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 rounded px-1.5 py-0.5">
                  <span className="text-[10px] text-white/70">{index + 1}</span>
                </div>

                {/* Image/Video Preview */}
                {item.type?.startsWith('image/') || !item.type ? (
                  <img
                    src={item.url}
                    alt={item.filename || 'Media'}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                  />
                ) : (
                  <video
                    src={item.url}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                  />
                )}

                {/* Delete Button */}
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute top-2 right-2 size-8 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(item.id);
                  }}
                  type="button"
                >
                  <X className="size-4" />
                </Button>

                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors pointer-events-none" />

                {/* Drop indicator line */}
                {isDragOver && (
                  <div className="absolute inset-0 border-2 border-blue-400 rounded-lg pointer-events-none" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Button */}
      {canAddMore && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple={!maxItems || maxItems > 1}
            onChange={(e) => handleFileUpload(e.target.files)}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Optimizing & Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 size-4" />
                Upload {maxItems === 1 ? 'Image' : 'Images'}
              </>
            )}
          </Button>
        </div>
      )}

      {/* Item count + reorder hint */}
      {safeValue.length > 0 && (
        <p className="text-xs text-gray-500">
          {safeValue.length} {safeValue.length === 1 ? 'item' : 'items'}
          {maxItems && ` (max ${maxItems})`}
          {safeValue.length > 1 && " · Drag to reorder"}
        </p>
      )}
    </div>
  );
}

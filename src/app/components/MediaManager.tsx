import { useRef } from "react";
import { Button } from "./ui/button";
import { Upload, X, Loader2 } from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface MediaManagerProps {
  media: MediaItem[];
  onUpload: (files: File[]) => void;
  onRemove: (index: number) => void;
  uploading?: boolean;
  maxFiles?: number;
  label?: string;
}

export function MediaManager({ 
  media = [], 
  onUpload, 
  onRemove, 
  uploading = false,
  maxFiles = 10,
  label = "Upload Images"
}: MediaManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      // Convert FileList to Array immediately to preserve file references
      const filesArray = Array.from(e.target.files);
      onUpload(filesArray);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const canUploadMore = media.length < maxFiles;

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      {canUploadMore && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
            disabled={uploading}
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
                <Loader2 className="size-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="size-4 mr-2" />
                {label} ({media.length}/{maxFiles})
              </>
            )}
          </Button>
        </div>
      )}

      {/* Media Grid - Masonry-style Layout */}
      {media.length > 0 && (
        <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
          {media.map((item, index) => {
            // Create a balanced masonry pattern
            // Pattern repeats every 8 images for consistency
            const position = index % 8;
            let gridClass = "";
            
            // First image: Large hero (2x2)
            if (index === 0) {
              gridClass = "col-span-4 row-span-2 aspect-[16/9]";
            }
            // Position 1: Wide (2x1)
            else if (position === 1) {
              gridClass = "col-span-2 row-span-1 aspect-[16/9]";
            }
            // Position 2: Tall (1x2)
            else if (position === 2) {
              gridClass = "col-span-2 row-span-2 aspect-[3/4]";
            }
            // Position 3-4: Square
            else if (position === 3 || position === 4) {
              gridClass = "col-span-2 row-span-1 aspect-square";
            }
            // Position 5: Wide (2x1)
            else if (position === 5) {
              gridClass = "col-span-4 row-span-1 aspect-[21/9]";
            }
            // Position 6-7: Square
            else {
              gridClass = "col-span-2 row-span-1 aspect-square";
            }
            
            return (
              <div 
                key={item.id} 
                className={`relative group rounded-lg overflow-hidden bg-[#111111] ${gridClass}`}
              >
                <ImageWithFallback
                  src={item.url}
                  alt={item.filename}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => onRemove(index)}
                    className="rounded-full"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-black/75 p-2 text-xs text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.filename}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {media.length === 0 && !uploading && (
        <div className="text-center py-8 text-[#666666] border-2 border-dashed border-[#222222] rounded-lg">
          No images uploaded yet
        </div>
      )}
    </div>
  );
}
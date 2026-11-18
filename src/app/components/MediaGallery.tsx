import { useState, useRef } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Trash2, Upload, Play, GripVertical, ImageIcon } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { addStrongCacheBuster } from "../utils/image-cache";
import { supabase } from "../utils/supabase/client";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface MediaGalleryProps {
  value: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  label?: string;
  maxItems?: number;
}

export function MediaGallery({ value, onChange, label, maxItems }: MediaGalleryProps) {
  const [uploading, setUploading] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedItems: MediaItem[] = [];

      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          alert('Authentication error. Please refresh the page.');
          continue;
        }

        const response = await fetch(
          `${API_URL}/media/upload`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
            body: formData,
          }
        );

        if (!response.ok) {
          const data = await response.json();
          continue;
        }

        const data = await response.json();
        uploadedItems.push(data.item);
      }

      // Add new items to existing value
      const newValue = [...value, ...uploadedItems];
      onChange(newValue);
    } catch (error) {
      alert('Upload error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        alert('Authentication error. Please refresh the page.');
        return;
      }

      const response = await fetch(
        `${API_URL}/media/${id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to delete');
      }

      onChange(value.filter(item => item.id !== id));
      toast.success("Item removed");
    } catch (error) {
      alert('Delete error');
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newValue = [...value];
    const draggedItem = newValue[draggedIndex];
    newValue.splice(draggedIndex, 1);
    newValue.splice(index, 0, draggedItem);

    onChange(newValue);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFileUpload(e.dataTransfer.files);
  };

  const isVideo = (type: string) => type.startsWith("video/");
  const isImage = (type: string) => type.startsWith("image/");

  return (
    <div className="space-y-3">
      {label && <label className="text-sm font-medium">{label}</label>}
      
      {/* Upload Area */}
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
        onDrop={handleFileDrop}
        onDragOver={(e) => e.preventDefault()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files)}
        />
        <Upload className="mx-auto size-8 text-gray-400 mb-2" />
        <p className="text-sm text-gray-600">
          {uploading ? "Uploading..." : "Click to upload or drag and drop"}
        </p>
        <p className="text-xs text-gray-500 mt-1">Images and videos up to 50MB</p>
      </div>

      {/* Media Grid */}
      {value.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {value.map((item, index) => (
            <Card
              key={item.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`relative group overflow-hidden cursor-move ${
                draggedIndex === index ? "opacity-50" : ""
              }`}
            >
              <div className="aspect-square relative bg-gray-100">
                {isImage(item.type) && (
                  <img
                    src={addStrongCacheBuster(item.url)}
                    alt="Media"
                    className="w-full h-full object-cover"
                  />
                )}
                {isVideo(item.type) && (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <video
                      src={item.url}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Play className="size-12 text-white opacity-80" />
                    </div>
                  </div>
                )}
                {!isImage(item.type) && !isVideo(item.type) && (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="size-12 text-gray-400" />
                  </div>
                )}

                {/* Drag Handle */}
                <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <div className="bg-black/50 backdrop-blur-sm rounded p-1">
                    <GripVertical className="size-4 text-white" />
                  </div>
                </div>

                {/* Delete Button */}
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute top-2 right-2 size-8 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(item.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>

                {/* Preview Overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors pointer-events-none z-0" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {value.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-4">
          No media uploaded yet
        </p>
      )}
    </div>
  );
}
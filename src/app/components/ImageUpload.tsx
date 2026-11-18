import { useState, useRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { uploadFile, deleteFile } from "../utils/storage-upload";

interface ImageUploadProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  id: string;
  placeholder?: string;
}

export function ImageUpload({ label, value, onChange, id, placeholder }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadFile(file);
      onChange(result.url);
      toast.success("Image uploaded successfully");
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error?.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    // If value looks like a Supabase storage URL, try to delete the file
    if (value && value.includes('/storage/v1/object/public/media/')) {
      try {
        const path = value.split('/storage/v1/object/public/media/')[1];
        if (path) {
          await deleteFile(decodeURIComponent(path));
        }
      } catch (error) {
        console.warn("Could not delete file from storage:", error);
      }
    }
    onChange(null as any);
    toast.success("Image removed");
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      
      {/* Image Preview */}
      {value && (
        <div className="relative w-full h-48 rounded-lg overflow-hidden bg-gray-800 border border-gray-700">
          <img 
            src={value} 
            alt="Preview" 
            className="w-full h-full object-cover"
          />
          <Button
            size="icon"
            variant="destructive"
            className="absolute top-2 right-2 size-8"
            onClick={handleRemove}
            type="button"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {/* URL Input */}
      <Input
        id={id}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "https://example.com/image.jpg"}
      />

      {/* Upload Button */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleUpload(e.target.files?.[0] as File)}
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
              Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 size-4" />
              Upload Image
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
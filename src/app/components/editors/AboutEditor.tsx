import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Upload, X, Sparkles } from "lucide-react";
import { ABOUT_SUGGESTED_EN, ABOUT_SUGGESTED_RO, ABOUT_SUGGESTED_MEDIA } from "./aboutSuggestedContent";
import { BilingualField } from "../BilingualField";
import { MediaManager } from "../MediaManager";
import { ImageWithFallback } from "../figma/ImageWithFallback";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface AboutEditorProps {
  content: any;
  contentRo: any;
  onContentChange: (field: string, value: any) => void;
  onContentRoChange: (field: string, value: any) => void;
  onMediaUpload: (field: string, files: File[]) => Promise<void>;
  uploadingMedia: Record<string, boolean>;
}

export function AboutEditor({ 
  content, 
  contentRo, 
  onContentChange, 
  onContentRoChange, 
  onMediaUpload,
  uploadingMedia
}: AboutEditorProps) {
  
  const handleRemoveMedia = (field: string, index: number) => {
    const currentMedia = content?.[field] || [];
    onContentChange(field, currentMedia.filter((_: any, i: number) => i !== index));
  };

  const handleRemoveGalleryImage = (index: number) => {
    const currentGallery = content?.galleryImages || [];
    onContentChange('galleryImages', currentGallery.filter((_: any, i: number) => i !== index));
  };

  const handleMediaUpload = async (field: string, files: File[]) => {
    await onMediaUpload(field, files);
  };

  const applySuggested = () => {
    if (!window.confirm("Replace the About page text and images in this editor with suggested content? Nothing is published until you press Save.")) return;
    Object.entries(ABOUT_SUGGESTED_EN).forEach(([k, v]) => onContentChange(k, v));
    Object.entries(ABOUT_SUGGESTED_RO).forEach(([k, v]) => onContentRoChange(k, v));
    Object.entries(ABOUT_SUGGESTED_MEDIA).forEach(([k, v]) => onContentChange(k, v));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 bg-[#0f1419] border border-[#4f46e5]/40 rounded-lg p-4">
        <p className="text-xs text-white/70">
          Fill every section (EN + RO text, hero, gallery, mission and story images from the Black Star and Bunkie galleries). Review, then Save.
        </p>
        <Button type="button" onClick={applySuggested} className="shrink-0 bg-[#4f46e5] hover:bg-[#4338ca] text-white">
          <Sparkles className="w-4 h-4 mr-2" />
          Fill with suggested content
        </Button>
      </div>
      {/* Hero Section */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Hero Section</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Hero Tag"
            valueEn={content?.heroTitle || ""}
            valueRo={contentRo?.heroTitle || ""}
            onChangeEn={(value) => onContentChange('heroTitle', value)}
            onChangeRo={(value) => onContentRoChange('heroTitle', value)}
            placeholder="e.g., Tiny House din container"
          />
          <BilingualField
            label="Hero Title"
            valueEn={content?.heroSubtitle || ""}
            valueRo={contentRo?.heroSubtitle || ""}
            onChangeEn={(value) => onContentChange('heroSubtitle', value)}
            onChangeRo={(value) => onContentRoChange('heroSubtitle', value)}
            placeholder="e.g., De la o simplă schită la un cămin modern!"
          />
          <BilingualField
            label="Hero Description"
            valueEn={content?.heroDescription || ""}
            valueRo={contentRo?.heroDescription || ""}
            onChangeEn={(value) => onContentChange('heroDescription', value)}
            onChangeRo={(value) => onContentRoChange('heroDescription', value)}
            multiline
            rows={3}
          />
          
          {/* Hero Images */}
          <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-[#2a3142]">
            <div>
              <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Left Image (Before)</label>
              <MediaManager
                media={content?.heroImageLeft || []}
                onUpload={(files) => handleMediaUpload('heroImageLeft', files)}
                onRemove={(index) => handleRemoveMedia('heroImageLeft', index)}
                uploading={uploadingMedia['heroImageLeft']}
                maxFiles={1}
                label="Upload Left Image"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Right Image (After)</label>
              <MediaManager
                media={content?.heroImageRight || []}
                onUpload={(files) => handleMediaUpload('heroImageRight', files)}
                onRemove={(index) => handleRemoveMedia('heroImageRight', index)}
                uploading={uploadingMedia['heroImageRight']}
                maxFiles={1}
                label="Upload Right Image"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Gallery Section */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Image Gallery</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Gallery Title (optional)"
            valueEn={content?.galleryTitle || ""}
            valueRo={contentRo?.galleryTitle || ""}
            onChangeEn={(value) => onContentChange('galleryTitle', value)}
            onChangeRo={(value) => onContentRoChange('galleryTitle', value)}
          />
          
          <div>
            <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Gallery Images (exactly 5 images)</label>
            <MediaManager
              media={content?.galleryImages || []}
              onUpload={(files) => handleMediaUpload('galleryImages', files)}
              onRemove={handleRemoveGalleryImage}
              uploading={uploadingMedia['galleryImages']}
              maxFiles={5}
              label="Upload Gallery Images"
            />
            <p className="text-xs text-white/40 mt-2 italic">
              Add exactly 5 images. Layout: 3 landscape images (left column) + 1 tall portrait + 1 landscape (right column).
            </p>
            <p className="text-xs text-white/40 mt-1 italic">
              All images will be automatically cropped to fit the masonry layout pattern.
            </p>
          </div>
        </div>
      </div>

      {/* ═══ Mission & Vision Section ═══ */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#DC3545] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Mission & Vision</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Section Title"
            valueEn={content?.missionTitle || ""}
            valueRo={contentRo?.missionTitle || ""}
            onChangeEn={(value) => onContentChange('missionTitle', value)}
            onChangeRo={(value) => onContentRoChange('missionTitle', value)}
            placeholder="e.g., Our Mission & Vision"
          />
          <BilingualField
            label="Description (use line breaks to separate paragraphs)"
            valueEn={content?.missionDescription || ""}
            valueRo={contentRo?.missionDescription || ""}
            onChangeEn={(value) => onContentChange('missionDescription', value)}
            onChangeRo={(value) => onContentRoChange('missionDescription', value)}
            multiline
            rows={6}
          />
          <div className="pt-4 border-t border-[#2a3142]">
            <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Section Image</label>
            <MediaManager
              media={content?.missionImage || []}
              onUpload={(files) => handleMediaUpload('missionImage', files)}
              onRemove={(index) => handleRemoveMedia('missionImage', index)}
              uploading={uploadingMedia['missionImage']}
              maxFiles={1}
              label="Upload Mission Image"
            />
            <p className="text-xs text-white/40 mt-2 italic">
              A landscape or square image of your tiny home. If empty, a default stock photo will be used.
            </p>
          </div>
        </div>
      </div>

      {/* ═══ Our Story Section ═══ */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#DC3545] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Our Story</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Section Title"
            valueEn={content?.storyTitle || ""}
            valueRo={contentRo?.storyTitle || ""}
            onChangeEn={(value) => onContentChange('storyTitle', value)}
            onChangeRo={(value) => onContentRoChange('storyTitle', value)}
            placeholder="e.g., How TINYPODS Was Born"
          />
          <BilingualField
            label="Description (use line breaks to separate paragraphs)"
            valueEn={content?.storyDescription || ""}
            valueRo={contentRo?.storyDescription || ""}
            onChangeEn={(value) => onContentChange('storyDescription', value)}
            onChangeRo={(value) => onContentRoChange('storyDescription', value)}
            multiline
            rows={8}
          />
          <div className="pt-4 border-t border-[#2a3142]">
            <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Section Image</label>
            <MediaManager
              media={content?.storyImage || []}
              onUpload={(files) => handleMediaUpload('storyImage', files)}
              onRemove={(index) => handleRemoveMedia('storyImage', index)}
              uploading={uploadingMedia['storyImage']}
              maxFiles={1}
              label="Upload Story Image"
            />
            <p className="text-xs text-white/40 mt-2 italic">
              A landscape or square image of your tiny home / nature. If empty, a default stock photo will be used.
            </p>
          </div>
        </div>
      </div>

      {/* ═══ How We Work – Process Steps ═══ */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#DC3545] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">How We Work (6 Steps)</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Section Title"
            valueEn={content?.processTitle || ""}
            valueRo={contentRo?.processTitle || ""}
            onChangeEn={(value) => onContentChange('processTitle', value)}
            onChangeRo={(value) => onContentRoChange('processTitle', value)}
            placeholder="e.g., How We Work"
          />

          {/* Steps 1-6 */}
          {[1, 2, 3, 4, 5, 6].map((step) => (
            <div key={step} className="pt-4 border-t border-[#2a3142]">
              <p className="text-xs text-white/80 font-semibold uppercase tracking-wider mb-3">
                Step {String(step).padStart(2, '0')}
              </p>
              <div className="space-y-3">
                <BilingualField
                  label={`Step ${step} Title`}
                  valueEn={content?.[`processStep${step}Title`] || ""}
                  valueRo={contentRo?.[`processStep${step}Title`] || ""}
                  onChangeEn={(value) => onContentChange(`processStep${step}Title`, value)}
                  onChangeRo={(value) => onContentRoChange(`processStep${step}Title`, value)}
                />
                <BilingualField
                  label={`Step ${step} Description`}
                  valueEn={content?.[`processStep${step}Desc`] || ""}
                  valueRo={contentRo?.[`processStep${step}Desc`] || ""}
                  onChangeEn={(value) => onContentChange(`processStep${step}Desc`, value)}
                  onChangeRo={(value) => onContentRoChange(`processStep${step}Desc`, value)}
                  multiline
                  rows={3}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Showroom & Factory Section */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Showroom & Factory Location</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Showroom Title"
            valueEn={content?.showroomTitle || ""}
            valueRo={contentRo?.showroomTitle || ""}
            onChangeEn={(value) => onContentChange('showroomTitle', value)}
            onChangeRo={(value) => onContentRoChange('showroomTitle', value)}
          />
          <BilingualField
            label="Showroom Description"
            valueEn={content?.showroomDescription || ""}
            valueRo={contentRo?.showroomDescription || ""}
            onChangeEn={(value) => onContentChange('showroomDescription', value)}
            onChangeRo={(value) => onContentRoChange('showroomDescription', value)}
            multiline
            rows={4}
          />
          <div>
            <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Phone Number</label>
            <input
              type="text"
              value={content?.showroomPhone || ""}
              onChange={(e) => onContentChange('showroomPhone', e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., 0732 414 946"
            />
          </div>
        </div>
      </div>

      {/* Factory Section */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Factory Location</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Location Name (City)"
            valueEn={content?.factoryDescription || ""}
            valueRo={contentRo?.factoryDescription || ""}
            onChangeEn={(value) => onContentChange('factoryDescription', value)}
            onChangeRo={(value) => onContentRoChange('factoryDescription', value)}
          />
          <BilingualField
            label="Factory Full Address"
            valueEn={content?.factoryLocation || ""}
            valueRo={contentRo?.factoryLocation || ""}
            onChangeEn={(value) => onContentChange('factoryLocation', value)}
            onChangeRo={(value) => onContentRoChange('factoryLocation', value)}
            multiline
            rows={2}
          />
          
          {/* Map Coordinates */}
          <div className="border-t border-[#2a3142] pt-4 mt-4">
            <h4 className="text-xs text-white/80 font-semibold uppercase tracking-wider mb-3">Map Coordinates (for Waze & Google Maps)</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Latitude</label>
                <input
                  type="text"
                  value={content?.mapLatitude || ""}
                  onChange={(e) => onContentChange('mapLatitude', e.target.value)}
                  className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
                  placeholder="e.g., 44.4833"
                />
              </div>
              <div>
                <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Longitude</label>
                <input
                  type="text"
                  value={content?.mapLongitude || ""}
                  onChange={(e) => onContentChange('mapLongitude', e.target.value)}
                  className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
                  placeholder="e.g., 26.5167"
                />
              </div>
            </div>
            <p className="text-xs text-white/40 mt-2 italic">
              Get coordinates from Google Maps: Right-click on location → Click coordinates to copy
            </p>
            
            {/* Preview Links */}
            {content?.mapLatitude && content?.mapLongitude && (
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://www.google.com/maps?q=${content.mapLatitude},${content.mapLongitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-4 py-2 bg-[#DC3545] text-white rounded-lg hover:bg-[#c82333] transition-colors font-medium"
                >
                  Preview on Google Maps
                </a>
                <a
                  href={`https://waze.com/ul?ll=${content.mapLatitude},${content.mapLongitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-4 py-2 bg-[#06B6D4] text-white rounded-lg hover:bg-[#0891B2] transition-colors font-medium"
                >
                  Preview on Waze
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
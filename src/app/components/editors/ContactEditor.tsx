import { BilingualField } from "../BilingualField";

interface ContactEditorProps {
  content: any;
  contentRo: any;
  onContentChange: (field: string, value: any) => void;
  onContentRoChange: (field: string, value: any) => void;
}

export function ContactEditor({
  content,
  contentRo,
  onContentChange,
  onContentRoChange,
}: ContactEditorProps) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Page Header</h3>
        </div>
        <div className="space-y-4">
          <BilingualField
            label="Page Title"
            valueEn={content?.title || ""}
            valueRo={contentRo?.title || ""}
            onChangeEn={(value) => onContentChange("title", value)}
            onChangeRo={(value) => onContentRoChange("title", value)}
          />
          <BilingualField
            label="Subtitle"
            valueEn={content?.subtitle || ""}
            valueRo={contentRo?.subtitle || ""}
            onChangeEn={(value) => onContentChange("subtitle", value)}
            onChangeRo={(value) => onContentRoChange("subtitle", value)}
            multiline
            rows={2}
          />
          <BilingualField
            label="Form Title"
            valueEn={content?.formTitle || ""}
            valueRo={contentRo?.formTitle || ""}
            onChangeEn={(value) => onContentChange("formTitle", value)}
            onChangeRo={(value) => onContentRoChange("formTitle", value)}
          />
        </div>
      </div>

      {/* Contact Information */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#10b981] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Contact Information</h3>
        </div>
        <p className="text-xs text-white/40 mb-4 italic">
          These fields are shared across languages (same value for EN and RO).
        </p>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs text-white/60 uppercase tracking-wider">Address</label>
            <input
              type="text"
              value={content?.address || ""}
              onChange={(e) => {
                onContentChange("address", e.target.value);
                onContentRoChange("address", e.target.value);
              }}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., Str. Bisericii nr. 5, Movilita, Romania"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-xs text-white/60 uppercase tracking-wider">Phone</label>
            <input
              type="text"
              value={content?.phone || ""}
              onChange={(e) => {
                onContentChange("phone", e.target.value);
                onContentRoChange("phone", e.target.value);
              }}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., +40 752 109 002"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-xs text-white/60 uppercase tracking-wider">Email</label>
            <input
              type="text"
              value={content?.email || ""}
              onChange={(e) => {
                onContentChange("email", e.target.value);
                onContentRoChange("email", e.target.value);
              }}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., hello@tinypods.ro"
            />
          </div>
        </div>
      </div>

      {/* Map Location */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 bg-[#f59e0b] rounded-full"></div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Map Location</h3>
        </div>
        <p className="text-xs text-white/40 mb-4 italic">
          Latitude and longitude for Google Maps embed and navigation links.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs text-white/60 uppercase tracking-wider">Latitude</label>
            <input
              type="text"
              value={content?.mapLatitude || ""}
              onChange={(e) => {
                onContentChange("mapLatitude", e.target.value);
                onContentRoChange("mapLatitude", e.target.value);
              }}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., 44.6316"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-xs text-white/60 uppercase tracking-wider">Longitude</label>
            <input
              type="text"
              value={content?.mapLongitude || ""}
              onChange={(e) => {
                onContentChange("mapLongitude", e.target.value);
                onContentRoChange("mapLongitude", e.target.value);
              }}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., 26.4769"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

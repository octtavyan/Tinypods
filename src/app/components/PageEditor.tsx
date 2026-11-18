import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase/client";
import { publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { getSectionsDirect, kvSet, isEdgeFunctionDown, setEdgeFunctionStatus } from "../utils/supabase-direct";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { SimpleGallery } from "./SimpleGallery";
import { BilingualField } from "./BilingualField";
import { Languages } from "lucide-react";
import { FAQEditor } from "./editors/FAQEditor";
import { TermsEditor } from "./editors/TermsEditor";
import { PrivacyEditor } from "./editors/PrivacyEditor";
import { AboutEditor } from "./editors/AboutEditor";

interface Section {
  id: string;
  pageId: string;
  sectionName: string;
  content: any;
  content_en?: any;
  content_ro?: any;
}

interface PageEditorProps {
  pageId: string;
  onBack: () => void;
  onViewWebsite: () => void;
}

export function PageEditor({ pageId, onBack, onViewWebsite }: PageEditorProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [editedContent, setEditedContent] = useState<Record<string, any>>({});
  const [editedContentRo, setEditedContentRo] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState<Record<string, boolean>>({});
  const [pageTitle, setPageTitle] = useState('Edit Page Content');

  useEffect(() => {
    loadSections();
  }, [pageId]);

  const loadSections = async () => {
    try {
      // Set page title based on pageId
      const pageLabels: Record<string, string> = {
        'landing-page': 'Landing Page',
        'black-star-detail': 'Black Star Detail Page',
        'bunky-detail': 'Bunkie Detail Page',
        'faq': 'FAQ Page',
        'about': 'About Us Page',
        'terms': 'Terms & Conditions Page',
        'privacy': 'Privacy Policy Page'
      };
      setPageTitle(pageLabels[pageId] || 'Edit Page Content');
      
      let loadedSections: Section[] = [];
      let loadedFromEdge = false;
      
      // Try Edge Function first (skip if known to be down)
      if (!isEdgeFunctionDown()) {
        try {
          const response = await fetch(
            `${API_URL}/pages/${pageId}/sections`,
            {
              headers: {
                Authorization: `Bearer ${publicAnonKey}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            loadedSections = data.sections || [];
            loadedFromEdge = true;
            setEdgeFunctionStatus(true);
            console.log('✅ Sections loaded from Edge Function:', loadedSections.length);
          } else {
            console.log('📦 Edge Function returned', response.status, '- using direct DB');
            setEdgeFunctionStatus(false);
          }
        } catch (fetchErr) {
          console.log('📦 Edge Function unreachable - using direct DB');
          setEdgeFunctionStatus(false);
        }
      }
      
      // Fallback: Direct DB query
      if (!loadedFromEdge) {
        console.log('📦 Loading sections via direct DB for page:', pageId);
        const dbSections = await getSectionsDirect(pageId);
        loadedSections = dbSections.map((s: any) => ({
          id: s.id || s._key || `${pageId}:${s.sectionName?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
          pageId: s.pageId || pageId,
          sectionName: s.sectionName || 'Unknown',
          content: s.content || {},
          content_en: s.content_en,
          content_ro: s.content_ro,
        }));
        console.log('✅ Sections loaded from direct DB:', loadedSections.length);
      }
      
      if (loadedSections.length === 0) {
        console.warn('⚠️ No sections found for page:', pageId);
      }
      
      setSections(loadedSections);

      // Initialize editedContent for both languages
      const initialContent: Record<string, any> = {};
      const initialContentRo: Record<string, any> = {};
      loadedSections.forEach((section: Section) => {
        // Use content_en if available, otherwise fall back to content
        initialContent[section.id] = section.content_en || section.content;
        initialContentRo[section.id] = section.content_ro || section.content;
      });
      setEditedContent(initialContent);
      setEditedContentRo(initialContentRo);
    } catch (err) {
      console.error('❌ Failed to load sections:', err);
      toast.error("Failed to load sections");
    } finally {
      setLoading(false);
    }
  };

  const updateSectionContent = (sectionId: string, field: string, value: any) => {
    setEditedContent(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [field]: value
      }
    }));
  };

  const updateSectionContentRo = (sectionId: string, field: string, value: any) => {
    setEditedContentRo(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [field]: value
      }
    }));
  };

  const updateNestedContent = (sectionId: string, parent: string, field: string, value: any) => {
    setEditedContent(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [parent]: {
          ...prev[sectionId]?.[parent],
          [field]: value
        }
      }
    }));
  };

  const updateNestedContentRo = (sectionId: string, parent: string, field: string, value: any) => {
    setEditedContentRo(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [parent]: {
          ...prev[sectionId]?.[parent],
          [field]: value
        }
      }
    }));
  };

  const updateFeatureContent = (sectionId: string, featureKey: string, field: string, value: string) => {
    setEditedContent(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [featureKey]: {
          ...prev[sectionId]?.[featureKey],
          [field]: value
        }
      }
    }));
  };

  const updateFeatureContentRo = (sectionId: string, featureKey: string, field: string, value: string) => {
    setEditedContentRo(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [featureKey]: {
          ...prev[sectionId]?.[featureKey],
          [field]: value
        }
      }
    }));
  };

  const handleMediaUpload = async (sectionId: string, field: string, files: File[]) => {
    if (!files || files.length === 0) {
      return;
    }

    setUploadingMedia(prev => ({ ...prev, [`${sectionId}:${field}`]: true }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Not authenticated");
        return;
      }

      const uploadedFiles = [];
      
      // Upload files one by one since server expects single file
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(
          `${API_URL}/media/upload`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            body: formData,
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Upload failed');
        }

        const data = await response.json();
        uploadedFiles.push({
          id: data.id,
          url: data.url,
          filename: data.filename,
          type: data.type
        });
      }

      const currentMedia = editedContent[sectionId]?.[field] || [];
      updateSectionContent(sectionId, field, [...currentMedia, ...uploadedFiles]);
      toast.success(`Uploaded ${uploadedFiles.length} file(s)`);
    } catch (error) {
      toast.error('Failed to upload files');
    } finally {
      setUploadingMedia(prev => ({ ...prev, [`${sectionId}:${field}`]: false }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Not authenticated");
        return;
      }

      let savedCount = 0;
      let failedCount = 0;

      // Save all sections with both language versions
      for (const section of sections) {
        const contentEnToSave = editedContent[section.id];
        const contentRoToSave = editedContentRo[section.id];
        
        let saved = false;
        
        // Try Edge Function first (skip if known to be down)
        if (!isEdgeFunctionDown()) {
          try {
            const response = await fetch(
              `${API_URL}/pages/${pageId}/sections/${section.sectionName}`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  content: contentEnToSave,
                  content_ro: contentRoToSave
                }),
              }
            );

            if (response.ok) {
              saved = true;
              setEdgeFunctionStatus(true);
            } else {
              setEdgeFunctionStatus(false);
            }
          } catch (fetchErr) {
            setEdgeFunctionStatus(false);
          }
        }
        
        // Fallback: Direct DB write
        if (!saved) {
          try {
            const sectionKey = `section:${pageId}:${section.sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
            const sectionData = {
              id: section.id,
              pageId: pageId,
              sectionName: section.sectionName,
              content: contentEnToSave,
              content_en: contentEnToSave,
              content_ro: contentRoToSave,
            };
            const success = await kvSet(sectionKey, sectionData);
            if (success) {
              saved = true;
              console.log('✅ Saved via direct DB:', section.sectionName);
            }
          } catch (dbErr) {
            console.error('❌ Direct DB save failed for', section.sectionName, dbErr);
          }
        }
        
        if (saved) {
          savedCount++;
        } else {
          failedCount++;
        }
      }

      // Update content version to invalidate caches
      if (savedCount > 0) {
        await kvSet("content:version", Date.now().toString());
      }

      if (failedCount === 0) {
        toast.success("All changes saved successfully!");
      } else if (savedCount > 0) {
        toast.warning(`Saved ${savedCount} sections, ${failedCount} failed`);
      } else {
        toast.error("Failed to save changes");
      }
    } catch (err) {
      console.error('❌ Save error:', err);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const renderSectionFields = (section: Section) => {
    const content = editedContent[section.id] || {};
    const contentRo = editedContentRo[section.id] || {};

    // FAQ Page Editor
    if (section.sectionName === "FAQ Section" || pageId === "faq") {
      return (
        <FAQEditor
          content={content}
          contentRo={contentRo}
          onContentChange={(field, value) => updateSectionContent(section.id, field, value)}
          onContentRoChange={(field, value) => updateSectionContentRo(section.id, field, value)}
        />
      );
    }

    // Terms Page Editor
    if (section.sectionName === "Terms Section" || pageId === "terms") {
      return (
        <TermsEditor
          content={content}
          contentRo={contentRo}
          onContentChange={(field, value) => updateSectionContent(section.id, field, value)}
          onContentRoChange={(field, value) => updateSectionContentRo(section.id, field, value)}
        />
      );
    }

    // Privacy Page Editor
    if (section.sectionName === "Privacy Section" || pageId === "privacy") {
      return (
        <PrivacyEditor
          content={content}
          contentRo={contentRo}
          onContentChange={(field, value) => updateSectionContent(section.id, field, value)}
          onContentRoChange={(field, value) => updateSectionContentRo(section.id, field, value)}
        />
      );
    }

    // About Page Editor
    if (section.sectionName === "About Section" || pageId === "about") {
      // Create a mapping of field names to uploading state with section ID prefix
      const sectionUploadingMedia: Record<string, boolean> = {};
      Object.keys(uploadingMedia).forEach(key => {
        if (key.startsWith(`${section.id}:`)) {
          const fieldName = key.substring(section.id.length + 1);
          sectionUploadingMedia[fieldName] = uploadingMedia[key];
        }
      });
      
      return (
        <AboutEditor
          content={content}
          contentRo={contentRo}
          onContentChange={(field, value) => updateSectionContent(section.id, field, value)}
          onContentRoChange={(field, value) => updateSectionContentRo(section.id, field, value)}
          onMediaUpload={(field, files) => handleMediaUpload(section.id, field, files)}
          uploadingMedia={sectionUploadingMedia}
        />
      );
    }

    // Hero Section
    if (section.sectionName === "Hero Section") {
      return (
        <>
          <BilingualField
            label="Main Heading"
            valueEn={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChangeEn={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Subheading"
            valueEn={content.subheading || ""}
            valueRo={contentRo.subheading || ""}
            onChangeEn={(val) => updateSectionContent(section.id, "subheading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "subheading", val)}
          />
          <SimpleGallery
            label="Hero Images & Videos"
            value={content.media || []}
            onChange={(media) => updateSectionContent(section.id, "media", media)}
          />
        </>
      );
    }

    // Models Section
    if (section.sectionName === "Models Section") {
      return (
        <>
          {/* Model 1 */}
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Model 1 - Black Star</h3>
            <BilingualField
              label="Name"
              valueEn={content.model1?.name || ""}
              valueRo={contentRo.model1?.name || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model1", "name", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model1", "name", val)}
            />
            <div className="space-y-2">
              <Label>Base Structure Price (VAT included)</Label>
              <Input
                value={content.model1?.baseStructurePriceVat || ""}
                onChange={(e) => updateNestedContent(section.id, "model1", "baseStructurePriceVat", e.target.value)}
                placeholder="e.g. €20,000"
              />
            </div>
            <BilingualField
              label="Size"
              valueEn={content.model1?.size || ""}
              valueRo={contentRo.model1?.size || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model1", "size", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model1", "size", val)}
            />
            <BilingualField
              label="Dimensions"
              valueEn={content.model1?.dimensions || ""}
              valueRo={contentRo.model1?.dimensions || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model1", "dimensions", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model1", "dimensions", val)}
            />
            <BilingualField
              label="Description"
              multiline
              rows={3}
              valueEn={content.model1?.description || ""}
              valueRo={contentRo.model1?.description || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model1", "description", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model1", "description", val)}
            />
            <BilingualField
              label="Button Text"
              valueEn={content.model1?.buttonText || "Discover"}
              valueRo={contentRo.model1?.buttonText || "Vezi mai mult"}
              onChangeEn={(val) => updateNestedContent(section.id, "model1", "buttonText", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model1", "buttonText", val)}
              placeholder="Discover"
            />
            <SimpleGallery
              label="Model 1 Image"
              value={content.model1?.images || []}
              onChange={(images) => updateNestedContent(section.id, "model1", "images", images)}
              maxItems={1}
            />
          </div>

          {/* Model 2 */}
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Model 2 - Bunkie</h3>
            <BilingualField
              label="Name"
              valueEn={content.model2?.name || ""}
              valueRo={contentRo.model2?.name || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model2", "name", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model2", "name", val)}
            />
            <div className="space-y-2">
              <Label>Base Structure Price (VAT included)</Label>
              <Input
                value={content.model2?.baseStructurePriceVat || ""}
                onChange={(e) => updateNestedContent(section.id, "model2", "baseStructurePriceVat", e.target.value)}
                placeholder="e.g. €14,520"
              />
            </div>
            <BilingualField
              label="Size"
              valueEn={content.model2?.size || ""}
              valueRo={contentRo.model2?.size || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model2", "size", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model2", "size", val)}
            />
            <BilingualField
              label="Dimensions"
              valueEn={content.model2?.dimensions || ""}
              valueRo={contentRo.model2?.dimensions || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model2", "dimensions", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model2", "dimensions", val)}
            />
            <BilingualField
              label="Description"
              multiline
              rows={3}
              valueEn={content.model2?.description || ""}
              valueRo={contentRo.model2?.description || ""}
              onChangeEn={(val) => updateNestedContent(section.id, "model2", "description", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model2", "description", val)}
            />
            <BilingualField
              label="Button Text"
              valueEn={content.model2?.buttonText || "Discover"}
              valueRo={contentRo.model2?.buttonText || "Vezi mai mult"}
              onChangeEn={(val) => updateNestedContent(section.id, "model2", "buttonText", val)}
              onChangeRo={(val) => updateNestedContentRo(section.id, "model2", "buttonText", val)}
              placeholder="Discover"
            />
            <SimpleGallery
              label="Model 2 Image"
              value={content.model2?.images || []}
              onChange={(images) => updateNestedContent(section.id, "model2", "images", images)}
              maxItems={1}
            />
          </div>
        </>
      );
    }

    // Move In 8 Weeks Section
    if (section.sectionName === "Move In 8 Weeks Section") {
      return (
        <>
          <BilingualField
            label="Heading"
            value={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChange={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Description"
            textArea
            rows={3}
            value={content.description || ""}
            valueRo={contentRo.description || ""}
            onChange={(val) => updateSectionContent(section.id, "description", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "description", val)}
          />
          <SimpleGallery
            label="Section Image"
            value={content.image || []}
            onChange={(images) => updateSectionContent(section.id, "image", images)}
            maxItems={1}
          />
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Timeline Steps</h3>
            <BilingualField
              label="Step 1 Title"
              value={content.step1Title || ""}
              valueRo={contentRo.step1Title || ""}
              onChange={(val) => updateSectionContent(section.id, "step1Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "step1Title", val)}
            />
            <BilingualField
              label="Step 1 Description"
              value={content.step1Description || ""}
              valueRo={contentRo.step1Description || ""}
              onChange={(val) => updateSectionContent(section.id, "step1Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "step1Description", val)}
            />
            <BilingualField
              label="Step 2 Title"
              value={content.step2Title || ""}
              valueRo={contentRo.step2Title || ""}
              onChange={(val) => updateSectionContent(section.id, "step2Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "step2Title", val)}
            />
            <BilingualField
              label="Step 2 Description"
              value={content.timelineStep2Description || ""}
              valueRo={contentRo.timelineStep2Description || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep2Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep2Description", val)}
            />
            <BilingualField
              label="Step 3 Title"
              value={content.step3Title || ""}
              valueRo={contentRo.step3Title || ""}
              onChange={(val) => updateSectionContent(section.id, "step3Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "step3Title", val)}
            />
            <BilingualField
              label="Step 3 Description"
              value={content.step3Description || ""}
              valueRo={contentRo.step3Description || ""}
              onChange={(val) => updateSectionContent(section.id, "step3Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "step3Description", val)}
            />
          </div>
        </>
      );
    }

    // Feature Sections (Radical Efficiency, Metal Structure)
    if (
      section.sectionName === "Radical Efficiency Section" ||
      section.sectionName === "Metal Structure Section"
    ) {
      return (
        <>
          <BilingualField
            label="Heading"
            textArea
            rows={2}
            value={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChange={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Description"
            textArea
            rows={3}
            value={content.description || ""}
            valueRo={contentRo.description || ""}
            onChange={(val) => updateSectionContent(section.id, "description", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "description", val)}
          />
          <SimpleGallery
            label="Section Image"
            value={content.image || []}
            onChange={(images) => updateSectionContent(section.id, "image", images)}
            maxItems={1}
          />
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Features</h3>
            {["feature1", "feature2", "feature3"].map((featureKey, idx) => (
              <div key={featureKey} className="space-y-2 pb-4 border-b border-gray-700 last:border-0">
                <BilingualField
                  label={`Feature ${idx + 1} Title`}
                  value={content[featureKey]?.title || ""}
                  valueRo={contentRo[featureKey]?.title || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "title", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "title", val)}
                />
                <BilingualField
                  label={`Feature ${idx + 1} Description`}
                  textArea
                  rows={2}
                  value={content[featureKey]?.description || ""}
                  valueRo={contentRo[featureKey]?.description || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "description", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "description", val)}
                />
              </div>
            ))}
          </div>
        </>
      );
    }

    // Image+Text Sections (Clean Modern Perfect, Secure & Intelligent)
    if (
      section.sectionName === "Clean Modern Perfect Section" ||
      section.sectionName === "Secure & Intelligent Section"
    ) {
      return (
        <>
          <BilingualField
            label="Heading"
            textArea
            rows={2}
            value={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChange={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Description"
            textArea
            rows={3}
            value={content.description || ""}
            valueRo={contentRo.description || ""}
            onChange={(val) => updateSectionContent(section.id, "description", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "description", val)}
          />
          <SimpleGallery
            label="Background Image"
            value={content.image || []}
            onChange={(images) => updateSectionContent(section.id, "image", images)}
            maxItems={1}
          />
        </>
      );
    }

    // Image Only Sections with Features (Air Quality, Sound Insulation)
    if (
      section.sectionName === "Air Quality Section" ||
      section.sectionName === "Sound Insulation Section"
    ) {
      return (
        <>
          <SimpleGallery
            label="Section Image"
            value={content.image || []}
            onChange={(images) => updateSectionContent(section.id, "image", images)}
            maxItems={1}
          />
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Features</h3>
            {['feature1', 'feature2', 'feature3'].map((featureKey, idx) => (
              <div key={featureKey} className="space-y-4">
                <BilingualField
                  label={`Feature ${idx + 1} Title`}
                  value={content[featureKey]?.title || ""}
                  valueRo={contentRo[featureKey]?.title || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "title", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "title", val)}
                />
                <BilingualField
                  label={`Feature ${idx + 1} Description`}
                  textArea
                  rows={2}
                  value={content[featureKey]?.description || ""}
                  valueRo={contentRo[featureKey]?.description || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "description", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "description", val)}
                />
              </div>
            ))}
          </div>
        </>
      );
    }

    // Architecture Section
    if (section.sectionName === "Architecture Section") {
      return (
        <>
          <BilingualField
            label="Heading"
            value={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChange={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Description"
            textArea
            rows={3}
            value={content.description || ""}
            valueRo={contentRo.description || ""}
            onChange={(val) => updateSectionContent(section.id, "description", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "description", val)}
          />
          <SimpleGallery
            label="Image 1"
            value={content.image1 || []}
            onChange={(images) => updateSectionContent(section.id, "image1", images)}
            maxItems={1}
          />
          <SimpleGallery
            label="Image 2"
            value={content.image2 || []}
            onChange={(images) => updateSectionContent(section.id, "image2", images)}
            maxItems={1}
          />
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Features</h3>
            {['feature1', 'feature2', 'feature3'].map((featureKey, idx) => (
              <div key={featureKey} className="space-y-4">
                <BilingualField
                  label={`Feature ${idx + 1} Title`}
                  value={content[featureKey]?.title || ""}
                  valueRo={contentRo[featureKey]?.title || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "title", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "title", val)}
                />
                <BilingualField
                  label={`Feature ${idx + 1} Description`}
                  textArea
                  rows={2}
                  value={content[featureKey]?.description || ""}
                  valueRo={contentRo[featureKey]?.description || ""}
                  onChange={(val) => updateFeatureContent(section.id, featureKey, "description", val)}
                  onChangeRo={(val) => updateFeatureContentRo(section.id, featureKey, "description", val)}
                />
              </div>
            ))}
          </div>
        </>
      );
    }

    // Discover Section
    if (section.sectionName === "Discover Section") {
      return (
        <>
          <BilingualField
            label="Subheading (Small text above heading)"
            value={content.subheading || ""}
            valueRo={contentRo.subheading || ""}
            onChange={(val) => updateSectionContent(section.id, "subheading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "subheading", val)}
          />
          <BilingualField
            label="Main Heading"
            textArea
            rows={2}
            value={content.heading || ""}
            valueRo={contentRo.heading || ""}
            onChange={(val) => updateSectionContent(section.id, "heading", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "heading", val)}
          />
          <BilingualField
            label="Description"
            textArea
            rows={2}
            value={content.description || ""}
            valueRo={contentRo.description || ""}
            onChange={(val) => updateSectionContent(section.id, "description", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "description", val)}
          />
          <BilingualField
            label="Button Text"
            value={content.buttonText || ""}
            valueRo={contentRo.buttonText || ""}
            onChange={(val) => updateSectionContent(section.id, "buttonText", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "buttonText", val)}
          />
          <SimpleGallery
            label="Background Image"
            value={content.image || []}
            onChange={(images) => updateSectionContent(section.id, "image", images)}
            maxItems={1}
          />
        </>
      );
    }

    // Footer Section
    if (section.sectionName === "Footer Section") {
      return (
        <>
          <div className="space-y-2">
            <Label>Company Name (not translated)</Label>
            <Input
              value={content.companyName || ""}
              onChange={(e) => updateSectionContent(section.id, "companyName", e.target.value)}
            />
          </div>
          <BilingualField
            label="Tagline (Optional)"
            value={content.tagline || ""}
            valueRo={contentRo.tagline || ""}
            onChange={(val) => updateSectionContent(section.id, "tagline", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "tagline", val)}
            placeholder="Building sustainable modular homes for modern living"
          />
          
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Contact Information (not translated)</h3>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={content.email || ""}
                onChange={(e) => updateSectionContent(section.id, "email", e.target.value)}
                placeholder="hello@tinypods.ro"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                type="tel"
                value={content.phone || ""}
                onChange={(e) => updateSectionContent(section.id, "phone", e.target.value)}
                placeholder="+40 770 123 456"
              />
            </div>
            <BilingualField
              label="Address (Optional)"
              textArea
              rows={2}
              value={content.address || ""}
              valueRo={contentRo.address || ""}
              onChange={(val) => updateSectionContent(section.id, "address", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "address", val)}
              placeholder="123 Innovation Street, City, Country"
            />
          </div>

          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Legal & Copyright</h3>
            <div className="space-y-2">
              <Label>Legal Information (not translated)</Label>
              <Input
                value={content.legalInfo || ""}
                onChange={(e) => updateSectionContent(section.id, "legalInfo", e.target.value)}
                placeholder="TINYPODS S.R.L ; VAT50508421 ; (EUID): ROONRC.J2024019956002"
              />
            </div>
            <BilingualField
              label="Copyright Text"
              value={content.copyrightText || ""}
              valueRo={contentRo.copyrightText || ""}
              onChange={(val) => updateSectionContent(section.id, "copyrightText", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "copyrightText", val)}
              placeholder="© 2025 All rights reserved."
            />
            <div className="space-y-2">
              <Label>Terms & Conditions Link (not translated)</Label>
              <Input
                type="url"
                value={content.termsLink || ""}
                onChange={(e) => updateSectionContent(section.id, "termsLink", e.target.value)}
                placeholder="#terms or https://yoursite.com/terms"
              />
            </div>
            <div className="space-y-2">
              <Label>Privacy Policy Link (not translated)</Label>
              <Input
                type="url"
                value={content.privacyLink || ""}
                onChange={(e) => updateSectionContent(section.id, "privacyLink", e.target.value)}
                placeholder="#privacy or https://yoursite.com/privacy"
              />
            </div>
          </div>

          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Navigation Links (JSON - not translated)</h3>
            <p className="text-sm text-gray-400 mb-4">
              Edit navigation columns and links in JSON format below. Each column has a title and an array of links.
            </p>
            <div className="space-y-2">
              <Label>Navigation Columns (JSON)</Label>
              <Textarea
                value={JSON.stringify(content.navigationColumns || [], null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    updateSectionContent(section.id, "navigationColumns", parsed);
                  } catch (err) {
                    // Invalid JSON, don't update
                  }
                }}
                rows={20}
                className="font-mono text-xs"
                placeholder={`[\\n  {\\n    \"title\": \"Products\",\\n    \"links\": [\\n      { \"label\": \"Black Star\", \"url\": \"#blackstar\" },\\n      { \"label\": \"Bunky\", \"url\": \"#bunky\" }\\n    ]\\n  }\\n]`}
              />
              <p className="text-xs text-gray-500">
                Format: Array of objects with "title" and "links". Each link has "label" and "url".
              </p>
            </div>
          </div>
        </>
      );
    }

    // Model Details Section (for Black Star and Bunky detail pages)
    if (section.sectionName === "Model Details") {
      return (
        <>
          <BilingualField
            label="Model Name"
            value={content.name || ""}
            valueRo={contentRo.name || ""}
            onChange={(val) => updateSectionContent(section.id, "name", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "name", val)}
          />
          <div className="space-y-2">
            <Label>Base Structure Price (VAT included)</Label>
            <Input
              value={content.baseStructurePriceVat || ""}
              onChange={(e) => updateSectionContent(section.id, "baseStructurePriceVat", e.target.value)}
              placeholder="e.g. €20,000"
            />
          </div>
          <div className="space-y-2">
            <Label>Turnkey Price (VAT included)</Label>
            <Input
              value={content.turnkeyPriceVat || ""}
              onChange={(e) => updateSectionContent(section.id, "turnkeyPriceVat", e.target.value)}
              placeholder="e.g. €24,000"
            />
          </div>
          <BilingualField
            label="Specs"
            textArea
            rows={10}
            value={content.specs || ""}
            valueRo={contentRo.specs || ""}
            onChange={(val) => updateSectionContent(section.id, "specs", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "specs", val)}
          />
          <BilingualField
            label="Details"
            textArea
            rows={10}
            value={content.details || ""}
            valueRo={contentRo.details || ""}
            onChange={(val) => updateSectionContent(section.id, "details", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "details", val)}
          />
          <SimpleGallery
            label="Gallery Images"
            value={content.galleryImages || []}
            onChange={(images) => updateSectionContent(section.id, "galleryImages", images)}
          />
          <SimpleGallery
            label="Timeline Image"
            value={content.timelineImage || []}
            onChange={(images) => updateSectionContent(section.id, "timelineImage", images)}
            maxItems={1}
          />
          <BilingualField
            label="Base Structure Title"
            value={content.baseStructureTitle || ""}
            valueRo={contentRo.baseStructureTitle || ""}
            onChange={(val) => updateSectionContent(section.id, "baseStructureTitle", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "baseStructureTitle", val)}
          />
          <div className="space-y-2">
            <Label>Base Structure Items (JSON Array)</Label>
            <Textarea
              value={JSON.stringify(content.baseStructureItems || [], null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  updateSectionContent(section.id, "baseStructureItems", parsed);
                } catch (err) {
                  // Invalid JSON, don't update
                }
              }}
              rows={6}
              className="font-mono text-xs"
            />
          </div>
          <BilingualField
            label="Turnkey Title"
            value={content.turnkeyTitle || ""}
            valueRo={contentRo.turnkeyTitle || ""}
            onChange={(val) => updateSectionContent(section.id, "turnkeyTitle", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "turnkeyTitle", val)}
          />
          <div className="space-y-2">
            <Label>Turnkey Items (JSON Array)</Label>
            <Textarea
              value={JSON.stringify(content.turnkeyItems || [], null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  updateSectionContent(section.id, "turnkeyItems", parsed);
                } catch (err) {
                  // Invalid JSON, don't update
                }
              }}
              rows={8}
              className="font-mono text-xs"
            />
          </div>
          <BilingualField
            label="Ask for Info Button"
            value={content.askForInfoButton || ""}
            valueRo={contentRo.askForInfoButton || ""}
            onChange={(val) => updateSectionContent(section.id, "askForInfoButton", val)}
            onChangeRo={(val) => updateSectionContentRo(section.id, "askForInfoButton", val)}
          />
          <div className="border border-gray-700 rounded-lg p-4 space-y-4">
            <h3 className="font-bold text-white">Timeline Steps</h3>
            <BilingualField
              label="Step 1 Title"
              value={content.timelineStep1Title || ""}
              valueRo={contentRo.timelineStep1Title || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep1Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep1Title", val)}
            />
            <BilingualField
              label="Step 1 Description"
              value={content.timelineStep1Description || ""}
              valueRo={contentRo.timelineStep1Description || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep1Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep1Description", val)}
            />
            <BilingualField
              label="Step 2 Title"
              value={content.timelineStep2Title || ""}
              valueRo={contentRo.timelineStep2Title || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep2Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep2Title", val)}
            />
            <BilingualField
              label="Step 2 Description"
              value={content.timelineStep2Description || ""}
              valueRo={contentRo.timelineStep2Description || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep2Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep2Description", val)}
            />
            <BilingualField
              label="Step 3 Title"
              value={content.timelineStep3Title || ""}
              valueRo={contentRo.timelineStep3Title || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep3Title", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep3Title", val)}
            />
            <BilingualField
              label="Step 3 Description"
              value={content.timelineStep3Description || ""}
              valueRo={contentRo.timelineStep3Description || ""}
              onChange={(val) => updateSectionContent(section.id, "timelineStep3Description", val)}
              onChangeRo={(val) => updateSectionContentRo(section.id, "timelineStep3Description", val)}
            />
          </div>
        </>
      );
    }

    // Default: render all fields as simple inputs
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-500">
          No custom editor defined for this section. Raw content editor:
        </p>
        {Object.keys(content).map((key) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={`${section.id}-${key}`}>{key}</Label>
            <Textarea
              id={`${section.id}-${key}`}
              value={typeof content[key] === 'object' ? JSON.stringify(content[key], null, 2) : content[key]}
              onChange={(e) => {
                try {
                  const value = e.target.value;
                  const parsed = value.startsWith('{') || value.startsWith('[') 
                    ? JSON.parse(value) 
                    : value;
                  updateSectionContent(section.id, key, parsed);
                } catch {
                  updateSectionContent(section.id, key, e.target.value);
                }
              }}
              rows={5}
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#060606] text-white">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-[#060606] border-b border-gray-800">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 px-4 sm:px-6 py-4">
          <Button variant="outline" onClick={onBack} className="w-full sm:w-auto">
            ← Back to Dashboard
          </Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button onClick={handleSave} disabled={saving} className="flex-1 sm:flex-none">
              {saving ? "Saving..." : <><span className="hidden sm:inline">Save All Changes</span><span className="sm:hidden">Save</span></>}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-[24px] sm:text-[28px] md:text-[32px] mb-4 break-words">{pageTitle}</h1>
          
          {/* Language Info Banner */}
          <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-4 flex items-start gap-3">
            <Languages className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-blue-300 mb-1">Side-by-Side Bilingual Editor (EN/RO)</h3>
              <p className="text-xs text-gray-300">
                All text fields show <strong>English</strong> and <strong>Romanian</strong> versions side-by-side with auto-translate buttons. 
                Images are uploaded once and shared between both languages. If Romanian content is not provided, English will be used as fallback on the live website.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {sections.map((section) => (
            <div
              key={section.id}
              className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-4 sm:p-6"
            >
              <h2 className="text-[18px] sm:text-[20px] md:text-[24px] mb-6 break-words">{section.sectionName}</h2>
              <div className="space-y-6">
                {renderSectionFields(section)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
import { useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { BilingualField } from "../BilingualField";

interface ContentSection {
  title: string;
  content: string;
}

interface PrivacyEditorProps {
  content: any;
  contentRo: any;
  onContentChange: (field: string, value: any) => void;
  onContentRoChange: (field: string, value: any) => void;
}

export function PrivacyEditor({ content, contentRo, onContentChange, onContentRoChange }: PrivacyEditorProps) {
  const sections = content?.sections || [];
  const sectionsRo = contentRo?.sections || [];

  const addSection = () => {
    const newSection = { title: "", content: "" };
    onContentChange('sections', [...sections, newSection]);
    onContentRoChange('sections', [...sectionsRo, newSection]);
  };

  const removeSection = (index: number) => {
    onContentChange('sections', sections.filter((_: any, i: number) => i !== index));
    onContentRoChange('sections', sectionsRo.filter((_: any, i: number) => i !== index));
  };

  const updateSection = (index: number, field: 'title' | 'content', value: string, lang: 'en' | 'ro') => {
    if (lang === 'en') {
      const updated = [...sections];
      updated[index] = { ...updated[index], [field]: value };
      onContentChange('sections', updated);
    } else {
      const updated = [...sectionsRo];
      updated[index] = { ...updated[index], [field]: value };
      onContentRoChange('sections', updated);
    }
  };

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
            onChangeEn={(value) => onContentChange('title', value)}
            onChangeRo={(value) => onContentRoChange('title', value)}
          />
          <div>
            <label className="block text-xs text-white/60 uppercase tracking-wider mb-2">Last Updated</label>
            <input
              type="text"
              value={content?.lastUpdated || ""}
              onChange={(e) => onContentChange('lastUpdated', e.target.value)}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder="e.g., December 2024"
            />
          </div>
          <BilingualField
            label="Introduction Text"
            valueEn={content?.intro || ""}
            valueRo={contentRo?.intro || ""}
            onChangeEn={(value) => onContentChange('intro', value)}
            onChangeRo={(value) => onContentRoChange('intro', value)}
            multiline
            rows={6}
          />
        </div>
      </div>

      {/* Content Sections */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Content Sections</h3>
          </div>
          <Button 
            onClick={addSection} 
            size="sm"
            className="bg-[#4f46e5] hover:bg-[#4338ca] text-white"
          >
            <Plus className="size-4 mr-2" />
            Add Section
          </Button>
        </div>

        <div className="space-y-4">
          {sections.map((section: ContentSection, index: number) => (
            <div key={index} className="bg-[#1a1f2e] border border-[#2a3142] rounded-lg p-4">
              <div className="flex items-start gap-3">
                <GripVertical className="size-5 text-[#666666] mt-2 cursor-move flex-shrink-0" />
                <div className="flex-1 space-y-4">
                  <BilingualField
                    label={`Section Title ${index + 1}`}
                    valueEn={sections[index]?.title || ""}
                    valueRo={sectionsRo[index]?.title || ""}
                    onChangeEn={(value) => updateSection(index, 'title', value, 'en')}
                    onChangeRo={(value) => updateSection(index, 'title', value, 'ro')}
                  />
                  <BilingualField
                    label={`Section Content ${index + 1}`}
                    valueEn={sections[index]?.content || ""}
                    valueRo={sectionsRo[index]?.content || ""}
                    onChangeEn={(value) => updateSection(index, 'content', value, 'en')}
                    onChangeRo={(value) => updateSection(index, 'content', value, 'ro')}
                    multiline
                    rows={6}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSection(index)}
                  className="text-red-400 hover:text-red-300 hover:bg-red-950/30 flex-shrink-0"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}

          {sections.length === 0 && (
            <div className="text-center py-16 border-2 border-dashed border-[#2a3142] rounded-lg">
              <div className="text-[#888888] mb-2">No sections yet</div>
              <div className="text-[#666666] text-sm">Click "Add Section" to create your first content section</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
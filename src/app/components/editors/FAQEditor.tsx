import { useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { BilingualField } from "../BilingualField";

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQEditorProps {
  content: any;
  contentRo: any;
  onContentChange: (field: string, value: any) => void;
  onContentRoChange: (field: string, value: any) => void;
}

export function FAQEditor({ content, contentRo, onContentChange, onContentRoChange }: FAQEditorProps) {
  const faqs = content?.faqs || [];
  const faqsRo = contentRo?.faqs || [];

  const addFAQ = () => {
    const newFAQ = { question: "", answer: "" };
    onContentChange('faqs', [...faqs, newFAQ]);
    onContentRoChange('faqs', [...faqsRo, newFAQ]);
  };

  const removeFAQ = (index: number) => {
    onContentChange('faqs', faqs.filter((_: any, i: number) => i !== index));
    onContentRoChange('faqs', faqsRo.filter((_: any, i: number) => i !== index));
  };

  const updateFAQ = (index: number, field: 'question' | 'answer', value: string, lang: 'en' | 'ro') => {
    if (lang === 'en') {
      const updated = [...faqs];
      updated[index] = { ...updated[index], [field]: value };
      onContentChange('faqs', updated);
    } else {
      const updated = [...faqsRo];
      updated[index] = { ...updated[index], [field]: value };
      onContentRoChange('faqs', updated);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Subtitle */}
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
          <BilingualField
            label="Subtitle"
            valueEn={content?.subtitle || ""}
            valueRo={contentRo?.subtitle || ""}
            onChangeEn={(value) => onContentChange('subtitle', value)}
            onChangeRo={(value) => onContentRoChange('subtitle', value)}
            multiline
          />
        </div>
      </div>

      {/* FAQ Items */}
      <div className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">FAQ Items</h3>
          </div>
          <Button 
            onClick={addFAQ} 
            size="sm"
            className="bg-[#4f46e5] hover:bg-[#4338ca] text-white"
          >
            <Plus className="size-4 mr-2" />
            Add FAQ
          </Button>
        </div>

        <div className="space-y-4">
          {faqs.map((faq: FAQItem, index: number) => (
            <div key={index} className="bg-[#1a1f2e] border border-[#2a3142] rounded-lg p-4">
              <div className="flex items-start gap-3">
                <GripVertical className="size-5 text-[#666666] mt-2 cursor-move flex-shrink-0" />
                <div className="flex-1 space-y-4">
                  <BilingualField
                    label={`Question ${index + 1}`}
                    valueEn={faqs[index]?.question || ""}
                    valueRo={faqsRo[index]?.question || ""}
                    onChangeEn={(value) => updateFAQ(index, 'question', value, 'en')}
                    onChangeRo={(value) => updateFAQ(index, 'question', value, 'ro')}
                  />
                  <BilingualField
                    label={`Answer ${index + 1}`}
                    valueEn={faqs[index]?.answer || ""}
                    valueRo={faqsRo[index]?.answer || ""}
                    onChangeEn={(value) => updateFAQ(index, 'answer', value, 'en')}
                    onChangeRo={(value) => updateFAQ(index, 'answer', value, 'ro')}
                    multiline
                    rows={4}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFAQ(index)}
                  className="text-red-400 hover:text-red-300 hover:bg-red-950/30 flex-shrink-0"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}

          {faqs.length === 0 && (
            <div className="text-center py-16 border-2 border-dashed border-[#2a3142] rounded-lg">
              <div className="text-[#888888] mb-2">No FAQ items yet</div>
              <div className="text-[#666666] text-sm">Click "Add FAQ" to create your first question</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
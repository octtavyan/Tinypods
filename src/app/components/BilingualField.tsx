import { useState } from "react";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Languages } from "lucide-react";
import { toast } from "sonner@2.0.3";

interface BilingualFieldProps {
  label: string;
  valueEn?: string;
  valueRo?: string;
  value?: string; // Deprecated, use valueEn
  onChangeEn?: (value: string) => void;
  onChangeRo?: (value: string) => void;
  onChange?: (value: string) => void; // Deprecated, use onChangeEn
  currentLanguage?: 'en' | 'ro';
  multiline?: boolean;
  textArea?: boolean; // Deprecated, use multiline
  rows?: number;
  placeholder?: string;
}

export function BilingualField({
  label,
  valueEn,
  valueRo,
  value, // Fallback to old prop
  onChangeEn,
  onChangeRo,
  onChange, // Fallback to old prop
  currentLanguage,
  multiline = false,
  textArea = false, // Fallback to old prop
  rows = 3,
  placeholder
}: BilingualFieldProps) {
  // Support both old and new prop names
  const enValue = valueEn ?? value ?? "";
  const roValue = valueRo ?? "";
  const handleEnChange = onChangeEn ?? onChange ?? (() => {});
  const handleRoChange = onChangeRo ?? (() => {});
  const isMultiline = multiline || textArea;
  const [translating, setTranslating] = useState(false);
  const InputComponent = isMultiline ? Textarea : Input;

  const handleAutoTranslate = async () => {
    if (!enValue || !enValue.trim()) {
      toast.error('Please enter English text first.');
      return;
    }

    setTranslating(true);
    try {
      // Simple placeholder - auto-translate functionality would need backend API
      toast.info('Auto-translate feature coming soon!');
      // For now, just copy the English text as a placeholder
      // handleRoChange(enValue);
    } catch (error) {
      toast.error('Translation failed. Please try again.');
    } finally {
      setTranslating(false);
    }
  };

  // If currentLanguage is specified, show only that language
  if (currentLanguage) {
    return (
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-white">
          <span className={`text-xs px-2 py-0.5 rounded text-white ${currentLanguage === 'en' ? 'bg-blue-600' : 'bg-green-600'}`}>
            {currentLanguage === 'en' ? 'EN' : 'RO'}
          </span>
          {label}
        </Label>
        <InputComponent
          value={currentLanguage === 'en' ? enValue : roValue}
          onChange={(e) => currentLanguage === 'en' ? handleEnChange(e.target.value) : handleRoChange(e.target.value)}
          rows={isMultiline ? rows : undefined}
          className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-500"
          placeholder={placeholder}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs text-white/60 uppercase tracking-wider">{label}</label>
      <div className="grid grid-cols-2 gap-4">
        {/* EN Field */}
        <div className="space-y-2">
          <div className="text-xs text-blue-400">EN</div>
          <InputComponent
            value={enValue}
            onChange={(e) => handleEnChange(e.target.value)}
            rows={isMultiline ? rows : undefined}
            className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors resize-none overflow-hidden"
            placeholder={placeholder}
            onInput={isMultiline ? (e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = target.scrollHeight + 'px';
            } : undefined}
            style={isMultiline ? { minHeight: `${rows * 24}px` } : undefined}
          />
        </div>
        {/* RO Field */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs text-green-400">RO</div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAutoTranslate}
              disabled={translating || !enValue}
              className="h-6 text-xs gap-1.5 border-blue-600/50 text-blue-400 hover:bg-blue-600 hover:text-white px-2 py-0"
            >
              <Languages className="w-3 h-3" />
              {translating ? "..." : "Auto-Translate"}
            </Button>
          </div>
          <InputComponent
            value={roValue}
            onChange={(e) => handleRoChange(e.target.value)}
            rows={isMultiline ? rows : undefined}
            className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors resize-none overflow-hidden"
            placeholder={placeholder || "Introduceți traducerea în română..."}
            onInput={isMultiline ? (e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = target.scrollHeight + 'px';
            } : undefined}
            style={isMultiline ? { minHeight: `${rows * 24}px` } : undefined}
          />
        </div>
      </div>
    </div>
  );
}
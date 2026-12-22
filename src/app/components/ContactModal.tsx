import { localize } from "../utils/siteLocale";
import { useState, useEffect, useRef } from "react";
import { X, Check, Home, Building2, Search, AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { AddonPicker } from "./editorial/AddonPicker";
import { summarizeAddons } from "../content/addons";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { toast } from "sonner@2.0.3";
import { sendConfigureRequest } from "../utils/send-email";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { countryName, COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";
import { useModelCatalog, findCatalogModel } from "../contexts/useModelCatalog";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedAddons?: string[];
  preselectedModel?: string; // 'Black Star' or 'Bunkie'
  preselectedConfig?: string; // 'base' or 'turnkey'
  allowedModelIds?: string[];
  imageOverrides?: Record<string, string>;
  promoName?: string;
}

export function ContactModal({ 
  isOpen, 
  onClose, 
  preselectedModel, 
  preselectedConfig,
  preselectedAddons,
  allowedModelIds,
  imageOverrides,
  promoName,
}: ContactModalProps) {
  const { language , locale} = useLanguage();
  const catalog = useModelCatalog();
  const models = (allowedModelIds?.length ? catalog.filter((m) => allowedModelIds.includes(m.id)) : catalog).map((m) => ({
    ...m,
    image: imageOverrides?.[m.id] || m.image,
  }));
  const preselectedId = findCatalogModel(models, preselectedModel)?.id || "";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(preselectedId);
  const [selectedConfig, setSelectedConfig] = useState<string>("turnkey");
  const [addons, setAddons] = useState<string[]>(preselectedAddons ?? []);
  useEffect(() => { if (isOpen) setAddons(preselectedAddons ?? []); }, [isOpen, preselectedAddons]);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(DEFAULT_COUNTRY_CODE);
  const [countrySearchQuery, setCountrySearchQuery] = useState<string>("");
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState<boolean>(false);
  
  // Validation errors state
  const [validationErrors, setValidationErrors] = useState({
    name: false,
    email: false,
    phone: false,
  });
  
  // Mobile collapsible sections state
  const [expandedBaseConfig, setExpandedBaseConfig] = useState(false);
  const [expandedTurnkeyConfig, setExpandedTurnkeyConfig] = useState(false);
  
  // Ref for configuration section to scroll to
  const configSectionRef = useRef<HTMLDivElement>(null);
  
  // Ref for contact information section to scroll to
  const contactSectionRef = useRef<HTMLDivElement>(null);
  
  // Scroll to configuration when model is selected
  useEffect(() => {
    if (selectedModel && configSectionRef.current) {
      configSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedModel]);
  
  // Scroll to contact information when configuration is selected
  useEffect(() => {
    if (selectedModel && contactSectionRef.current) {
      setTimeout(() => {
        contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300); // Small delay for better UX
    }
  }, [selectedModel]);

  // Reset search query when dropdown closes
  useEffect(() => {
    if (!isCountryDropdownOpen) {
      setCountrySearchQuery("");
    }
  }, [isCountryDropdownOpen]);

  // Keyboard search for country dropdown
  useEffect(() => {
    if (!isCountryDropdownOpen) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      // Only handle alphanumeric keys and spaces
      if (e.key.length === 1 && /[a-zA-Z0-9\s]/.test(e.key)) {
        setCountrySearchQuery(prev => prev + e.key.toLowerCase());
      } else if (e.key === 'Backspace') {
        setCountrySearchQuery(prev => prev.slice(0, -1));
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [isCountryDropdownOpen]);
  
  // Update selections when props change
  useEffect(() => {
    if (preselectedId) {
      setSelectedModel(preselectedId);
    }
    setSelectedConfig("turnkey"); // the only public configuration
  }, [preselectedId, preselectedConfig]);
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    type: "",
    message: "",
  });

  const selected = models.find((m) => m.id === selectedModel);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset validation errors
    setValidationErrors({
      name: false,
      email: false,
      phone: false,
    });
    
    // Validate required fields (only name, email, phone are mandatory now)
    const errors = {
      name: !formData.name,
      email: !formData.email,
      phone: !formData.phone,
    };
    
    if (errors.name || errors.email || errors.phone) {
      setValidationErrors(errors);
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setValidationErrors({ ...errors, email: true });
      return;
    }

    // Validate phone format based on selected country
    const selectedCountry = getCountryByCode(selectedCountryCode);
    const phoneDigits = formData.phone.replace(/\D/g, ''); // Remove all non-digit characters
    if (selectedCountry && phoneDigits.length !== selectedCountry.mobileDigits) {
      setValidationErrors({ ...errors, phone: true });
      return;
    }
    
    setIsSubmitting(true);

    try {
      // Only one public configuration exists (Turnkey). No price is repeated in the enquiry.
      const extras = summarizeAddons(addons, 'en');
      const modelInfo = selectedModel ? `Turnkey${extras ? ` + extras: ${extras}` : ''}` : '';

      // Combine country code and phone number
      const fullPhoneNumber = selectedCountry 
        ? `${selectedCountry.dialCode} ${formData.phone}` 
        : formData.phone;

      const result = await sendConfigureRequest({
        addons, language,
        name: formData.name,
        email: formData.email,
        phone: fullPhoneNumber,
        location: formData.location || 'Not specified',
        type: formData.type || 'Not specified',
        message: `${promoName ? `[Promo: ${promoName}] ` : ''}${formData.message || 'No message provided'}`,
        modelName: selected?.nameEn || 'Not specified',
        configuration: modelInfo || 'Not specified',
      });

      if (!result.success) {
        throw new Error("Failed to submit form");
      }

      toast.success(localize(locale, "Your request has been received.", "Cererea dumneavoastră a fost primită.")
      );
      
      // Reset form
      setAddons([]);
      setFormData({
        name: "",
        email: "",
        phone: "",
        location: "",
        type: "",
        message: "",
      });
      setSelectedModel(preselectedId);
      setSelectedConfig("turnkey");
      setValidationErrors({
        name: false,
        email: false,
        phone: false,
      });
      
      onClose();
    } catch (err) {
      toast.error(localize(locale, "Failed to send your request. Please try again.", "Eroare la trimiterea cererii. Încercați din nou.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-[10px] w-full max-w-[800px] max-h-[90vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Sticky Top */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h3 className="font-sans font-medium text-[22px] text-[#060606]">
            {localize(locale, 'Configure', 'Configurează')}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form - Scrollable Area */}
        <div className="overflow-y-auto flex-1">
          <div className="p-6 space-y-6">
            {/* Model Selection */}
            <div>
              <label className="block font-sans font-medium text-[16px] text-gray-900 mb-3">
                {localize(locale, 'Select Your Model', 'Selectează Modelul')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {models.map((model, i) => {
                  const active = selectedModel === model.id;
                  const Icon = i % 2 === 0 ? Building2 : Home;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setSelectedModel(model.id)}
                      className={`relative p-5 rounded-lg border-2 transition-all duration-200 text-left hover:shadow-lg ${
                        active ? 'border-[#FE4747] bg-[#FE4747]/5 shadow-md' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {active && (
                        <div className="absolute top-3 right-3 w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" strokeWidth={3} />
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${active ? 'bg-[#FE4747]' : 'bg-gray-100'}`}>
                          <Icon className={`w-6 h-6 ${active ? 'text-white' : 'text-gray-600'}`} />
                        </div>
                        <div className="flex-1">
                          <p className="font-sans font-medium text-[18px] text-gray-900">{model.name}</p>
                          <p className="text-sm text-gray-500 mt-1">{model.size}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedModel && (
              <AddonPicker value={addons} onChange={setAddons} className="mt-2" />
            )}

            {/* Divider */}
            <div className="border-t border-gray-200 my-6" />

            {/* Contact Information */}
            <div className="space-y-4" ref={contactSectionRef}>
              <h4 className="font-sans font-medium text-[16px] text-gray-900 mb-3">
                {localize(locale, 'Your Contact Information', 'Informațiile Tale de Contact')}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {localize(locale, 'Name', 'Nume')} *
                  </label>
                  <Input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full"
                    placeholder={localize(locale, 'Your full name', 'Numele complet')}
                    autoComplete="name"
                  />
                  {validationErrors.name && (
                    <p className="text-red-500 text-xs mt-1">
                      {localize(locale, 'Please enter your full name', 'Vă rugăm să introduceți numele complet')}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {localize(locale, 'Email', 'Email')} *
                  </label>
                  <Input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full"
                    placeholder={localize(locale, 'email@example.com', 'email@exemplu.ro')}
                    autoComplete="email"
                  />
                  {validationErrors.email && (
                    <p className="text-red-500 text-xs mt-1">
                      {localize(locale, 'Please enter a valid email', 'Vă rugăm să introduceți un email valid')}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {localize(locale, 'Phone', 'Telefon')} *
                  </label>
                  <div className="flex gap-2">
                    <Select
                      value={selectedCountryCode}
                      onValueChange={setSelectedCountryCode}
                      onOpenChange={setIsCountryDropdownOpen}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue>
                          {(() => {
                            const country = getCountryByCode(selectedCountryCode);
                            return country ? `${country.flag} ${country.dialCode}` : selectedCountryCode;
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {countrySearchQuery && (
                          <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-200 bg-gray-50">
                            {localize(locale, 'Searching for:', 'Căutare:')} <span className="font-medium text-gray-700">{countrySearchQuery}</span>
                          </div>
                        )}
                        {COUNTRY_PHONE_CODES.filter(country => 
                          country.name.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                          country.nameRo.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                          countryName(country,locale).toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                          country.dialCode.includes(countrySearchQuery)
                        ).map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            <span className="flex items-center gap-2">
                              <span>{country.flag}</span>
                              <span>{country.dialCode}</span>
                              <span className="text-xs text-gray-500">
                                {countryName(country,locale)}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => {
                        // Only allow digits and spaces
                        const value = e.target.value.replace(/[^\d\s]/g, '');
                        setFormData({ ...formData, phone: value });
                      }}
                      className="flex-1"
                      placeholder={(() => {
                        const country = getCountryByCode(selectedCountryCode);
                        if (country) {
                          const exampleDigits = '123 456 789'.substring(0, country.mobileDigits + Math.floor(country.mobileDigits / 3) - 1);
                          return exampleDigits;
                        }
                        return "123 456 789";
                      })()}
                      autoComplete="tel"
                    />
                  </div>
                  {validationErrors.phone && (
                    <p className="text-xs text-red-500 mt-1">
                      {localize(locale, 'Please enter a valid phone number', 'Vă rugăm introduceți un număr de telefon valid')}
                    </p>
                  )}
                  {(() => {
                    const country = getCountryByCode(selectedCountryCode);
                    if (country) {
                      return (
                        <p className="text-xs text-gray-500 mt-1">
                          {localize(locale, "{count} digits required", "{count} cifre necesare").replace("{count}", String(country.mobileDigits))}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {localize(locale, 'Location of Project', 'Locația Proiectului')}
                  </label>
                  <Input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full"
                    placeholder={localize(locale, 'City, Country', 'Oraș, Țară')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {localize(locale, 'Project Type', 'Tipul proiectului')}
                </label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={localize(locale, 'Select type', 'Selectați tipul')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="office">{localize(locale, 'Garden Office', 'Birou de grădină')}</SelectItem>
                    <SelectItem value="living">{localize(locale, 'Tiny Living', 'Tiny Living')}</SelectItem>
                    <SelectItem value="airbnb">{localize(locale, 'Air BnB', 'Air BnB')}</SelectItem>
                    <SelectItem value="other">{localize(locale, 'Other', 'Altele')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {localize(locale, 'Additional Message', 'Mesaj adițional')}
                </label>
                <Textarea
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full"
                  placeholder={localize(locale, 'Tell us more about your project...', 'Spuneți-ne mai multe despre proiectul dumneavoastră...')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons - Sticky Bottom */}
        <div className="p-6 border-t border-gray-200 flex-shrink-0 bg-white">
          <div className="flex flex-row gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting}
            >
              {localize(locale, 'Cancel', 'Anulează')}
            </Button>
            <Button
              onClick={handleFormSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-[#FE4747] hover:bg-[#FE4747]/90 text-white"
            >
              {isSubmitting 
                ? (localize(locale, 'Sending...', 'Se trimite...')) 
                : (localize(locale, 'Send Request', 'Trimite cererea'))
              }
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}


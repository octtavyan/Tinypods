import { useState, useEffect, useRef } from "react";
import { X, Check, Home, Building2, Search, AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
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
import { COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";
import { useModelPrices } from "../contexts/ModelPricesContext";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedModel?: string; // 'Black Star' or 'Bunkie'
  preselectedConfig?: string; // 'base' or 'turnkey'
}

export function ContactModal({ 
  isOpen, 
  onClose, 
  preselectedModel, 
  preselectedConfig,
}: ContactModalProps) {
  const { language } = useLanguage();
  const { prices } = useModelPrices(); // Single source of truth for all prices
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(preselectedModel || "");
  const [selectedConfig, setSelectedConfig] = useState<string>(preselectedConfig || "");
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
    if (selectedConfig && contactSectionRef.current) {
      setTimeout(() => {
        contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300); // Small delay for better UX
    }
  }, [selectedConfig]);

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
    if (preselectedModel) {
      setSelectedModel(preselectedModel);
    }
    if (preselectedConfig) {
      setSelectedConfig(preselectedConfig);
    }
  }, [preselectedModel, preselectedConfig]);
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    type: "",
    message: "",
  });

  // Model configurations with prices
  const models = {
    blackstar: {
      name: "Black Star",
      base: { price: "€16,529", priceVat: prices.blackStarBasePriceVat },
      turnkey: { price: "€24,793", priceVat: prices.blackStarTurnkeyPriceVat },
      size: "32 sqm",
      icon: Building2
    },
    bunky: {
      name: "Bunkie",
      base: { price: "€12,000", priceVat: prices.bunkyBasePriceVat },
      turnkey: { price: "€18,000", priceVat: prices.bunkyTurnkeyPriceVat },
      size: "18 sqm",
      icon: Home
    }
  };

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
      // Only include model/config in email if they are selected
      let modelInfo = '';
      if (selectedModel && selectedConfig) {
        const modelKey = selectedModel.toLowerCase().replace(' ', '') as 'blackstar' | 'bunky';
        const configType = selectedConfig as 'base' | 'turnkey';
        const selectedModelData = models[modelKey];
        const configPrice = selectedModelData[configType].priceVat;
        const configName = configType === 'base' 
          ? (language === 'en' ? 'Base Structure' : 'Structură de bază')
          : (language === 'en' ? 'Turnkey' : 'La cheie');
        modelInfo = `${configName} - ${configPrice} (VAT included)`;
      }

      // Combine country code and phone number
      const fullPhoneNumber = selectedCountry 
        ? `${selectedCountry.dialCode} ${formData.phone}` 
        : formData.phone;

      const result = await sendConfigureRequest({
        name: formData.name,
        email: formData.email,
        phone: fullPhoneNumber,
        location: formData.location || 'Not specified',
        type: formData.type || 'Not specified',
        message: formData.message || 'No message provided',
        modelName: selectedModel || 'Not specified',
        configuration: modelInfo || 'Not specified',
      });

      if (!result.success) {
        throw new Error("Failed to submit form");
      }

      toast.success(language === 'en' 
        ? "Your request has been sent!" 
        : "Cererea dumneavoastră a fost trimisă!"
      );
      
      // Reset form
      setFormData({
        name: "",
        email: "",
        phone: "",
        location: "",
        type: "",
        message: "",
      });
      setSelectedModel(preselectedModel || "");
      setSelectedConfig(preselectedConfig || "");
      setValidationErrors({
        name: false,
        email: false,
        phone: false,
      });
      
      onClose();
    } catch (err) {
      toast.error(language === 'en' 
        ? "Failed to send your request. Please try again." 
        : "Eroare la trimiterea cererii. Încercați din nou."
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
          <h3 className="font-['Poppins:Medium',sans-serif] text-[22px] text-[#060606]">
            {language === 'en' ? 'Configure' : 'Configurează'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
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
              <label className="block font-['Poppins:Medium',sans-serif] text-[16px] text-gray-900 mb-3">
                {language === 'en' ? 'Select Your Model' : 'Selectează Modelul'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Black Star */}
                <button
                  type="button"
                  onClick={() => setSelectedModel('Black Star')}
                  className={`relative p-5 rounded-lg border-2 transition-all duration-200 text-left hover:shadow-lg ${
                    selectedModel === 'Black Star'
                      ? 'border-[#FE4747] bg-[#FE4747]/5 shadow-md'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {selectedModel === 'Black Star' && (
                    <div className="absolute top-3 right-3 w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" strokeWidth={3} />
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${selectedModel === 'Black Star' ? 'bg-[#FE4747]' : 'bg-gray-100'}`}>
                      <Building2 className={`w-6 h-6 ${selectedModel === 'Black Star' ? 'text-white' : 'text-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-['Poppins:Medium',sans-serif] text-[18px] text-gray-900">
                        Black Star
                      </p>
                      <p className="text-sm text-gray-500 mt-1">32 sqm</p>
                    </div>
                  </div>
                </button>

                {/* Bunky */}
                <button
                  type="button"
                  onClick={() => setSelectedModel('Bunky')}
                  className={`relative p-5 rounded-lg border-2 transition-all duration-200 text-left hover:shadow-lg ${
                    selectedModel === 'Bunky'
                      ? 'border-[#FE4747] bg-[#FE4747]/5 shadow-md'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {selectedModel === 'Bunky' && (
                    <div className="absolute top-3 right-3 w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" strokeWidth={3} />
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${selectedModel === 'Bunky' ? 'bg-[#FE4747]' : 'bg-gray-100'}`}>
                      <Home className={`w-6 h-6 ${selectedModel === 'Bunky' ? 'text-white' : 'text-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-['Poppins:Medium',sans-serif] text-[18px] text-gray-900">
                        Bunkie
                      </p>
                      <p className="text-sm text-gray-500 mt-1">18 sqm</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Configuration Selection - MOBILE: Collapsible tiles, DESKTOP: Full tiles */}
            {selectedModel && (
              <div className="animate-in fade-in duration-300" ref={configSectionRef}>
                <label className="block font-['Poppins:Medium',sans-serif] text-[16px] text-gray-900 mb-3">
                  {language === 'en' ? 'Select Configuration' : 'Selectează Configurația'}
                </label>
                
                {/* MOBILE VERSION - Collapsible tiles */}
                <div className="md:hidden space-y-3">
                  {/* Base Structure - Mobile */}
                  <div className={`rounded-lg border-2 overflow-hidden transition-all duration-200 ${
                    selectedConfig === 'base'
                      ? 'border-[#FE4747] bg-[#FE4747]/5'
                      : 'border-gray-200'
                  }`}>
                    <button
                      type="button"
                      onClick={() => setSelectedConfig('base')}
                      className="w-full p-4 flex items-center justify-between bg-transparent text-left hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-['Poppins:Medium',sans-serif] text-[16px] text-gray-900 mb-1">
                          {language === 'en' ? 'Base Structure' : 'Structură de bază'}
                        </p>
                        <p className="font-['Poppins:SemiBold',sans-serif] text-[18px] text-[#060606]">
                          {selectedModel && models[selectedModel.toLowerCase().replace(' ', '') as 'blackstar' | 'bunky']?.base?.priceVat}
                          <span className="text-xs text-gray-500 font-normal ml-1">(VAT incl.)</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {selectedConfig === 'base' && (
                          <div className="w-5 h-5 bg-[#22c55e] rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </div>
                        )}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedBaseConfig(!expandedBaseConfig);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              setExpandedBaseConfig(!expandedBaseConfig);
                            }
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                        >
                          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedBaseConfig ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </button>
                    
                    {/* Expandable Details */}
                    {expandedBaseConfig && (
                      <div className="px-4 pb-4 bg-gray-50 border-t border-gray-200">
                        <ul className="text-sm text-gray-600 space-y-2 mt-3">
                          <li>• {language === 'en' ? 'Metal chassis & walls' : 'Șasiu metalic și pereți'}</li>
                          <li>• {language === 'en' ? 'Foam insulation' : 'Izolație cu spumă'}</li>
                          <li>• {language === 'en' ? 'Electrical & plumbing' : 'Electricitate și canalizare'}</li>
                          <li>• {language === 'en' ? 'Premium windows' : 'Ferestre premium'}</li>
                          <li>• {language === 'en' ? 'Terrace (optional, not included in price)' : 'Terasă (opțional, nu este inclusă în preț)'}</li>
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Turnkey - Mobile */}
                  <div className={`rounded-lg border-2 overflow-hidden transition-all duration-200 ${
                    selectedConfig === 'turnkey'
                      ? 'border-[#FE4747] bg-[#FE4747]/5'
                      : 'border-gray-200'
                  }`}>
                    <button
                      type="button"
                      onClick={() => setSelectedConfig('turnkey')}
                      className="w-full p-4 flex items-center justify-between bg-transparent text-left hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-['Poppins:Medium',sans-serif] text-[16px] text-gray-900">
                            {language === 'en' ? 'Turnkey' : 'La cheie'}
                          </p>
                          <span className="px-2 py-0.5 bg-[#22c55e] text-white text-xs rounded-full font-medium">
                            {language === 'en' ? 'Popular' : 'Popular'}
                          </span>
                        </div>
                        <p className="font-['Poppins:SemiBold',sans-serif] text-[18px] text-[#060606]">
                          {selectedModel && models[selectedModel.toLowerCase().replace(' ', '') as 'blackstar' | 'bunky']?.turnkey?.priceVat}
                          <span className="text-xs text-gray-500 font-normal ml-1">(VAT incl.)</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {selectedConfig === 'turnkey' && (
                          <div className="w-5 h-5 bg-[#22c55e] rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </div>
                        )}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedTurnkeyConfig(!expandedTurnkeyConfig);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              setExpandedTurnkeyConfig(!expandedTurnkeyConfig);
                            }
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                        >
                          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedTurnkeyConfig ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </button>
                    
                    {/* Expandable Details */}
                    {expandedTurnkeyConfig && (
                      <div className="px-4 pb-4 bg-gray-50 border-t border-gray-200">
                        <ul className="text-sm text-gray-600 space-y-2 mt-3">
                          <li>• {language === 'en' ? 'Everything in Base +' : 'Tot din Bază +'}</li>
                          <li>• {language === 'en' ? 'Fully equipped bathroom' : 'Baie complet echipată'}</li>
                          <li>• {language === 'en' ? 'AC/Boiler with WiFi' : 'AC/Boiler cu WiFi'}</li>
                          <li>• {language === 'en' ? 'Laminated floors and MDF walls' : 'Podele laminate și pereți MDF'}</li>
                          <li>• {language === 'en' ? 'Interior MDF doors' : 'Uși interioare MDF'}</li>
                          <li>• {language === 'en' ? 'Electrical sockets/plugs and lights' : 'Prize electrice și iluminat'}</li>
                          <li>• {language === 'en' ? 'Ventilation with heat recovery system' : 'Ventilație cu recuperare de căldură'}</li>
                          <li>• {language === 'en' ? 'Fully equipped kitchen (optional, not included in price)' : 'Bucătărie complet echipată (opțional, nu este inclusă în preț)'}</li>
                          <li>• {language === 'en' ? 'Terrace (optional, not included in price)' : 'Terasă (opțional, nu este inclusă în preț)'}</li>
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* DESKTOP VERSION - Side by side collapsible tiles */}
                <div className="hidden md:grid grid-cols-2 gap-6">
                  {/* Base Structure - Desktop */}
                  <div className={`rounded-lg border-2 overflow-hidden transition-all duration-200 ${
                    selectedConfig === 'base'
                      ? 'border-[#FE4747] bg-[#FE4747]/5'
                      : 'border-gray-200'
                  }`}>
                    <button
                      type="button"
                      onClick={() => setSelectedConfig('base')}
                      className="w-full p-6 flex items-start justify-between bg-transparent text-left hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-['Poppins:Medium',sans-serif] text-[18px] text-gray-900 mb-2">
                          {language === 'en' ? 'Base Structure' : 'Structură de bază'}
                        </p>
                        <p className="font-['Poppins:SemiBold',sans-serif] text-[20px] text-[#060606]">
                          {selectedModel && models[selectedModel.toLowerCase().replace(' ', '') as 'blackstar' | 'bunky']?.base?.priceVat}
                          <span className="text-sm text-gray-500 font-normal ml-1">(VAT incl.)</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {selectedConfig === 'base' && (
                          <div className="w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" strokeWidth={3} />
                          </div>
                        )}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedBaseConfig(!expandedBaseConfig);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              setExpandedBaseConfig(!expandedBaseConfig);
                            }
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                        >
                          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedBaseConfig ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </button>
                    
                    {/* Expandable Details */}
                    {expandedBaseConfig && (
                      <div className="px-6 pb-6 bg-gray-50 border-t border-gray-200">
                        <ul className="text-sm text-gray-600 space-y-2 mt-4">
                          <li>• {language === 'en' ? 'Metal chassis & walls' : 'Șasiu metalic și pereți'}</li>
                          <li>• {language === 'en' ? 'Foam insulation' : 'Izolație cu spumă'}</li>
                          <li>• {language === 'en' ? 'Electrical & plumbing' : 'Electricitate și canalizare'}</li>
                          <li>• {language === 'en' ? 'Premium windows' : 'Ferestre premium'}</li>
                          <li>• {language === 'en' ? 'Terrace (optional, not included in price)' : 'Terasă (opțional, nu este inclusă în preț)'}</li>
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Turnkey - Desktop */}
                  <div className={`rounded-lg border-2 overflow-hidden transition-all duration-200 ${
                    selectedConfig === 'turnkey'
                      ? 'border-[#FE4747] bg-[#FE4747]/5'
                      : 'border-gray-200'
                  }`}>
                    <button
                      type="button"
                      onClick={() => setSelectedConfig('turnkey')}
                      className="w-full p-6 flex items-start justify-between bg-transparent text-left hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-['Poppins:Medium',sans-serif] text-[18px] text-gray-900">
                            {language === 'en' ? 'Turnkey' : 'La cheie'}
                          </p>
                          <span className="px-2 py-0.5 bg-[#22c55e] text-white text-xs rounded-full font-medium">
                            {language === 'en' ? 'Popular' : 'Popular'}
                          </span>
                        </div>
                        <p className="font-['Poppins:SemiBold',sans-serif] text-[20px] text-[#060606]">
                          {selectedModel && models[selectedModel.toLowerCase().replace(' ', '') as 'blackstar' | 'bunky']?.turnkey?.priceVat}
                          <span className="text-sm text-gray-500 font-normal ml-1">(VAT incl.)</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {selectedConfig === 'turnkey' && (
                          <div className="w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" strokeWidth={3} />
                          </div>
                        )}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedTurnkeyConfig(!expandedTurnkeyConfig);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              setExpandedTurnkeyConfig(!expandedTurnkeyConfig);
                            }
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                        >
                          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedTurnkeyConfig ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </button>
                    
                    {/* Expandable Details */}
                    {expandedTurnkeyConfig && (
                      <div className="px-6 pb-6 bg-gray-50 border-t border-gray-200">
                        <ul className="text-sm text-gray-600 space-y-2 mt-4">
                          <li>• {language === 'en' ? 'Everything in Base +' : 'Tot din Bază +'}</li>
                          <li>• {language === 'en' ? 'Fully equipped bathroom' : 'Baie complet echipată'}</li>
                          <li>• {language === 'en' ? 'AC/Boiler with WiFi' : 'AC/Boiler cu WiFi'}</li>
                          <li>• {language === 'en' ? 'Laminated floors and MDF walls' : 'Podele laminate și pereți MDF'}</li>
                          <li>• {language === 'en' ? 'Interior MDF doors' : 'Uși interioare MDF'}</li>
                          <li>• {language === 'en' ? 'Electrical sockets/plugs and lights' : 'Prize electrice și iluminat'}</li>
                          <li>• {language === 'en' ? 'Ventilation with heat recovery system' : 'Ventilație cu recuperare de căldură'}</li>
                          <li>• {language === 'en' ? 'Fully equipped kitchen (optional, not included in price)' : 'Bucătărie complet echipată (opțional, nu este inclusă în preț)'}</li>
                          <li>• {language === 'en' ? 'Terrace (optional, not included in price)' : 'Terasă (opțional, nu este inclusă în preț)'}</li>
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="border-t border-gray-200 my-6" />

            {/* Contact Information */}
            <div className="space-y-4" ref={contactSectionRef}>
              <h4 className="font-['Poppins:Medium',sans-serif] text-[16px] text-gray-900 mb-3">
                {language === 'en' ? 'Your Contact Information' : 'Informațiile Tale de Contact'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {language === 'en' ? 'Name' : 'Nume'} *
                  </label>
                  <Input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full"
                    placeholder={language === 'en' ? 'Your full name' : 'Numele complet'}
                    autoComplete="name"
                  />
                  {validationErrors.name && (
                    <p className="text-red-500 text-xs mt-1">
                      {language === 'en' ? 'Please enter your full name' : 'Vă rugăm să introduceți numele complet'}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {language === 'en' ? 'Email' : 'Email'} *
                  </label>
                  <Input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full"
                    placeholder={language === 'en' ? 'email@example.com' : 'email@exemplu.ro'}
                    autoComplete="email"
                  />
                  {validationErrors.email && (
                    <p className="text-red-500 text-xs mt-1">
                      {language === 'en' ? 'Please enter a valid email' : 'Vă rugăm să introduceți un email valid'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {language === 'en' ? 'Phone' : 'Telefon'} *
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
                            {language === 'en' ? 'Searching for:' : 'Căutare:'} <span className="font-medium text-gray-700">{countrySearchQuery}</span>
                          </div>
                        )}
                        {COUNTRY_PHONE_CODES.filter(country => 
                          country.name.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                          country.nameRo.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                          country.dialCode.includes(countrySearchQuery)
                        ).map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            <span className="flex items-center gap-2">
                              <span>{country.flag}</span>
                              <span>{country.dialCode}</span>
                              <span className="text-xs text-gray-500">
                                {language === 'en' ? country.name : country.nameRo}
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
                      {language === 'en' ? 'Please enter a valid phone number' : 'Vă rugăm introduceți un număr de telefon valid'}
                    </p>
                  )}
                  {(() => {
                    const country = getCountryByCode(selectedCountryCode);
                    if (country) {
                      return (
                        <p className="text-xs text-gray-500 mt-1">
                          {language === 'en' 
                            ? `${country.mobileDigits} digits required` 
                            : `${country.mobileDigits} cifre necesare`}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {language === 'en' ? 'Location of Project' : 'Locația Proiectului'}
                  </label>
                  <Input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full"
                    placeholder={language === 'en' ? 'City, Country' : 'Oraș, Țară'}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {language === 'en' ? 'Project Type' : 'Tipul proiectului'}
                </label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={language === 'en' ? 'Select type' : 'Selectați tipul'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="office">{language === 'en' ? 'Garden Office' : 'Birou de grădină'}</SelectItem>
                    <SelectItem value="living">{language === 'en' ? 'Tiny Living' : 'Tiny Living'}</SelectItem>
                    <SelectItem value="airbnb">{language === 'en' ? 'Air BnB' : 'Air BnB'}</SelectItem>
                    <SelectItem value="other">{language === 'en' ? 'Other' : 'Altele'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {language === 'en' ? 'Additional Message' : 'Mesaj adițional'}
                </label>
                <Textarea
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full"
                  placeholder={language === 'en' ? 'Tell us more about your project...' : 'Spuneți-ne mai multe despre proiectul dumneavoastră...'}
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
              {language === 'en' ? 'Cancel' : 'Anulează'}
            </Button>
            <Button
              onClick={handleFormSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-[#FE4747] hover:bg-[#FE4747]/90 text-white"
            >
              {isSubmitting 
                ? (language === 'en' ? 'Sending...' : 'Se trimite...') 
                : (language === 'en' ? 'Send Request' : 'Trimite cererea')
              }
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
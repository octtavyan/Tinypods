import { useState, useEffect } from "react";
import { X, Check, ChevronRight, ChevronLeft, ArrowRight, Send } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { useSiteSettings } from "../contexts/SiteSettingsContext";
import { toast } from "sonner@2.0.3";
import { sendConfigureRequest } from "../utils/send-email";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { OptimizedImage } from "./OptimizedImage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";

interface ContactModalV2Props {
  isOpen: boolean;
  onClose: () => void;
  preselectedModel?: string;
  preselectedConfig?: string;
}

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

const t = (lang: string, en: string, ro: string) => (lang === "en" ? en : ro);

export function ContactModalV2({
  isOpen,
  onClose,
  preselectedModel,
  preselectedConfig,
}: ContactModalV2Props) {
  const { language } = useLanguage();
  const { settings } = useSiteSettings();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedModel, setSelectedModel] = useState(preselectedModel || "");
  const [selectedConfig, setSelectedConfig] = useState(preselectedConfig || "");
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = useState({ name: false, email: false, phone: false });
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(DEFAULT_COUNTRY_CODE);
  const [phoneError, setPhoneError] = useState<string>("");
  const [showAllTurnkey, setShowAllTurnkey] = useState(false);

  // Real-time phone validation
  useEffect(() => {
    const country = getCountryByCode(selectedCountryCode);
    if (!country || !formData.phone.trim()) {
      setPhoneError("");
      return;
    }
    const digits = formData.phone.replace(/\D/g, "");
    if (digits.length > 0 && digits.length !== country.mobileDigits) {
      setPhoneError(
        language === "en"
          ? `${country.name} requires exactly ${country.mobileDigits} digits (currently ${digits.length})`
          : `${country.nameRo} necesită exact ${country.mobileDigits} cifre (acum ${digits.length})`
      );
    } else {
      setPhoneError("");
    }
  }, [formData.phone, selectedCountryCode, language]);

  // Gallery images from CMS
  const [blackstarImage, setBlackstarImage] = useState<string>(defaultModel1Image);
  const [bunkyImage, setBunkyImage] = useState<string>(defaultModel2Image);

  // Resolve model card images:
  //   1. Admin-selected image from Site Settings (Forms section), if set
  //   2. First gallery image from the model's CMS section
  //   3. Bundled default asset
  useEffect(() => {
    const loadImages = async () => {
      // Black Star
      if (settings.formModelImageBlackStar) {
        setBlackstarImage(settings.formModelImageBlackStar);
      } else {
        try {
          const bsSection = await getSection("black-star-detail", "Model Details");
          const bsContent = getLocalizedContent(bsSection, language);
          const gallery = bsContent?.galleryImages || bsContent?.mainImage;
          if (gallery && gallery.length > 0) setBlackstarImage(gallery[0].url);
        } catch { /* use fallback */ }
      }
      // Bunkie
      if (settings.formModelImageBunky) {
        setBunkyImage(settings.formModelImageBunky);
      } else {
        try {
          const bkSection = await getSection("bunky-detail", "Model Details");
          const bkContent = getLocalizedContent(bkSection, language);
          const gallery = bkContent?.galleryImages || bkContent?.mainImage;
          if (gallery && gallery.length > 0) setBunkyImage(gallery[0].url);
        } catch { /* use fallback */ }
      }
    };
    if (isOpen) loadImages();
  }, [isOpen, language, settings.formModelImageBlackStar, settings.formModelImageBunky]);

  useEffect(() => {
    if (preselectedModel) setSelectedModel(preselectedModel);
    if (preselectedConfig) setSelectedConfig(preselectedConfig);
  }, [preselectedModel, preselectedConfig]);

  // If preselected model, skip to step 2
  useEffect(() => {
    if (isOpen && preselectedModel) {
      setStep(2);
    } else if (isOpen) {
      setStep(1);
    }
  }, [isOpen, preselectedModel]);

  const modelImage = selectedModel === "Black Star" ? blackstarImage : bunkyImage;
  const modelSize = selectedModel === "Black Star" ? "32 sqm" : "18 sqm";

  const baseItems = {
    en: ["Metal chassis & walls", "Foam insulation", "Electrical & plumbing", "Premium windows", "Terrace (optional)"],
    ro: ["Sasiu metalic si pereti", "Izolatie cu spuma", "Electricitate si canalizare", "Ferestre premium", "Terasa (optional)"],
  };
  const turnkeyItems = {
    en: ["Everything in Base +", "Fully equipped bathroom", "AC/Boiler with WiFi", "Laminated floors & MDF walls", "Interior MDF doors", "Electrical sockets & lights", "Ventilation with heat recovery", "Kitchen (optional)", "Terrace (optional)"],
    ro: ["Tot din Baza +", "Baie complet echipata", "AC/Boiler cu WiFi", "Podele laminate si pereti MDF", "Usi interioare MDF", "Prize electrice si iluminat", "Ventilatie cu recuperare de caldura", "Bucatarie (optional)", "Terasa (optional)"],
  };

  const handleSubmit = async () => {
    setErrors({ name: false, email: false, phone: false });
    const newErrors = {
      name: !formData.name.trim(),
      email: !formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email),
      phone: !formData.phone.trim(),
    };
    if (newErrors.name || newErrors.email || newErrors.phone || phoneError) {
      setErrors(newErrors);
      return;
    }

    // Additional phone digit validation on submit
    const country = getCountryByCode(selectedCountryCode);
    const phoneDigits = formData.phone.replace(/\D/g, "");
    if (country && phoneDigits.length !== country.mobileDigits) {
      setErrors({ ...newErrors, phone: true });
      return;
    }

    setIsSubmitting(true);
    try {
      const configName = selectedConfig === "base"
        ? t(language, "Base Structure", "Structura de baza")
        : t(language, "Turnkey", "La cheie");

      const fullPhone = country ? `${country.dialCode} ${formData.phone}` : formData.phone;

      const result = await sendConfigureRequest({
        name: formData.name,
        email: formData.email,
        phone: fullPhone,
        location: "Not specified",
        type: "Not specified",
        message: formData.message || "No message provided",
        modelName: selectedModel || "Not specified",
        configuration: configName || "Not specified",
      });

      if (!result.success) throw new Error("Failed");

      toast.success(t(language, "Your request has been sent!", "Cererea dumneavoastra a fost trimisa!"));
      setFormData({ name: "", email: "", phone: "", message: "" });
      setSelectedModel(preselectedModel || "");
      setSelectedConfig(preselectedConfig || "");
      setStep(1);
      onClose();
    } catch {
      toast.error(t(language, "Failed to send. Please try again.", "Eroare la trimitere. Incercati din nou."));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const stepLabels = [
    t(language, "Model", "Model"),
    t(language, "Configuration", "Configuratie"),
    t(language, "Contact", "Contact"),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-[860px] max-h-[95vh] sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-7 py-3 sm:py-5 border-b border-gray-100">
          <div>
            <h3 className="font-['Poppins:Medium',sans-serif] text-[18px] sm:text-[22px] text-gray-900">
              {t(language, "Configure your Tinypod", "Configureaza-ti tinypodul")}
            </h3>
            {/* Step indicator */}
            <div className="flex items-center gap-2 mt-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                    step > s ? "bg-[#22c55e] text-white" :
                    step === s ? "bg-[#060606] text-white" :
                    "bg-gray-200 text-gray-400"
                  }`}>
                    {step > s ? <Check className="w-3.5 h-3.5" /> : s}
                  </div>
                  <span className={`text-xs hidden sm:block ${step >= s ? "text-gray-700" : "text-gray-400"}`}>
                    {stepLabels[s - 1]}
                  </span>
                  {s < 3 && <ChevronRight className="w-3 h-3 text-gray-300 mx-1" />}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6">
          {/* Step 1 - Select Model */}
          {step === 1 && (
            <div className="space-y-3 sm:space-y-4">
              <p className="text-gray-500 text-sm sm:text-base">{t(language, "Choose your model", "Alege modelul tau")}</p>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  { name: "Black Star", img: blackstarImage, size: "32 sqm" },
                  { name: "Bunky", img: bunkyImage, size: "18 sqm" },
                ].map((model) => (
                  <button
                    key={model.name}
                    type="button"
                    onClick={() => setSelectedModel(model.name)}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all duration-200 hover:shadow-lg group ${
                      selectedModel === model.name
                        ? "border-[#060606] shadow-md"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`absolute top-2 right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                        selectedModel === model.name
                          ? "bg-[#16a34a]"
                          : "bg-white/90 border border-gray-200"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 ${
                          selectedModel === model.name ? "text-white" : "text-gray-300"
                        }`}
                        strokeWidth={3}
                      />
                    </div>
                    <div className="aspect-[4/3] sm:aspect-[4/3] overflow-hidden bg-gray-100">
                      <OptimizedImage
                        src={model.img}
                        alt={model.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2.5 sm:p-3 text-left">
                      <p className="font-['Poppins:Medium',sans-serif] text-[14px] sm:text-[16px] text-gray-900">{model.name === "Bunky" ? "Bunkie" : model.name}</p>
                      <p className="text-[11px] sm:text-xs text-gray-400">{model.size}</p>
                    </div>
                  </button>
                ))}
              </div>
              {!selectedModel && (
                <p className="text-center text-xs text-gray-400 pt-1">
                  {t(language, "Select one to proceed", "Selecteaza una pentru a continua")}
                </p>
              )}
            </div>
          )}

          {/* Step 2 - Configuration */}
          {step === 2 && (() => {
            const turnkeyList = language === "en" ? turnkeyItems.en : turnkeyItems.ro;
            const baseList = language === "en" ? baseItems.en : baseItems.ro;
            const visibleTurnkey = showAllTurnkey ? turnkeyList : turnkeyList.slice(0, baseList.length);
            const hasMoreTurnkey = turnkeyList.length > baseList.length;
            return (
            <div className="space-y-3 sm:space-y-4">
              {/* Model thumbnail */}
              <div className="flex items-center gap-3 p-2.5 sm:p-3 bg-gray-50 rounded-xl">
                <div className="w-14 h-10 sm:w-16 sm:h-12 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                  <OptimizedImage src={modelImage} alt={selectedModel} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm sm:text-base text-gray-900 font-['Poppins:Medium',sans-serif]">{selectedModel === "Bunky" ? "Bunkie" : selectedModel}</p>
                  <p className="text-xs text-gray-400">{modelSize}</p>
                </div>
              </div>

              <p className="text-gray-500 text-sm sm:text-base">{t(language, "Choose your configuration", "Alege configuratia")}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Base Structure */}
              <button
                type="button"
                onClick={() => setSelectedConfig("base")}
                className={`relative w-full text-left rounded-xl border-2 p-3 sm:p-4 transition-all duration-200 flex flex-col justify-start ${
                  selectedConfig === "base" ? "border-[#060606] bg-gray-50" : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div
                  className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                    selectedConfig === "base"
                      ? "bg-[#16a34a]"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  <Check
                    className={`w-3.5 h-3.5 ${selectedConfig === "base" ? "text-white" : "text-gray-300"}`}
                    strokeWidth={3}
                  />
                </div>
                <div className="mb-2 sm:mb-3 pr-8">
                  <p className="font-['Poppins:Medium',sans-serif] text-[14px] sm:text-[16px] text-gray-900">
                    {t(language, "Base Structure", "Structura de baza")}
                  </p>
                </div>
                <ul className="text-[11px] sm:text-xs text-gray-500 flex flex-col gap-y-1.5 leading-[1.4]">
                  {baseList.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-gray-300 mt-0.5">-</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </button>

              {/* Turnkey */}
              <button
                type="button"
                onClick={() => setSelectedConfig("turnkey")}
                className={`relative w-full text-left rounded-xl border-2 p-3 sm:p-4 transition-all duration-200 flex flex-col justify-start ${
                  selectedConfig === "turnkey" ? "border-[#060606] bg-gray-50" : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div
                  className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                    selectedConfig === "turnkey"
                      ? "bg-[#16a34a]"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  <Check
                    className={`w-3.5 h-3.5 ${selectedConfig === "turnkey" ? "text-white" : "text-gray-300"}`}
                    strokeWidth={3}
                  />
                </div>
                <div className="mb-2 sm:mb-3 pr-8">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-['Poppins:Medium',sans-serif] text-[14px] sm:text-[16px] text-gray-900">
                      {t(language, "Turnkey", "La cheie")}
                    </p>
                    <span className="px-2 py-0.5 bg-[#060606] text-white text-[10px] rounded-full">
                      {t(language, "Popular", "Popular")}
                    </span>
                  </div>
                </div>
                <ul className="text-[11px] sm:text-xs text-gray-500 flex flex-col gap-y-1.5 leading-[1.4]">
                  {/* Mobile: respect showAllTurnkey; Desktop: always show all */}
                  <span className="contents sm:hidden">
                    {visibleTurnkey.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-gray-300 mt-0.5">-</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </span>
                  <span className="hidden sm:contents">
                    {turnkeyList.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-gray-300 mt-0.5">-</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </span>
                </ul>
                {hasMoreTurnkey && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAllTurnkey((v) => !v);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        setShowAllTurnkey((v) => !v);
                      }
                    }}
                    className="sm:hidden mt-2 text-[11px] text-[#060606] underline self-start cursor-pointer"
                  >
                    {showAllTurnkey
                      ? t(language, "View less", "Vezi mai putin")
                      : t(language, `View more (+${turnkeyList.length - baseList.length})`, `Vezi mai mult (+${turnkeyList.length - baseList.length})`)}
                  </span>
                )}
              </button>
              </div>
              {!selectedConfig && (
                <p className="text-center text-xs text-gray-400 pt-1">
                  {t(language, "Select one to proceed", "Selecteaza una pentru a continua")}
                </p>
              )}
            </div>
            );
          })()}

          {/* Step 3 - Contact */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                  <OptimizedImage src={modelImage} alt={selectedModel} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm text-gray-900">{selectedModel === "Bunky" ? "Bunkie" : selectedModel} - {modelSize}</p>
                  <p className="text-xs text-gray-400">
                    {selectedConfig === "base" ? t(language, "Base Structure", "Structura de baza") : t(language, "Turnkey", "La cheie")}
                  </p>
                </div>
              </div>

              <p className="text-gray-500 text-sm sm:text-base">{t(language, "Your contact details", "Datele tale de contact")}</p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(language, "Name", "Nume")} *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.name ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                    placeholder={t(language, "Your full name", "Numele complet")}
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{t(language, "Required", "Obligatoriu")}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.email ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                    placeholder="email@example.com"
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{t(language, "Please enter a valid email", "Email invalid")}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(language, "Phone", "Telefon")} *</label>
                  <div className="flex gap-2 items-stretch">
                    <Select value={selectedCountryCode} onValueChange={setSelectedCountryCode}>
                      <SelectTrigger className={`w-[110px] !h-[48px] px-3 rounded-xl border ${errors.phone || phoneError ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}>
                        <SelectValue>
                          {(() => {
                            const country = getCountryByCode(selectedCountryCode);
                            return country ? `${country.flag} ${country.dialCode}` : selectedCountryCode;
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {COUNTRY_PHONE_CODES.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            <span className="flex items-center gap-2">
                              <span>{country.flag}</span>
                              <span>{country.dialCode}</span>
                              <span className="text-xs text-gray-500">
                                {language === "en" ? country.name : country.nameRo}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^\d\s]/g, "");
                        setFormData({ ...formData, phone: value });
                      }}
                      className={`flex-1 h-[48px] px-4 rounded-xl border ${errors.phone || phoneError ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                      placeholder={(() => {
                        const country = getCountryByCode(selectedCountryCode);
                        return country ? `${country.mobileDigits} ${t(language, "digits", "cifre")}` : t(language, "Your phone number", "Numarul tau de telefon");
                      })()}
                    />
                  </div>
                  {errors.phone && !phoneError && <p className="text-red-500 text-xs mt-1">{t(language, "Required", "Obligatoriu")}</p>}
                  {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(language, "Additional Message", "Mesaj suplimentar")}</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[#060606] transition-colors text-sm resize-none"
                    rows={3}
                    placeholder={t(
                      language,
                      "Tell us more about your project like location, accessibility, type of land, utilities, what you plan to use the tinyhome for...",
                      "Spune-ne mai multe despre proiectul tau, cum ar fi locatia, accesibilitatea, tipul de teren, utilitati, pentru ce planuiesti sa folosesti tinyhome-ul..."
                    )}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-gray-500 hover:text-gray-700 text-sm transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {t(language, "Back", "Inapoi")}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-gray-500 hover:text-gray-700 text-sm transition-colors"
            >
              {t(language, "Cancel", "Anuleaza")}
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              disabled={(step === 1 && !selectedModel) || (step === 2 && !selectedConfig)}
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#060606] hover:bg-[#1a1a1a] disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-xl text-sm transition-all"
            >
              {t(language, "Continue", "Continua")}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || !!phoneError}
              onClick={handleSubmit}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#060606] hover:bg-[#1a1a1a] disabled:bg-gray-300 disabled:text-gray-400 text-white rounded-xl text-sm transition-all"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t(language, "Sending...", "Se trimite...")}
                </span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {t(language, "Send Request", "Trimite Cererea")}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
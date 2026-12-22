import { localize } from "../utils/siteLocale";
import { useState, useEffect } from "react";
import { X, Check, ChevronRight, ChevronLeft, ArrowRight, Send } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { AddonPicker } from "./editorial/AddonPicker";
import { ADDONS, formatEur, summarizeAddons } from "../content/addons";
import { toast } from "sonner@2.0.3";
import { sendConfigureRequest } from "../utils/send-email";
import { useModelCatalog, findCatalogModel } from "../contexts/useModelCatalog";
import { OptimizedImage } from "./OptimizedImage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { countryName, COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";

interface ContactModalV2Props {
  isOpen: boolean;
  onClose: () => void;
  preselectedAddons?: string[];
  preselectedModel?: string;
  preselectedConfig?: string;
  allowedModelIds?: string[];
  imageOverrides?: Record<string, string>;
  promoName?: string;
}

const t = localize;

export function ContactModalV2({
  isOpen,
  onClose,
  preselectedModel,
  preselectedConfig,
  preselectedAddons,
  allowedModelIds,
  imageOverrides,
  promoName,
}: ContactModalV2Props) {
  const { language, locale } = useLanguage();
  const catalog = useModelCatalog();
  const models = (allowedModelIds?.length ? catalog.filter((m) => allowedModelIds.includes(m.id)) : catalog).map((m) => ({
    ...m,
    image: imageOverrides?.[m.id] || m.image,
  }));
  const preselectedId = findCatalogModel(models, preselectedModel)?.id || "";
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedModel, setSelectedModel] = useState(preselectedId);
  const [selectedConfig, setSelectedConfig] = useState("turnkey");
  const [addons, setAddons] = useState<string[]>(preselectedAddons ?? []);
  useEffect(() => { if (isOpen) setAddons(preselectedAddons ?? []); }, [isOpen, preselectedAddons]);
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
        localize(locale,"{country} requires exactly {count} digits (currently {current})","{country} necesită exact {count} cifre (acum {current})").replace("{country}",countryName(country,locale)).replace("{count}",String(country.mobileDigits)).replace("{current}",String(digits.length))
      );
    } else {
      setPhoneError("");
    }
  }, [formData.phone, selectedCountryCode, locale]);

  useEffect(() => {
    if (preselectedId) setSelectedModel(preselectedId);
  }, [preselectedId, preselectedConfig]);

  // If preselected model, skip to step 2
  useEffect(() => {
    if (isOpen && preselectedId) {
      setStep(preselectedAddons !== undefined ? 3 : 2);
    } else if (isOpen) {
      setStep(1);
    }
  }, [isOpen, preselectedId, preselectedAddons]);

  const selected = models.find((m) => m.id === selectedModel);
  const modelImage = selected?.image || "";
  const modelSize = selected?.size || "";
  const modelLabel = selected?.name || "";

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
      const extrasText = summarizeAddons(addons, "en");
      const configName = `Turnkey${extrasText ? ` + extras: ${extrasText}` : ""}`;

      const fullPhone = country ? `${country.dialCode} ${formData.phone}` : formData.phone;

      const result = await sendConfigureRequest({
        addons, language: locale,
        name: formData.name,
        email: formData.email,
        phone: fullPhone,
        location: "Not specified",
        type: "Not specified",
        message: `${promoName ? `[Promo: ${promoName}] ` : ""}${formData.message || "No message provided"}`,
        modelName: selected?.nameEn || "Not specified",
        configuration: configName || "Not specified",
      });

      if (!result.success) throw new Error("Failed");

      toast.success(t(locale, "Your request has been received.", "Cererea dumneavoastră a fost primită."));
      setFormData({ name: "", email: "", phone: "", message: "" });
      setSelectedModel(preselectedId);
      setSelectedConfig("turnkey");
      setAddons([]);
      setStep(1);
      onClose();
    } catch {
      toast.error(t(locale, "Failed to send. Please try again.", "Eroare la trimitere. Incercati din nou."));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const stepLabels = [
    t(locale, "Model", "Model"),
    t(locale, "Configuration", "Configuratie"),
    t(locale, "Contact", "Contact"),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-sm w-full max-w-[940px] max-h-[94svh] sm:max-h-[90svh] flex flex-col shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-6 border-b border-gray-200">
          <div>
            <h3 className="font-sans font-medium text-[22px] sm:text-[28px] text-gray-900">
              {t(locale, "Configure your Tinypod", "Configureaza-ti tinypodul")}
            </h3>
            {/* Step indicator */}
            <div className="flex items-center gap-2 mt-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                    step > s ? "bg-[#171717] text-white" :
                    step === s ? "bg-[#060606] text-white" :
                    "bg-gray-200 text-gray-600"
                  }`}>
                    {step > s ? <Check className="w-3.5 h-3.5" /> : s}
                  </div>
                  <span className={`text-xs hidden sm:block ${step >= s ? "text-gray-700" : "text-gray-600"}`}>
                    {stepLabels[s - 1]}
                  </span>
                  {s < 3 && <ChevronRight className="w-3 h-3 text-gray-300 mx-1" />}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-600 transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-8">
          {/* Step 1 - Select Model */}
          {step === 1 && (
            <div className="space-y-3 sm:space-y-4">
              <p className="text-gray-500 text-sm sm:text-base">{t(locale, "Choose your model", "Alege modelul tau")}</p>
              <div className={`grid gap-3 sm:gap-4 ${models.length <= 1 ? "grid-cols-1 max-w-[420px] mx-auto" : models.length === 2 || models.length === 4 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
                {models.map((model) => (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setSelectedModel(model.id)}
                    className={`relative rounded-sm overflow-hidden border-2 transition-all duration-200 hover:shadow-lg group ${
                      selectedModel === model.id
                        ? "border-[#060606] shadow-md"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`absolute top-2 right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                        selectedModel === model.id
                          ? "bg-[#16a34a]"
                          : "bg-white/90 border border-gray-200"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 ${
                          selectedModel === model.id ? "text-white" : "text-gray-300"
                        }`}
                        strokeWidth={3}
                      />
                    </div>
                    <div className="aspect-[4/3] sm:aspect-[4/3] overflow-hidden bg-gray-100">
                      <OptimizedImage
                        src={model.image}
                        alt={model.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2.5 sm:p-3 text-left">
                      <p className="font-sans font-medium text-[14px] sm:text-[16px] text-gray-900">{model.name}</p>
                      <p className="text-[13px] sm:text-xs text-gray-600">{model.size}</p>
                    </div>
                  </button>
                ))}
              </div>
              {!selectedModel && (
                <p className="text-center text-xs text-gray-600 pt-1">
                  {t(locale, "Select one to proceed", "Selecteaza una pentru a continua")}
                </p>
              )}
            </div>
          )}

          {/* Step 2 - Configuration */}
          {step === 2 && (() => {
            return (
            <div className="space-y-3 sm:space-y-4">
              {/* Model thumbnail */}
              <div className="flex items-center gap-3 p-2.5 sm:p-3 bg-gray-50 rounded-sm">
                <div className="w-14 h-10 sm:w-16 sm:h-12 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                  <OptimizedImage src={modelImage} alt={modelLabel} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm sm:text-base text-gray-900 font-sans font-medium">{modelLabel}</p>
                  <p className="text-xs text-gray-600">{modelSize}</p>
                </div>
              </div>

              <p className="text-gray-500 text-sm sm:text-base">{t(locale, "Configuration", "Configurație")}</p>
              <div className="rounded-sm border-2 border-[#060606] bg-gray-50 p-3 sm:p-4">
                <p className="font-sans font-medium text-[14px] sm:text-[16px] text-gray-900">{t(locale, "Turnkey", "La cheie")}</p>
                <p className="text-[12px] sm:text-sm text-gray-500 mt-1">
                  {t(locale, "The exact scope, price and inclusions are confirmed in your itemised quotation.", "Sfera exactă, prețul și elementele incluse sunt confirmate în oferta detaliată.")}
                </p>
              </div>
              <AddonPicker value={addons} onChange={setAddons} />
            </div>
            );
          })()}

          {/* Step 3 - Contact */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-sm">
                <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                  <OptimizedImage src={modelImage} alt={modelLabel} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm text-gray-900">{modelLabel} - {modelSize}</p>
                  <p className="text-xs text-gray-600">
                    {t(locale, "Turnkey", "La cheie")}
                  </p>
                  {addons.length > 0 && <p className="text-xs text-gray-600 mt-1">{ADDONS.filter(a=>addons.includes(a.id)).map(a=>t(locale,a.name.en,a.name.ro)+" ("+formatEur(a.price)+")").join(", ")}</p>}
                </div>
              </div>

              <p className="text-gray-500 text-sm sm:text-base">{t(locale, "Your contact details", "Datele tale de contact")}</p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(locale, "Name", "Nume")} *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full px-4 py-3 rounded-sm border ${errors.name ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                    placeholder={t(locale, "Your full name", "Numele complet")}
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{t(locale, "Required", "Obligatoriu")}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-4 py-3 rounded-sm border ${errors.email ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                    placeholder="email@example.com"
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{t(locale, "Please enter a valid email", "Email invalid")}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(locale, "Phone", "Telefon")} *</label>
                  <div className="flex gap-2 items-stretch">
                    <Select value={selectedCountryCode} onValueChange={setSelectedCountryCode}>
                      <SelectTrigger className={`w-[110px] !h-[48px] px-3 rounded-sm border ${errors.phone || phoneError ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}>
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
                                {countryName(country,locale)}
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
                      className={`flex-1 h-[48px] px-4 rounded-sm border ${errors.phone || phoneError ? "border-red-400 bg-red-50" : "border-gray-200"} focus:outline-none focus:border-[#060606] transition-colors text-sm`}
                      placeholder={(() => {
                        const country = getCountryByCode(selectedCountryCode);
                        return country ? `${country.mobileDigits} ${t(locale, "digits", "cifre")}` : t(locale, "Your phone number", "Numarul tau de telefon");
                      })()}
                    />
                  </div>
                  {errors.phone && !phoneError && <p className="text-red-500 text-xs mt-1">{t(locale, "Required", "Obligatoriu")}</p>}
                  {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">{t(locale, "Additional Message", "Mesaj suplimentar")}</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-3 rounded-sm border border-gray-200 focus:outline-none focus:border-[#060606] transition-colors text-sm resize-none"
                    rows={3}
                    placeholder={t(
                      locale,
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
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-gray-500 hover:text-gray-700 text-sm transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {t(locale, "Back", "Inapoi")}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-gray-500 hover:text-gray-700 text-sm transition-colors"
            >
              {t(locale, "Cancel", "Anuleaza")}
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              disabled={(step === 1 && !selectedModel) || (step === 2 && !selectedConfig)}
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-2 px-7 py-3.5 bg-[#060606] hover:bg-[#1a1a1a] disabled:bg-gray-200 disabled:text-gray-600 text-white rounded-sm text-sm transition-all"
            >
              {t(locale, "Continue", "Continua")}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || !!phoneError}
              onClick={handleSubmit}
              className="flex items-center gap-2 px-7 py-3.5 bg-[#060606] hover:bg-[#1a1a1a] disabled:bg-gray-300 disabled:text-gray-600 text-white rounded-sm text-sm transition-all"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t(locale, "Sending...", "Se trimite...")}
                </span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {t(locale, "Send Request", "Trimite Cererea")}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


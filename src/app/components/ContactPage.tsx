import { showroom, contactLinks } from "../content/contactLinks";
import { localize } from "../utils/siteLocale";
import { useState, useEffect, useRef } from "react";
import { MapPin, Phone, Mail, Send } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { useLanguage } from "../contexts/LanguageContext";
import { toast } from "sonner@2.0.3";
import { sendContactMessage } from "../utils/send-email";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { countryName, COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { useSiteSettings } from "../contexts/SiteSettingsContext";
import { useModels, getModelName } from "../contexts/ModelsContext";
import { useRo } from "../utils/autoTranslate";
import { AddonPicker } from "./editorial/AddonPicker";
import { summarizeAddons } from "../content/addons";
import { track } from "../utils/analytics";

interface ContactContent {
  title?: string;
  subtitle?: string;
  formTitle?: string;
  address?: string;
  phone?: string;
  email?: string;
  mapLatitude?: string;
  mapLongitude?: string;
}

/** Exact approved contact copy (Tinypods third audit). */
const CONTACT_COPY = {
  title: "Let's talk about your Tinypod.",
  intro: "Tell us a little about your project. Share the model you are interested in, where you plan to place it and how you intend to use it. Our team will use these details to prepare the next steps.",
  name: "Name", email: "Email address", phone: "Phone number", model: "Preferred model", location: "Delivery location", message: "Tell us about your project",
  notSure: "Not sure yet",
  consentBefore: "I agree that Tinypods may use my details to reply to this enquiry, as described in the ",
  privacy: "Privacy Policy",
  submit: "Send enquiry",
  sending: "Sending...",
  success: "Thank you. Your enquiry has been sent. The Tinypods team will review your project details and get back to you.",
  error: "We could not send your enquiry. Please check the required fields and try again, or contact us by phone or email.",
  microcopy: "Your details are used to respond to this enquiry in accordance with the Privacy Policy.",
  required: "required",
  nameErr: "Please enter your name.", emailErr: "Please enter a valid email address.", phoneErr: "Please enter a valid phone number (6 to 15 digits).", consentErr: "Please confirm the privacy consent to send your enquiry.", messageErr: "Please tell us about your project.",
};

export function ContactPage() {
  const { t, language , locale} = useLanguage();
  const { settings } = useSiteSettings();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: ""
  });
  const { enabledModels } = useModels();
  const [preferredModel, setPreferredModel] = useState("");
  const [addons, setAddons] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
  const ct = useRo(CONTACT_COPY);
  const started = useRef(false);
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; consent?: string; message?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(DEFAULT_COUNTRY_CODE);
  const [countrySearchQuery, setCountrySearchQuery] = useState<string>("");
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState({
    name: "",
    email: ""
  });
  const [showContactModal, setShowContactModal] = useState(false);

  // Default fallback content
  const defaultContent: ContactContent = {
    title: localize(locale, 'Contact Us', 'Contactați-ne'),
    subtitle: localize(locale, 'Get in touch with us for any inquiries about our modular homes', 'Contactați-ne pentru orice întrebări despre casele noastre modulare'),
    formTitle: localize(locale, 'Send us a message', 'Trimiteți-ne un mesaj'),
    address: showroom.address,
    phone: "+40 752 109 002",
    email: "hello@tinypods.ro",
    mapLatitude: showroom.latitude,
    mapLongitude: showroom.longitude
  };

  // Initialize with defaults — CMS data upgrades seamlessly in the background
  const [content, setContent] = useState<ContactContent>(defaultContent);

  // Load CMS content
  useEffect(() => {
    const loadContent = async () => {
      try {
        const sectionData = await getSection("contact-page", "Contact Section");
        if (sectionData) {
          const localizedContent = getLocalizedContent(sectionData, language);
          setContent({ ...defaultContent, ...localizedContent });
        }
        // If no CMS data, defaults are already showing
      } catch (err) {
        // Defaults are already showing
      }
    };
    loadContent();
  }, [language]);

  // Use site settings as primary source, fall back to CMS content, then defaults
  const contactInfo = {
    address: settings.address || content?.address || defaultContent.address!,
    phone: settings.phone || content?.phone || defaultContent.phone!,
    email: settings.email || content?.email || defaultContent.email!,
    mapLatitude: settings.mapLatitude || content?.mapLatitude || defaultContent.mapLatitude!,
    mapLongitude: settings.mapLongitude || content?.mapLongitude || defaultContent.mapLongitude!,
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form fields (international numbers accepted: 6-15 digits; country code is chosen separately)
    const errors = { name: "", email: "" };
    if (!formData.name.trim()) errors.name = ct.nameErr;
    if (!formData.email || !/^\S+@\S+\.\S+$/.test(formData.email)) errors.email = ct.emailErr;
    const phoneDigits = formData.phone.replace(/\D/g, "");
    const fe: { phone?: string; consent?: string; message?: string } = {};
    if (phoneDigits.length < 6 || phoneDigits.length > 15) fe.phone = ct.phoneErr;
    if (!formData.message.trim()) fe.message = ct.messageErr;
    if (!consent) fe.consent = ct.consentErr;
    setValidationErrors(errors);
    setFieldErrors(fe);
    setSent(false);
    if (errors.name || errors.email || fe.phone || fe.message || fe.consent) {
      track("contact_form_validation_error", { fields: [errors.name && "name", errors.email && "email", fe.phone && "phone", fe.message && "message", fe.consent && "consent"].filter(Boolean).join(",") });
      setFormError(ct.error);
      return;
    }
    setFormError("");
    const selectedCountry = getCountryByCode(selectedCountryCode);

    setIsSubmitting(true);

    try {
      // Combine country code and phone number
      const fullPhoneNumber = selectedCountry 
        ? `${selectedCountry.dialCode} ${formData.phone}` 
        : formData.phone;

      const result = await sendContactMessage({
        addons, language: locale,
        modelName: preferredModel || undefined, location: location || undefined,
        name: formData.name,
        email: formData.email,
        phone: fullPhoneNumber,
        message: [preferredModel && `Preferred model: ${preferredModel}`, addons.length > 0 && `Optional extras (in addition to Turnkey): ${summarizeAddons(addons, "en")}`, location && `Delivery location: ${location}`, formData.message].filter(Boolean).join("\n\n"),
      });

      if (!result.success) {
        throw new Error("Failed to send message");
      }

      track("contact_form_success", { model: preferredModel || "none" });
      setFormData({ name: "", email: "", phone: "", message: "" });
      setPreferredModel(""); setAddons([]); setLocation(""); setConsent(false); setSent(true);
    } catch (error) {
      // Error sending contact form - notify user
      setSent(false);
      setFormError(ct.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackHome = () => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      {/* Header */}
      <Header currentPage="contact" />

      {/* Main Content */}
      <div className="pt-32 pb-16">
        <div className="site-grid">
          {/* Page Title */}
          <div className="mb-12">
            <h1 className="font-sans font-medium text-[42px] sm:text-[52px] md:text-[62px] mb-4">
              {ct.title}
            </h1>
            <p className="font-sans font-normal text-[16px] md:text-[18px] text-[#555555]">
              {ct.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
            {/* Contact Information */}
            <div className="space-y-8">
              {/* Address */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white rounded-full flex items-center justify-center">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-sans font-medium text-[20px] mb-2">
                    {localize(locale, 'Address', 'Adresă')}
                  </h3>
                  <p className="font-sans font-normal text-[#555555]">
                    <a href={contactLinks.maps} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{showroom.address}</a>
                  </p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white rounded-full flex items-center justify-center">
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-sans font-medium text-[20px] mb-2">
                    {localize(locale, 'Phone', 'Telefon')}
                  </h3>
                  <a 
                    href={`tel:${contactInfo.phone.replace(/\s/g, '')}`}
                    onClick={() => track("phone_click", { page: "contact" })}
                    className="font-sans font-normal text-[#555555] hover:text-black transition-colors"
                  >
                    {contactInfo.phone}
                  </a>
                </div>
              </div>

              {/* Email */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white rounded-full flex items-center justify-center">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-sans font-medium text-[20px] mb-2">
                    {localize(locale, 'Email', 'Email')}
                  </h3>
                  <a 
                    href={`mailto:${contactInfo.email}`}
                    onClick={() => track("email_click", { page: "contact" })}
                    className="font-sans font-normal text-[#555555] hover:text-black transition-colors"
                  >
                    {contactInfo.email}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 mt-5 text-[15px] font-medium">
                <a className="underline underline-offset-4" href={contactLinks.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
                <a className="underline underline-offset-4" href={contactLinks.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
              </div>
              {/* Navigation Buttons & Map */}
              {contactInfo.mapLatitude && contactInfo.mapLongitude && (
                <>
                  <div className="mt-8">
                    <h3 className="font-sans font-medium text-[20px] mb-4">
                      {localize(locale, 'Find Us', 'Găsiți-ne')}
                    </h3>
                    <div className="flex flex-wrap gap-4 mb-6">
                      <a 
                        href={contactLinks.waze} target="_blank" rel="noopener noreferrer"
                        className="font-sans font-medium px-6 py-3 text-[14px] bg-[#171717] text-white rounded-lg hover:bg-[#333333] transition-colors"
                      >
                        {localize(locale, 'Navigate with Waze', 'Condu cu Waze')}
                      </a>
                      <a 
                        href={contactLinks.directions} target="_blank" rel="noopener noreferrer"
                        className="font-sans font-medium px-6 py-3 text-[14px] bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        {localize(locale, 'Navigate with Maps', 'Condu cu Maps')}
                      </a>
                    </div>
                  </div>
                  
                  {/* Map */}
                  <div className="w-full h-[300px] rounded-lg overflow-hidden border border-black/10">
                    <iframe
                      src={contactLinks.embed + "&hl=" + locale}
                      width="100%"
                      height="100%"
                      style={{ border: 0, filter: 'grayscale(100%)', minHeight: '300px' }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      sandbox="allow-scripts allow-same-origin"
                      title={localize(locale,"Factory Location Map","Harta locației fabricii")}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Contact Form */}
            <div className="bg-[#f5f5f5] rounded-sm p-5 md:p-9 border border-black/10">
              <h2 className="font-sans font-medium text-[28px] md:text-[32px] mb-6">
                {content?.formTitle || defaultContent.formTitle}
              </h2>
              
              <form onSubmit={handleSubmit} noValidate onFocusCapture={() => { if (!started.current) { started.current = true; track("contact_form_start"); } }} className="space-y-6">
                {/* Name */}
                <div>
                  <label htmlFor="contact-name" className="block font-sans font-normal text-[14px] mb-2">
                    {ct.name} <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> ({ct.required})</span>
                  </label>
                  <input
                    id="contact-name"
                    aria-invalid={!!validationErrors.name}
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 transition-all font-sans font-normal"
                    placeholder={localize(locale, 'Your name', 'Numele dumneavoastră')}
                    required
                    autoComplete="name"
                  />
                  {validationErrors.name && (
                    <p className="text-red-700 text-xs mt-1">
                      {localize(locale, 'Please enter your name', 'Vă rugăm să introduceți numele')}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="contact-email" className="block font-sans font-normal text-[14px] mb-2">
                    {ct.email} <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> ({ct.required})</span>
                  </label>
                  <input
                    id="contact-email"
                    aria-invalid={!!validationErrors.email}
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 transition-all font-sans font-normal"
                    placeholder={language === 'en' ? 'your.email@example.com' : 'email@exemplu.ro'}
                    required
                    autoComplete="email"
                  />
                  {validationErrors.email && (
                    <p className="text-red-700 text-xs mt-1">
                      {localize(locale, 'Please enter a valid email', 'Vă rugăm să introduceți un email valid')}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label htmlFor="contact-phone" className="block font-sans font-normal text-[14px] mb-2">
                    {ct.phone} <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> ({ct.required})</span>
                  </label>
                  <div className="flex gap-2">
                    <Select
                      value={selectedCountryCode}
                      onValueChange={setSelectedCountryCode}
                      onOpenChange={setIsCountryDropdownOpen}
                    >
                      <SelectTrigger className="w-[140px] min-h-[52px] px-4 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 transition-all font-sans font-normal text-[#171717] flex items-center">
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
                    <input
                      id="contact-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      required
                      aria-required="true"
                      aria-invalid={!!fieldErrors.phone}
                      aria-describedby={fieldErrors.phone ? "contact-phone-err" : undefined}
                      value={formData.phone}
                      onChange={(e) => {
                        // Only allow digits and spaces
                        const value = e.target.value.replace(/[^\d\s]/g, '');
                        setFormData({ ...formData, phone: value });
                      }}
                      className="flex-1 min-w-0 min-h-[52px] px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 transition-all font-sans font-normal text-[#171717] placeholder:text-[#666666]"
                      placeholder={(() => {
                        const country = getCountryByCode(selectedCountryCode);
                        if (country) {
                          const exampleDigits = '123 456 789'.substring(0, country.mobileDigits + Math.floor(country.mobileDigits / 3) - 1);
                          return exampleDigits;
                        }
                        return "123 456 789";
                      })()}
                    />
                  </div>
                  {fieldErrors.phone && <p id="contact-phone-err" className="text-red-700 text-xs mt-1">{fieldErrors.phone}</p>}
                </div>

                {/* Preferred model + delivery location */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-model" className="block font-sans font-normal text-[14px] mb-2">{ct.model}</label>
                    <select id="contact-model" value={preferredModel} onChange={(e) => setPreferredModel(e.target.value)}
                      className="w-full px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 font-sans [&>option]:text-black">
                      <option value="">{ct.notSure}</option>
                      {enabledModels.map((m) => <option key={m.id} value={getModelName(m, 'en')}>{getModelName(m, language)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-location" className="block font-sans font-normal text-[14px] mb-2">{ct.location}</label>
                    <input id="contact-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="address-level2"
                      placeholder={localize(locale, 'Town or region', 'Localitate sau regiune')}
                      className="w-full px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 font-sans" />
                  </div>
                </div>

                <AddonPicker value={addons} onChange={setAddons} tone="light" />

                {/* Message */}
                <div>
                  <label htmlFor="contact-message" className="block font-sans font-normal text-[14px] mb-2">
                    {ct.message} <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> ({ct.required})</span>
                  </label>
                  <textarea
                    id="contact-message"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.message}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={6}
                    className="w-full px-4 py-3 bg-white text-[#171717] placeholder:text-[#666666] border border-[#858585] rounded-lg focus:outline-none focus:ring-2 focus:ring-black/30 transition-all resize-none font-sans font-normal"
                    placeholder={localize(locale, 'Tell us about your project...', 'Spuneți-ne despre proiectul dumneavoastră...')}
                    required
                  />
                  {fieldErrors.message && <p className="text-red-700 text-xs mt-1">{fieldErrors.message}</p>}
                </div>

                {/* Consent */}
                <div>
                  <div className="flex items-start gap-3">
                    <input id="contact-consent" type="checkbox" required aria-required="true" aria-invalid={!!fieldErrors.consent} aria-describedby={fieldErrors.consent ? "contact-consent-err" : undefined} checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-5 h-5 accent-black" />
                    <label htmlFor="contact-consent" className="font-sans text-[14px] text-[#333333]">
                      {ct.consentBefore}<a href="/privacy" className="underline underline-offset-4">{ct.privacy}</a>.<span className="text-red-700" aria-hidden="true">*</span>
                    </label>
                  </div>
                  {fieldErrors.consent && <p id="contact-consent-err" className="text-red-700 text-xs mt-1">{fieldErrors.consent}</p>}
                </div>

                <div aria-live="polite" role="status" className="min-h-[1px]">
                  {sent && <p className="text-green-700 text-sm">{({en:"Thank you. Your enquiry has been sent. We’ll review your project and get back to you.",ro:"Mulțumim! Solicitarea a fost trimisă. Vom analiza proiectul și vă vom contacta.",cs:"Děkujeme. Poptávka byla odeslána. Projdeme váš projekt a ozveme se vám.",sk:"Ďakujeme. Dopyt bol odoslaný. Pozrieme sa na váš projekt a ozveme sa vám.",pl:"Dziękujemy. Zapytanie zostało wysłane. Zapoznamy się z projektem i skontaktujemy się z Tobą."} as Record<string,string>)[locale] || "Your enquiry has been sent."}</p>}
                </div>
                <div role="alert">
                  {formError && <p className="text-red-700 text-sm">{formError}</p>}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="w-full bg-[#171717] text-white py-4 rounded-sm font-sans font-medium text-[18px] hover:bg-[#333333] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  {isSubmitting ? ct.sending : (
                    <>
                      <Send className="w-5 h-5" aria-hidden />
                      {ct.submit}
                    </>
                  )}
                </button>
                <p className="font-sans text-[12px] text-[#666666]">{ct.microcopy}</p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />

      {/* Configure Buttons */}
      <button
        onClick={() => setShowContactModal(true)}
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-sans font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-sans font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      <ContactFormSwitch
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}





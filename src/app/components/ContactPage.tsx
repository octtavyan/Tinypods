import { useState, useEffect } from "react";
import { MapPin, Phone, Mail, Send } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { useLanguage } from "../contexts/LanguageContext";
import { toast } from "sonner@2.0.3";
import { sendContactMessage } from "../utils/send-email";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { COUNTRY_PHONE_CODES, DEFAULT_COUNTRY_CODE, getCountryByCode } from "../utils/countryPhoneCodes";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { useSiteSettings } from "../contexts/SiteSettingsContext";
import { useModels, getModelName } from "../contexts/ModelsContext";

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

export function ContactPage() {
  const { t, language } = useLanguage();
  const { settings } = useSiteSettings();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: ""
  });
  const { enabledModels } = useModels();
  const [preferredModel, setPreferredModel] = useState("");
  const [location, setLocation] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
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
    title: language === 'en' ? 'Contact Us' : 'Contactați-ne',
    subtitle: language === 'en'
      ? 'Get in touch with us for any inquiries about our modular homes'
      : 'Contactați-ne pentru orice întrebări despre casele noastre modulare',
    formTitle: language === 'en' ? 'Send us a message' : 'Trimiteți-ne un mesaj',
    address: "Str. Bisericii nr. 5, Movilita, Romania",
    phone: "+40 752 109 002",
    email: "hello@tinypods.ro",
    mapLatitude: "44.6316",
    mapLongitude: "26.4769"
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
    
    // Validate form fields
    const errors = {
      name: "",
      email: ""
    };
    if (!formData.name) {
      errors.name = language === 'en' ? "Please enter your name" : "Vă rugăm să introduceți numele";
    }
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = language === 'en' ? "Please enter a valid email" : "Vă rugăm să introduceți un email valid";
    }
    setValidationErrors(errors);
    if (errors.name || errors.email) {
      return;
    }
    if (!consent) {
      setFormError(language === 'en' ? "Please accept the privacy policy to send your message." : "Vă rugăm să acceptați politica de confidențialitate pentru a trimite mesajul.");
      return;
    }
    setFormError("");

    // Validate phone format based on selected country - EXACT digit match
    const selectedCountry = getCountryByCode(selectedCountryCode);
    const phoneDigits = formData.phone.replace(/\D/g, ''); // Remove all non-digit characters
    if (selectedCountry && phoneDigits.length !== selectedCountry.mobileDigits) {
      toast.error(
        language === 'en' 
          ? `Please enter exactly ${selectedCountry.mobileDigits} digits for ${selectedCountry.name}` 
          : `Vă rugăm introduceți exact ${selectedCountry.mobileDigits} cifre pentru ${selectedCountry.nameRo}`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      // Combine country code and phone number
      const fullPhoneNumber = selectedCountry 
        ? `${selectedCountry.dialCode} ${formData.phone}` 
        : formData.phone;

      const result = await sendContactMessage({
        name: formData.name,
        email: formData.email,
        phone: fullPhoneNumber,
        message: [preferredModel && `Preferred model: ${preferredModel}`, location && `Delivery location: ${location}`, formData.message].filter(Boolean).join("\n\n"),
      });

      if (!result.success) {
        throw new Error("Failed to send message");
      }

      toast.success(language === 'en' ? "Message sent successfully!" : "Mesaj trimis cu succes!");
      setFormData({ name: "", email: "", phone: "", message: "" });
      setPreferredModel(""); setLocation(""); setConsent(false); setSent(true);
    } catch (error) {
      // Error sending contact form - notify user
      setSent(false);
      setFormError(language === 'en' ? "Failed to send message. Please try again, or contact us by phone or email." : "Eroare la trimiterea mesajului. Încercați din nou sau contactați-ne telefonic ori prin email.");
      toast.error(language === 'en' ? "Failed to send message. Please try again." : "Eroare la trimiterea mesajului. Încercați din nou.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackHome = () => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <div className="min-h-screen bg-[#060606] text-white">
      {/* Header */}
      <Header currentPage="contact" />

      {/* Main Content */}
      <div className="pt-24 pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          {/* Page Title */}
          <div className="mb-12">
            <h1 className="font-['Manrope','Inter',sans-serif] font-medium text-[42px] sm:text-[52px] md:text-[62px] mb-4">
              {content?.title || defaultContent.title}
            </h1>
            <p className="font-['Inter',sans-serif] font-normal text-[16px] md:text-[18px] text-white/70">
              {content?.subtitle || defaultContent.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
            {/* Contact Information */}
            <div className="space-y-8">
              {/* Address */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[20px] mb-2">
                    {language === 'en' ? 'Address' : 'Adresă'}
                  </h3>
                  <p className="font-['Inter',sans-serif] font-normal text-white/70">
                    {contactInfo.address}
                  </p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[20px] mb-2">
                    {language === 'en' ? 'Phone' : 'Telefon'}
                  </h3>
                  <a 
                    href={`tel:${contactInfo.phone.replace(/\s/g, '')}`}
                    className="font-['Inter',sans-serif] font-normal text-white/70 hover:text-white transition-colors"
                  >
                    {contactInfo.phone}
                  </a>
                </div>
              </div>

              {/* Email */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[20px] mb-2">
                    {language === 'en' ? 'Email' : 'Email'}
                  </h3>
                  <a 
                    href={`mailto:${contactInfo.email}`}
                    className="font-['Inter',sans-serif] font-normal text-white/70 hover:text-white transition-colors"
                  >
                    {contactInfo.email}
                  </a>
                </div>
              </div>

              {/* Navigation Buttons & Map */}
              {contactInfo.mapLatitude && contactInfo.mapLongitude && (
                <>
                  <div className="mt-8">
                    <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[20px] mb-4">
                      {language === 'en' ? 'Find Us' : 'Găsiți-ne'}
                    </h3>
                    <div className="flex flex-wrap gap-4 mb-6">
                      <a 
                        href={`https://waze.com/ul?ll=${contactInfo.mapLatitude},${contactInfo.mapLongitude}&navigate=yes`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-['Manrope','Inter',sans-serif] font-medium px-6 py-3 text-[14px] bg-[#DC3545] text-white rounded-lg hover:bg-[#c82333] transition-colors"
                      >
                        {language === 'en' ? 'Navigate with Waze' : 'Condu cu Waze'}
                      </a>
                      <a 
                        href={`https://www.google.com/maps/dir/?api=1&destination=${contactInfo.mapLatitude},${contactInfo.mapLongitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-['Manrope','Inter',sans-serif] font-medium px-6 py-3 text-[14px] bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        {language === 'en' ? 'Navigate with Maps' : 'Condu cu Maps'}
                      </a>
                    </div>
                  </div>
                  
                  {/* Map */}
                  <div className="w-full h-[300px] rounded-lg overflow-hidden border border-white/10">
                    <iframe
                      src={`https://maps.google.com/maps?q=${contactInfo.mapLatitude},${contactInfo.mapLongitude}&t=m&z=15&output=embed&iwloc=near`}
                      width="100%"
                      height="100%"
                      style={{ border: 0, filter: 'grayscale(100%) invert(100%) brightness(90%) contrast(110%)', minHeight: '300px' }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Factory Location Map"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Contact Form */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 md:p-8 border border-white/10">
              <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[28px] md:text-[32px] mb-6">
                {content?.formTitle || defaultContent.formTitle}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Name */}
                <div>
                  <label htmlFor="contact-name" className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">
                    {language === 'en' ? 'Name' : 'Nume'} <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="contact-name"
                    aria-invalid={!!validationErrors.name}
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 transition-all font-['Inter',sans-serif] font-normal"
                    placeholder={language === 'en' ? 'Your name' : 'Numele dumneavoastră'}
                    required
                    autoComplete="name"
                  />
                  {validationErrors.name && (
                    <p className="text-red-400 text-xs mt-1">
                      {language === 'en' ? 'Please enter your name' : 'Vă rugăm să introduceți numele'}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="contact-email" className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">
                    Email <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="contact-email"
                    aria-invalid={!!validationErrors.email}
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 transition-all font-['Inter',sans-serif] font-normal"
                    placeholder={language === 'en' ? 'your.email@example.com' : 'email@exemplu.ro'}
                    required
                    autoComplete="email"
                  />
                  {validationErrors.email && (
                    <p className="text-red-400 text-xs mt-1">
                      {language === 'en' ? 'Please enter a valid email' : 'Vă rugăm să introduceți un email valid'}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">
                    {language === 'en' ? 'Phone' : 'Telefon'} <span className="text-red-400">*</span>
                  </label>
                  <div className="flex gap-2">
                    <Select
                      value={selectedCountryCode}
                      onValueChange={setSelectedCountryCode}
                      onOpenChange={setIsCountryDropdownOpen}
                    >
                      <SelectTrigger className="w-[140px] min-h-[52px] px-4 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 transition-all font-['Inter',sans-serif] font-normal text-white flex items-center">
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
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        // Only allow digits and spaces
                        const value = e.target.value.replace(/[^\d\s]/g, '');
                        setFormData({ ...formData, phone: value });
                      }}
                      className="flex-1 min-h-[52px] px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 transition-all font-['Inter',sans-serif] font-normal text-white placeholder:text-white/50"
                      placeholder={(() => {
                        const country = getCountryByCode(selectedCountryCode);
                        if (country) {
                          const exampleDigits = '123 456 789'.substring(0, country.mobileDigits + Math.floor(country.mobileDigits / 3) - 1);
                          return exampleDigits;
                        }
                        return "123 456 789";
                      })()}
                      required
                      autoComplete="tel"
                    />
                  </div>
                  {(() => {
                    const country = getCountryByCode(selectedCountryCode);
                    if (country) {
                      return (
                        <p className="text-xs text-white/50 mt-1">
                          {language === 'en' 
                            ? `${country.mobileDigits} digits required` 
                            : `${country.mobileDigits} cifre necesare`}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                {/* Preferred model + delivery location */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-model" className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">{language === 'en' ? 'Preferred model' : 'Model preferat'}</label>
                    <select id="contact-model" value={preferredModel} onChange={(e) => setPreferredModel(e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 font-['Inter',sans-serif] [&>option]:text-black">
                      <option value="">{language === 'en' ? 'Not sure yet' : 'Încă nu sunt sigur'}</option>
                      {enabledModels.map((m) => <option key={m.id} value={getModelName(m, 'en')}>{getModelName(m, language)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-location" className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">{language === 'en' ? 'Delivery location' : 'Locația de livrare'}</label>
                    <input id="contact-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="address-level2"
                      placeholder={language === 'en' ? 'Town or region' : 'Localitate sau regiune'}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 font-['Inter',sans-serif]" />
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="contact-message" className="block font-['Inter',sans-serif] font-normal text-[14px] mb-2">
                    {language === 'en' ? 'Message' : 'Mesaj'} <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={6}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 transition-all resize-none font-['Inter',sans-serif] font-normal"
                    placeholder={language === 'en' ? 'Tell us about your project...' : 'Spuneți-ne despre proiectul dumneavoastră...'}
                    required
                  />
                </div>

                {/* Consent */}
                <div className="flex items-start gap-3">
                  <input id="contact-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-4 h-4 accent-white" />
                  <label htmlFor="contact-consent" className="font-['Inter',sans-serif] text-[14px] text-white/80">
                    {language === 'en' ? 'I agree that Tinypods may use my details to reply to this enquiry, as described in the ' : 'Sunt de acord ca Tinypods să folosească datele mele pentru a răspunde acestei solicitări, conform '}
                    <a href="/privacy" className="underline underline-offset-4">{language === 'en' ? 'privacy policy' : 'politicii de confidențialitate'}</a>.
                  </label>
                </div>

                <div aria-live="polite" role="status">
                  {formError && <p className="text-red-400 text-sm">{formError}</p>}
                  {sent && <p className="text-green-400 text-sm">{language === 'en' ? 'Thank you. Your message has been sent and we will reply as soon as possible.' : 'Mulțumim. Mesajul a fost trimis și vă vom răspunde cât mai curând.'}</p>}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-white text-[#060606] py-4 rounded-lg font-['Manrope','Inter',sans-serif] font-medium text-[18px] hover:bg-white/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    language === 'en' ? 'Sending...' : 'Se trimite...'
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      {language === 'en' ? 'Send Message' : 'Trimite Mesaj'}
                    </>
                  )}
                </button>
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
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      <ContactFormSwitch
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}
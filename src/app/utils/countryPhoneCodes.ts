// Country phone codes with mobile number requirements
export interface CountryPhoneData {
  code: string;
  dialCode: string;
  name: string;
  nameRo: string;
  mobileDigits: number; // Expected number of digits for mobile numbers (minimum)
  flag: string; // Emoji flag
}

export const COUNTRY_PHONE_CODES: CountryPhoneData[] = [
  // European Countries (prioritized)
  { code: 'RO', dialCode: '+40', name: 'Romania', nameRo: 'România', mobileDigits: 9, flag: '🇷🇴' },
  { code: 'DE', dialCode: '+49', name: 'Germany', nameRo: 'Germania', mobileDigits: 10, flag: '🇩🇪' },
  { code: 'FR', dialCode: '+33', name: 'France', nameRo: 'Franța', mobileDigits: 9, flag: '🇫🇷' },
  { code: 'IT', dialCode: '+39', name: 'Italy', nameRo: 'Italia', mobileDigits: 9, flag: '🇮🇹' },
  { code: 'ES', dialCode: '+34', name: 'Spain', nameRo: 'Spania', mobileDigits: 9, flag: '🇪🇸' },
  { code: 'GB', dialCode: '+44', name: 'United Kingdom', nameRo: 'Regatul Unit', mobileDigits: 10, flag: '🇬🇧' },
  { code: 'NL', dialCode: '+31', name: 'Netherlands', nameRo: 'Olanda', mobileDigits: 9, flag: '🇳🇱' },
  { code: 'BE', dialCode: '+32', name: 'Belgium', nameRo: 'Belgia', mobileDigits: 9, flag: '🇧🇪' },
  { code: 'AT', dialCode: '+43', name: 'Austria', nameRo: 'Austria', mobileDigits: 10, flag: '🇦🇹' },
  { code: 'CH', dialCode: '+41', name: 'Switzerland', nameRo: 'Elveția', mobileDigits: 9, flag: '🇨🇭' },
  { code: 'PL', dialCode: '+48', name: 'Poland', nameRo: 'Polonia', mobileDigits: 9, flag: '🇵🇱' },
  { code: 'SE', dialCode: '+46', name: 'Sweden', nameRo: 'Suedia', mobileDigits: 9, flag: '🇸🇪' },
  { code: 'NO', dialCode: '+47', name: 'Norway', nameRo: 'Norvegia', mobileDigits: 8, flag: '🇳🇴' },
  { code: 'DK', dialCode: '+45', name: 'Denmark', nameRo: 'Danemarca', mobileDigits: 8, flag: '🇩🇰' },
  { code: 'FI', dialCode: '+358', name: 'Finland', nameRo: 'Finlanda', mobileDigits: 9, flag: '🇫🇮' },
  { code: 'CZ', dialCode: '+420', name: 'Czech Republic', nameRo: 'Cehia', mobileDigits: 9, flag: '🇨🇿' },
  { code: 'HU', dialCode: '+36', name: 'Hungary', nameRo: 'Ungaria', mobileDigits: 9, flag: '🇭🇺' },
  { code: 'PT', dialCode: '+351', name: 'Portugal', nameRo: 'Portugalia', mobileDigits: 9, flag: '🇵🇹' },
  { code: 'GR', dialCode: '+30', name: 'Greece', nameRo: 'Grecia', mobileDigits: 10, flag: '🇬🇷' },
  { code: 'IE', dialCode: '+353', name: 'Ireland', nameRo: 'Irlanda', mobileDigits: 9, flag: '🇮🇪' },
  { code: 'BG', dialCode: '+359', name: 'Bulgaria', nameRo: 'Bulgaria', mobileDigits: 9, flag: '🇧🇬' },
  { code: 'HR', dialCode: '+385', name: 'Croatia', nameRo: 'Croația', mobileDigits: 9, flag: '🇭🇷' },
  { code: 'SK', dialCode: '+421', name: 'Slovakia', nameRo: 'Slovacia', mobileDigits: 9, flag: '🇸🇰' },
  { code: 'SI', dialCode: '+386', name: 'Slovenia', nameRo: 'Slovenia', mobileDigits: 8, flag: '🇸🇮' },
  { code: 'LT', dialCode: '+370', name: 'Lithuania', nameRo: 'Lituania', mobileDigits: 8, flag: '🇱🇹' },
  { code: 'LV', dialCode: '+371', name: 'Latvia', nameRo: 'Letonia', mobileDigits: 8, flag: '🇱🇻' },
  { code: 'EE', dialCode: '+372', name: 'Estonia', nameRo: 'Estonia', mobileDigits: 7, flag: '🇪🇪' },
  { code: 'LU', dialCode: '+352', name: 'Luxembourg', nameRo: 'Luxemburg', mobileDigits: 9, flag: '🇱🇺' },
  { code: 'MD', dialCode: '+373', name: 'Moldova', nameRo: 'Moldova', mobileDigits: 8, flag: '🇲🇩' },
  { code: 'RS', dialCode: '+381', name: 'Serbia', nameRo: 'Serbia', mobileDigits: 8, flag: '🇷🇸' },
  { code: 'UA', dialCode: '+380', name: 'Ukraine', nameRo: 'Ucraina', mobileDigits: 9, flag: '🇺🇦' },
  
  // North America
  { code: 'US', dialCode: '+1', name: 'United States', nameRo: 'Statele Unite', mobileDigits: 10, flag: '🇺🇸' },
  { code: 'CA', dialCode: '+1', name: 'Canada', nameRo: 'Canada', mobileDigits: 10, flag: '🇨🇦' },
  { code: 'MX', dialCode: '+52', name: 'Mexico', nameRo: 'Mexic', mobileDigits: 10, flag: '🇲🇽' },
  
  // Middle East
  { code: 'AE', dialCode: '+971', name: 'United Arab Emirates', nameRo: 'Emiratele Arabe Unite', mobileDigits: 9, flag: '🇦🇪' },
  { code: 'SA', dialCode: '+966', name: 'Saudi Arabia', nameRo: 'Arabia Saudită', mobileDigits: 9, flag: '🇸🇦' },
  { code: 'IL', dialCode: '+972', name: 'Israel', nameRo: 'Israel', mobileDigits: 9, flag: '🇮🇱' },
  { code: 'TR', dialCode: '+90', name: 'Turkey', nameRo: 'Turcia', mobileDigits: 10, flag: '🇹🇷' },
  
  // Asia Pacific
  { code: 'AU', dialCode: '+61', name: 'Australia', nameRo: 'Australia', mobileDigits: 9, flag: '🇦🇺' },
  { code: 'NZ', dialCode: '+64', name: 'New Zealand', nameRo: 'Noua Zeelandă', mobileDigits: 9, flag: '🇳🇿' },
  { code: 'JP', dialCode: '+81', name: 'Japan', nameRo: 'Japonia', mobileDigits: 10, flag: '🇯🇵' },
  { code: 'CN', dialCode: '+86', name: 'China', nameRo: 'China', mobileDigits: 11, flag: '🇨🇳' },
  { code: 'KR', dialCode: '+82', name: 'South Korea', nameRo: 'Coreea de Sud', mobileDigits: 10, flag: '🇰🇷' },
  { code: 'SG', dialCode: '+65', name: 'Singapore', nameRo: 'Singapore', mobileDigits: 8, flag: '🇸🇬' },
  { code: 'IN', dialCode: '+91', name: 'India', nameRo: 'India', mobileDigits: 10, flag: '🇮🇳' },
  { code: 'TH', dialCode: '+66', name: 'Thailand', nameRo: 'Thailanda', mobileDigits: 9, flag: '🇹🇭' },
  { code: 'MY', dialCode: '+60', name: 'Malaysia', nameRo: 'Malaezia', mobileDigits: 9, flag: '🇲🇾' },
  
  // South America
  { code: 'BR', dialCode: '+55', name: 'Brazil', nameRo: 'Brazilia', mobileDigits: 11, flag: '🇧🇷' },
  { code: 'AR', dialCode: '+54', name: 'Argentina', nameRo: 'Argentina', mobileDigits: 10, flag: '🇦🇷' },
  { code: 'CL', dialCode: '+56', name: 'Chile', nameRo: 'Chile', mobileDigits: 9, flag: '🇨🇱' },
  
  // Africa
  { code: 'ZA', dialCode: '+27', name: 'South Africa', nameRo: 'Africa de Sud', mobileDigits: 9, flag: '🇿🇦' },
  { code: 'EG', dialCode: '+20', name: 'Egypt', nameRo: 'Egipt', mobileDigits: 10, flag: '🇪🇬' },
];

// Default country (Romania)
export const DEFAULT_COUNTRY_CODE = 'RO';

// Helper function to get country by code
export const getCountryByCode = (code: string): CountryPhoneData | undefined => {
  return COUNTRY_PHONE_CODES.find(country => country.code === code);
};

// Helper function to get country by dial code
export const getCountryByDialCode = (dialCode: string): CountryPhoneData | undefined => {
  return COUNTRY_PHONE_CODES.find(country => country.dialCode === dialCode);
};


export function countryName(country: CountryPhoneData, locale: string): string {
  try { return new Intl.DisplayNames([locale], {type:"region"}).of(country.code) || country.name; } catch { return locale === "ro" ? country.nameRo : country.name; }
}

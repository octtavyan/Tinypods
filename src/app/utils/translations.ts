export const translations = {
  en: {
    // Navigation
    adminPanel: "Admin Panel",
    viewWebsite: "View Website",
    logout: "Logout",
    
    // Auth
    login: "Login",
    signup: "Sign Up",
    email: "Email",
    password: "Password",
    name: "Name",
    loginButton: "Login",
    signupButton: "Sign Up",
    alreadyHaveAccount: "Already have an account?",
    dontHaveAccount: "Don't have an account?",
    
    // Admin Panel
    adminDashboard: "Admin Dashboard",
    editPage: "Edit Page",
    savePage: "Save Page",
    pageManagement: "Page Management",
    clickToEdit: "Click on any page to edit its content",
    
    // Page Editor
    editingPage: "Editing Page:",
    saveChanges: "Save Changes",
    backToPages: "Back to Pages",
    changesSaved: "Changes saved successfully!",
    errorSaving: "Error saving changes",
    
    // Section Titles
    heroSection: "Hero Section",
    modelsSection: "Models Section",
    featuresSection: "Features Section",
    footerSection: "Footer Section",
    
    // Common
    loading: "Loading...",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    add: "Add",
    upload: "Upload",
    
    // Footer
    termsConditions: "Terms & Conditions",
    privacyPolicy: "Privacy Policy",
    allRightsReserved: "All rights reserved.",
    
    // Models
    blackstar: "Black Star",
    bunky: "Bunkie",
    configure: "Configure",
    
    // Default Content
    heroHeading: "modern quality solutions",
    heroSubheading: "design-driven homes for modern life style",
    
    efficientTitle: "Efficient",
    efficientDescription: "Our modular homes are designed for maximum energy efficiency",
    
    healthyTitle: "Healthy",
    healthyDescription: "Built with eco-friendly materials for a healthy living environment",
    
    eightWeeksTitle: "8 weeks",
    eightWeeksDescription: "Fast delivery and installation in just 8 weeks",
    
    secureTitle: "Secure & Intelligent",
    secureDescription: "TINYPODS puts your wellness first. Wide windows link you with the outdoors, innovative lighting and blinds cater to your requirements and is defining the place to call your home",
    
    blackstarSize: "24 m² external footprint",
    blackstarDimensions: "3.2 × 7.5 m",
    blackstarDescription: "specifically build for your Garden Office/Air Bnb/Tiny Living",
    
    bunkySize: "19.2 m² external footprint",
    bunkyDimensions: "3.2 × 6 m",
    bunkyDescription: "specifically build for your Garden Office/Air Bnb/Tiny Living",
  },
  ro: {
    // Navigation
    adminPanel: "Panou Admin",
    viewWebsite: "Vizualizare Site",
    logout: "Deconectare",
    
    // Auth
    login: "Autentificare",
    signup: "Înregistrare",
    email: "Email",
    password: "Parolă",
    name: "Nume",
    loginButton: "Autentificare",
    signupButton: "Înregistrare",
    alreadyHaveAccount: "Ai deja un cont?",
    dontHaveAccount: "Nu ai un cont?",
    
    // Admin Panel
    adminDashboard: "Panou de Control Admin",
    editPage: "Editare Pagină",
    savePage: "Salvare Pagină",
    pageManagement: "Gestionare Pagini",
    clickToEdit: "Faceți clic pe orice pagină pentru a edita conținutul",
    
    // Page Editor
    editingPage: "Editare Pagină:",
    saveChanges: "Salvare Modificări",
    backToPages: "Înapoi la Pagini",
    changesSaved: "Modificările au fost salvate cu succes!",
    errorSaving: "Eroare la salvarea modificărilor",
    
    // Section Titles
    heroSection: "Secțiune Hero",
    modelsSection: "Secțiune Modele",
    featuresSection: "Secțiune Caracteristici",
    footerSection: "Secțiune Footer",
    
    // Common
    loading: "Se încarcă...",
    save: "Salvare",
    cancel: "Anulare",
    edit: "Editare",
    delete: "Ștergere",
    add: "Adăugare",
    upload: "Încărcare",
    
    // Footer
    termsConditions: "Termeni și Condiții",
    privacyPolicy: "Politica de Confidențialitate",
    allRightsReserved: "Toate drepturile rezervate.",
    
    // Models
    blackstar: "Black Star",
    bunky: "Bunkie",
    configure: "Configurare",
    
    // Default Content
    heroHeading: "soluții moderne de calitate",
    heroSubheading: "case cu design pentru un stil de viață modern",
    
    efficientTitle: "Eficient",
    efficientDescription: "Casele noastre modulare sunt proiectate pentru eficiență energetică maximă",
    
    healthyTitle: "Sănătos",
    healthyDescription: "Construite cu materiale ecologice pentru un mediu de viață sănătos",
    
    eightWeeksTitle: "8 săptămâni",
    eightWeeksDescription: "Livrare și instalare rapidă în doar 8 săptămâni",
    
    secureTitle: "Sigur și Inteligent",
    secureDescription: "TINYPODS pune bunăstarea ta pe primul loc. Ferestrele largi te conectează cu exteriorul, iluminatul inovator și jaluzelele se potrivesc cerințelor tale și definesc locul pe care îl poți numi acasă",
    
    blackstarSize: "32 mp",
    blackstarDimensions: "3.2m pe 10m pe 3.2m înălțime",
    blackstarDescription: "construit special pentru Biroul de Grădină/Air Bnb/Locuință Mică",
    
    bunkySize: "18 mp",
    bunkyDimensions: "3.2m pe 5m pe 3.2m înălțime",
    bunkyDescription: "construit special pentru Biroul de Grădină/Air Bnb/Locuință Mică",
  }
};

export type Language = 'en' | 'ro';
export type TranslationKey = keyof typeof translations.en;
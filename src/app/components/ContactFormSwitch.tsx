import { ContactModal } from "./ContactModal";
import { ContactModalV2 } from "./ContactModalV2";
import { useSiteSettings } from "../contexts/SiteSettingsContext";

interface ContactFormSwitchProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedModel?: string;
  preselectedConfig?: string;
}

export function ContactFormSwitch(props: ContactFormSwitchProps) {
  const { settings } = useSiteSettings();

  if (settings.activeFormType === "form2") {
    return <ContactModalV2 {...props} />;
  }

  // Default: form1 (classic)
  return <ContactModal {...props} />;
}

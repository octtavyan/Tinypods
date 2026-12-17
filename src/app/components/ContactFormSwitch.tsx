import { ContactModal } from "./ContactModal";
import { ContactModalV2 } from "./ContactModalV2";
import { useSiteSettings } from "../contexts/SiteSettingsContext";

interface ContactFormSwitchProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedAddons?: string[];
  preselectedModel?: string;
  preselectedConfig?: string;
  /** Restrict the model step to these model ids (empty/undefined = all enabled models). */
  allowedModelIds?: string[];
  /** modelId -> custom image url (e.g. from a promo). */
  imageOverrides?: Record<string, string>;
  /** Tagged onto the lead message so you can see which promo it came from. */
  promoName?: string;
}

export function ContactFormSwitch(props: ContactFormSwitchProps) {
  const { settings } = useSiteSettings();

  if (settings.activeFormType === "form2") {
    return <ContactModalV2 {...props} />;
  }

  // Default: form1 (classic)
  return <ContactModal {...props} />;
}


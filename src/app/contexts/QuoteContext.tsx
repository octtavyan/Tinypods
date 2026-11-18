import { createContext, useContext, useState, type ReactNode } from "react";
import { ContactFormSwitch } from "../components/ContactFormSwitch";
import { track } from "../utils/analytics";

interface QuoteCtx {
  /** Opens the existing enquiry/configurator flow, optionally preselecting a model by English name. */
  openQuote: (modelName?: string) => void;
}

const Ctx = createContext<QuoteCtx>({ openQuote: () => {} });
export const useQuote = () => useContext(Ctx);

/** One shared instance of the existing enquiry modal so every "Request a quote" CTA uses the same flow. */
export function QuoteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState<string | undefined>();
  return (
    <Ctx.Provider value={{ openQuote: (m) => { track("quote_cta_click", { model: m || "none" }); setModel(m); setOpen(true); } }}>
      {children}
      <ContactFormSwitch isOpen={open} onClose={() => setOpen(false)} preselectedModel={model} />
    </Ctx.Provider>
  );
}

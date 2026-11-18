import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getSection, getLocalizedContent } from '../utils/cms-data';
import { useLanguage } from './LanguageContext';

export interface ModelPrices {
  blackStarBasePriceVat: string;
  blackStarTurnkeyPriceVat: string;
  bunkyBasePriceVat: string;
  bunkyTurnkeyPriceVat: string;
}

interface ModelPricesContextType {
  prices: ModelPrices;
  loading: boolean;
}

const ModelPricesContext = createContext<ModelPricesContextType | undefined>(undefined);

const DEFAULT_PRICES: ModelPrices = {
  blackStarBasePriceVat: "€20,000",
  blackStarTurnkeyPriceVat: "€30,000",
  bunkyBasePriceVat: "€14,520",
  bunkyTurnkeyPriceVat: "€21,780"
};

export function ModelPricesProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const [prices, setPrices] = useState<ModelPrices>(DEFAULT_PRICES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadPrices = async () => {
      try {
        // Load BOTH model prices in parallel from model detail pages (single source of truth)
        const [blackStarData, bunkyData] = await Promise.all([
          getSection("black-star-detail", "Model Details"),
          getSection("bunky-detail", "Model Details")
        ]);

        if (!isMounted) return;

        if (blackStarData || bunkyData) {
          const blackStarContent = blackStarData ? getLocalizedContent(blackStarData, language) : null;
          const bunkyContent = bunkyData ? getLocalizedContent(bunkyData, language) : null;

          setPrices({
            blackStarBasePriceVat: blackStarContent?.baseStructurePriceVat || DEFAULT_PRICES.blackStarBasePriceVat,
            blackStarTurnkeyPriceVat: blackStarContent?.turnkeyPriceVat || DEFAULT_PRICES.blackStarTurnkeyPriceVat,
            bunkyBasePriceVat: bunkyContent?.baseStructurePriceVat || DEFAULT_PRICES.bunkyBasePriceVat,
            bunkyTurnkeyPriceVat: bunkyContent?.turnkeyPriceVat || DEFAULT_PRICES.bunkyTurnkeyPriceVat
          });
        }
      } catch (error) {
        console.error('Error loading model prices:', error);
        // Keep default prices on error
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPrices();

    return () => {
      isMounted = false;
    };
  }, [language]);

  return (
    <ModelPricesContext.Provider value={{ prices, loading }}>
      {children}
    </ModelPricesContext.Provider>
  );
}

export function useModelPrices() {
  const context = useContext(ModelPricesContext);
  if (context === undefined) {
    throw new Error('useModelPrices must be used within a ModelPricesProvider');
  }
  return context;
}

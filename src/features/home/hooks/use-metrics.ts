import { useEffect, useState } from "react";

import { useLanguage } from "@/shared/settings/settings";

import { getMetrics, Metric } from "../api/get-metrics";

export function useMetrics() {
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [loading, setLoading] = useState(true);
  const language = useLanguage(); // nomlar, birliklar va me'yorlar shu tilda

  useEffect(() => {
    getMetrics()
      .then(setMetrics)
      .finally(() => setLoading(false));
  }, [language]);

  return { metrics, loading };
}

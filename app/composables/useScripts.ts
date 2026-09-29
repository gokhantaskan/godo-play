import { useClarityScript, useGtag } from "#imports";

export function useScripts() {
  const { gtag } = useGtag();

  function initScripts() {
    const { onLoaded: onClarityLoaded } = useClarityScript();

    onClarityLoaded(() => {
      console.info("💎 Clarity loaded");
    });
  }

  function updateGtagConsent(granted: boolean) {
    gtag("consent", "update", {
      ad_user_data: granted ? "granted" : "denied",
      ad_personalization: granted ? "granted" : "denied",
      ad_storage: granted ? "granted" : "denied",
      analytics_storage: granted ? "granted" : "denied",
    });
  }

  return {
    initScripts,
    updateGtagConsent,
  };
}

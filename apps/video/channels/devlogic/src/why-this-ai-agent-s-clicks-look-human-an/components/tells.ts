/** The three automation tells: found in act 2, gone in act 4. Same rows both times. */
export const TELLS = [
  { name: "WebDriver flag", probe: "navigator.webdriver", found: "true", clean: "false" },
  { name: "DevTools protocol", probe: "CDP session attached", found: "detected", clean: "none" },
  { name: "Automation globals", probe: "window.cdc_*  ·  __playwright*", found: "found", clean: "absent" },
];

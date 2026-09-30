/**
 * Шрифти каналу (кл. 15 Конституції):
 * - Cormorant Garamond — великі заголовки, стампи, цитати (канцелярський, «рукописний» дух);
 * - EB Garamond — текст на папері, підписи, чіпи.
 * Міткується в корені (Root.tsx), щоб завантажуватися в будь-якій композиції каналу.
 */
import { loadFont as loadCormorant } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadEBGaramond } from "@remotion/google-fonts/EBGaramond";

loadCormorant("normal", {
  weights: ["300", "400", "500", "600", "700"],
  subsets: ["latin"],
});
loadCormorant("italic", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});
loadEBGaramond("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});
loadEBGaramond("italic", {
  weights: ["400", "500"],
  subsets: ["latin"],
});

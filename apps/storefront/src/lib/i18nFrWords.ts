import { addFrench } from "./i18n";
import { fr } from "./i18nFr";

/**
 * Loading this file gives getDictionary its French words. The server loads it
 * with what decides a page's language (lib/storeLocale); a browser only on a
 * French page (lib/StoreContext), so the shoppers of every other page don't
 * download them.
 */
addFrench(fr);

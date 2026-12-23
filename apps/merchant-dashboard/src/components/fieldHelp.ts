import { createContext } from "react";

/**
 * Whether the fields inside keep their hint behind a question mark beside the
 * label (HelpMark) instead of printed under the control — the editor's
 * inspector, where a narrow column holds a dozen fields. Off everywhere else.
 */
export const FieldHelpContext = createContext(false);

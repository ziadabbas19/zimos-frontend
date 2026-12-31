import { useState, type ComponentProps } from "react";
import { Modal } from "./Modal";

/**
 * A Modal around a form: once something in it is typed or picked, Escape and a
 * click beside it ask before it goes. The form's own Cancel does not.
 */
export function FormModal({ open, children, ...modal }: Omit<ComponentProps<typeof Modal>, "dirty">) {
  const [typed, setTyped] = useState(false);
  if (!open && typed) setTyped(false);
  return (
    <Modal {...modal} open={open} dirty={typed}>
      <div onChange={() => setTyped(true)}>{children}</div>
    </Modal>
  );
}

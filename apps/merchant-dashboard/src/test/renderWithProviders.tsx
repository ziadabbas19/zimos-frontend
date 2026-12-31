import type { ReactElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LocaleProvider, type Locale } from "@/i18n/LocaleContext";
import { ToastProvider } from "@/components/Toast";
import { LocationProbe } from "./LocationProbe";
import { SYSTEM_ROLE_PERMISSIONS } from "./systemRoles";
import { authMock, workspaceMock, type AuthMock, type WorkspaceMock } from "./mocks";

export interface RenderOptions {
  /** Initial URL for the MemoryRouter. */
  route?: string;
  /** Route pattern the page is mounted on (enables useParams). Omit to render `ui` as-is. */
  path?: string;
  /** Forces the dashboard language (LocaleProvider reads it from storage on mount). */
  locale?: Locale;
  auth?: Partial<AuthMock>;
  workspace?: Partial<WorkspaceMock>;
}

export function currentPath(): string {
  return screen.getByTestId("location").textContent ?? "";
}

export function renderWithProviders(
  ui: ReactElement,
  { route = "/", path, locale = "en", auth, workspace }: RenderOptions = {}
) {
  localStorage.setItem("zimos.locale", locale);
  if (auth) Object.assign(authMock, auth);
  if (workspace) Object.assign(workspaceMock, workspace);
  // A store given with a system role gets what the store list sends for that role.
  const store = workspaceMock.currentWorkspace;
  if (store?.role && !store.permissions && SYSTEM_ROLE_PERMISSIONS[store.role]) {
    workspaceMock.currentWorkspace = { ...store, permissions: [...SYSTEM_ROLE_PERMISSIONS[store.role]] };
  }

  const user = userEvent.setup();
  const content = path ? (
    <Routes>
      <Route path={path} element={ui} />
      <Route path="*" element={null} />
    </Routes>
  ) : (
    ui
  );

  const result = render(
    <MemoryRouter initialEntries={[route]}>
      <LocaleProvider>
        <ToastProvider>
          {content}
          <LocationProbe />
        </ToastProvider>
      </LocaleProvider>
    </MemoryRouter>
  );
  return { user, ...result };
}

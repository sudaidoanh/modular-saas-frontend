import { APP_ROUTES } from "~/core/constants";
import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { LoginView } from "~/domains/identity/LoginView";

export function meta() {
  return buildAdminSeoMeta("Sign In");
}

export default function LoginRoute() {
  return <LoginView redirectTo={APP_ROUTES.HOME} />;
}

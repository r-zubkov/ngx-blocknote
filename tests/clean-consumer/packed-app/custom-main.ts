import {
  bootstrapApplication,
  provideClientHydration,
} from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { CustomSchemaApp, routes } from "./custom-shell";

bootstrapApplication(CustomSchemaApp, {
  providers: [provideRouter(routes), provideClientHydration()],
}).catch((error: unknown) => {
  console.error(error);
});

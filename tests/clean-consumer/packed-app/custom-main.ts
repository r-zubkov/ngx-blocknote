import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { appConfig } from "./app.config";
import { CustomSchemaApp, routes } from "./custom-shell";

bootstrapApplication(CustomSchemaApp, {
  providers: [provideRouter(routes), ...appConfig.providers],
}).catch((error: unknown) => {
  console.error(error);
});

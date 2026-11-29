import {
  bootstrapApplication,
  type BootstrapContext,
} from "@angular/platform-browser";
import { provideServerRendering } from "@angular/platform-server";
import { provideRouter } from "@angular/router";
import { appConfig } from "./app.config";
import { CustomSchemaApp, routes } from "./custom-shell";

export default function bootstrap(context: BootstrapContext) {
  return bootstrapApplication(
    CustomSchemaApp,
    {
      providers: [
        provideServerRendering(),
        provideRouter(routes),
        ...appConfig.providers,
      ],
    },
    context,
  );
}

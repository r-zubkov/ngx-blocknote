import {
  bootstrapApplication,
  provideClientHydration,
  type BootstrapContext,
} from "@angular/platform-browser";
import { provideServerRendering } from "@angular/platform-server";
import { HydrationFixture } from "./hydration-fixture";

export default function bootstrap(context: BootstrapContext) {
  return bootstrapApplication(
    HydrationFixture,
    { providers: [provideServerRendering(), provideClientHydration()] },
    context,
  );
}

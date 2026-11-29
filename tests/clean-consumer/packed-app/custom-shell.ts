import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { RouterLink, RouterOutlet, type Routes } from "@angular/router";
import { CustomSchemaEditor } from "./custom-schema";

@Component({
  template: `<h1>Home</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Home {}

export const routes: Routes = [
  { path: "", component: CustomSchemaEditor },
  { path: "home", component: Home },
];

@Component({
  selector: "app-root",
  imports: [RouterLink, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav>
      <a routerLink="/">Editor</a>
      <a routerLink="/home">Home</a>
    </nav>
    <router-outlet />
    <button type="button" (click)="sampleViews()">Count attached views</button>
    <output>Attached views: {{ views() }}</output>
  `,
})
export class CustomSchemaApp {
  private readonly application = inject(ApplicationRef);
  protected readonly views = signal<number | undefined>(undefined);

  protected sampleViews(): void {
    this.views.set(this.application.viewCount);
  }
}

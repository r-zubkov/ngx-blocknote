import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  type AfterViewChecked,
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
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection -- An eager test shell detects global checks even when only an editor view is dirty.
  changeDetection: ChangeDetectionStrategy.Eager,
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
export class CustomSchemaApp implements AfterViewChecked {
  private readonly application = inject(ApplicationRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private checks = 0;
  protected readonly views = signal<number | undefined>(undefined);

  ngAfterViewChecked(): void {
    this.host.nativeElement.setAttribute(
      "data-shell-checks",
      String(++this.checks),
    );
  }

  protected sampleViews(): void {
    this.views.set(this.application.viewCount);
  }
}

import { Component, signal } from "@angular/core";
import { BlockNoteEditor } from "@blocknote/core";
import { NgxBlockNoteComponent } from "@r-zubkov/ngx-blocknote";

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent],
  template: `
    <ngx-blocknote [editor]="editor" [editable]="editable()" />
    <button (click)="editable.set(false)">Make read-only</button>
    <output data-testid="mount-count">{{ mounts() }}</output>
  `,
})
export class HydrationFixture {
  readonly mounts = signal(0);
  readonly editable = signal(true);
  readonly editor = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Hydrated editor" }],
  });

  constructor() {
    const mount = this.editor.mount.bind(this.editor);
    this.editor.mount = (...args) => {
      mount(...args);
      this.mounts.update((count) => count + 1);
    };
  }
}

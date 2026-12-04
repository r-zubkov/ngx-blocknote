import type { NgxBlockNoteComponent } from "@r-zubkov/ngx-blocknote";
import type { createCustomEditor } from "./custom-schema";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Assert<T extends true> = T;

type Editor = ReturnType<typeof createCustomEditor>;
type Block = Editor["document"][number];
type Alert = Extract<Block, { type: "alert" }>;
type Layout = Extract<Block, { type: "layout" }>;
type Mention = Extract<Alert["content"][number], { type: "mention" }>;
type Text = Extract<Alert["content"][number], { type: "text" }>;
type Host = NgxBlockNoteComponent<
  Editor["schema"]["blockSchema"],
  Editor["schema"]["inlineContentSchema"],
  Editor["schema"]["styleSchema"]
>;
type Change = Parameters<Host["contentChange"]["emit"]>[0];

export type CustomSchemaTypeChecks = [
  Assert<Equal<Block["type"], "paragraph" | "alert" | "layout">>,
  Assert<Equal<Alert["props"]["tone"], "info" | "warning">>,
  Assert<Equal<Layout["content"], undefined>>,
  Assert<Equal<Mention["props"]["label"], string>>,
  Assert<Equal<Text["styles"]["emphasis"], string | undefined>>,
  Assert<Equal<Change["editor"], Editor>>,
];

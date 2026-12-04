import js from "@eslint/js";
import angular from "angular-eslint";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const restrictedImports = [
  {
    regex: "^zone\\.js(?:/|$)",
    message: "Use Angular 22 zoneless.",
  },
  {
    group: ["@angular/core"],
    importNames: ["NgZone", "provideZoneChangeDetection"],
    message: "Use Angular 22 zoneless.",
  },
  {
    regex:
      "^(?:react(?:-[^/]+)?|@types/react(?:-[^/]+)?|@tiptap/react|@blocknote/(?!core(?:/|$))[^/]+|@taiga-ui/[^/]+|@angular/(?:material(?:-experimental)?|cdk(?:-experimental)?))(?:/|$)",
    message: "Keep the adapter independent of React and UI libraries.",
  },
  {
    regex:
      "^(?:@r-zubkov/ngx-blocknote/|@[^/]+/[^/]+/(?:src|dist|types)(?:/|$)|[^@./][^/]*/(?:src|dist|types)(?:/|$))",
    message: "Import from a public package entry point.",
  },
];

export default defineConfig(
  globalIgnores(["dist/**", "out-tsc/**"]),
  {
    files: ["**/*.ts"],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.createProcessor(),
    rules: {
      "no-restricted-imports": ["error", { patterns: restrictedImports }],
    },
  },
  {
    files: ["tests/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...restrictedImports,
            {
              regex: "^(?:\\.\\./)+src(?:/|$)",
              message: "Use the ngx-blocknote package entry point in fixtures.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.html"],
    extends: [...angular.configs.templateRecommended],
  },
);

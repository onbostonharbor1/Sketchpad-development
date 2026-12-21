# Architecture

The app uses modern browser JavaScript ES modules and an ordinary HTML/CSS interface, compatible with Sketchpad's general browser/Node environment without requiring its dependencies. Sketchpad's package.json and Ideabook test were examined before design. The new project intentionally does not reuse or modify existing Sketchpad code.

- src/model.js: records, notebook hierarchy, stable IDs, links, validation and search. No DOM.
- src/storage.js: persistence and versioned JSON backup/import. No UI.
- src/app.js: standalone interface, form handling, search, dialogs and safe Markdown preview.
- serve.mjs: dependency-free loopback static server.
- tests: model/storage regression tests and optional browser smoke test.

Data version 1 contains records, notes and undirected links. Notebook entries refer to a parent ID and must obey the type hierarchy. Deleting a notebook branch removes its descendants and relationships, but not outside linked records. The original gallery scripts and figure code remain in their original location; source references are strings. Attachments are embedded data URLs for portable backups. The storage adapter is replaceable.

Future integration should replace the standalone shell and storage adapter only after reviewing actual Sketchpad Home/To-Do/Errors conventions. Keep migration code explicit, reversible and tested.

# Local teacher demo
Use the seeded DynamoDB Local database and Docker Desktop. Stop the previous SAM server and Vite. From the repository root start the backend with `node teacher-start.mjs`. This creates a temporary teacher code, prints it locally and launches SAM. Keep the code private. Restart the launcher to rotate it. In a second terminal run `npm.cmd run sam-ui`.

Use Teacher sign-in on the parent page. The code is for one local school, not a production identity system. It stays in React memory. The staff endpoint rejects requests outside the local SAM environment. Use Cognito and school membership checks before enabling any cloud writes.

Try W05 on 19 December 2026, Classes 1 through 8, cancel regular classes, replacing W01. Enter matching English and Hindi text. Check the preview, publish, then view as parent. Class 5 should be cancelled. Class 9 should still start at 10. Publishing persists, so choose a fresh reference and an unused date for subsequent demos. Only add a replacement reference when the original applies on that date.

This pilot supports single-day changes to original notices. It blocks ambiguous outcomes. Drafts remain in the form until publication. The local DynamoDB transaction writes a notice and advances a revision together. Every new publication needs a matching preview.

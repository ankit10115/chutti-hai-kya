# Chutti Hai Kya?

A school-notice checker for families at a fictional Ranchi school. Parents can check how a notice affects a specific class and date. All notices are illustrative.

## Winter Hacks demo

Start with the [teacher demo instructions](https://github.com/ankit10115/chutti-hai-kya/blob/feature/teacher-preview/TEACHER.md) on the `feature/teacher-preview` branch. Check out that branch before running the commands. Follow [DynamoDB Local setup](https://github.com/ankit10115/chutti-hai-kya/blob/feature/teacher-preview/DATABASE.md) to start and seed the database, then use `node teacher-start.mjs` for SAM and `npm.cmd run sam-ui` in a second terminal for the website.

The recorded flow uses manual teacher entry. It runs locally with AWS SAM CLI and DynamoDB Local. An AWS account and Amazon Bedrock are optional for this demo. Sign in as a teacher before recording so the temporary teacher code stays off-screen.

1. Show fictional notice **W05** for **19 December 2026**. It cancels regular classes for Classes 1–8 and replaces W01 for those classes that day.
2. In the parent view, check both siblings on 19 December. **Class 5 is cancelled** and **Class 9 still starts at 10:00 am IST**.
3. In a separate PowerShell terminal, make a fresh request to the SAM API and show `dynamodb` and `closed` in the output.

   ```powershell
   $result = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3000/status?school=pine&grade=5&date=2026-12-19'
   $result.Headers['X-Notice-Source']
   ($result.Content | ConvertFrom-Json).status
   ```

If W05 was already published, show the saved notice and check both classes again. Publishing persists in DynamoDB Local.

## Windows quick start for the fixture-only parent lookup on `main`
In the folder with package.json, using Node 24, run:

    npm.cmd ci
    npm.cmd test
    npm.cmd run dev

Open the Vite link. Compare Classes 5 and 9 on 18 December 2026. Expand notices W02 and W01. Try December 20 to see how missing instructions are handled.

## Local AWS SAM test
Stop Vite with Ctrl+C. Start Docker Desktop. Run in the project root:

    sam local start-api

Leave that terminal open. In a second PowerShell terminal at the same folder run:

    npm.cmd run sam-ui

Open the new Vite link and change the class. Check for GET /status and HTTP 200 in the SAM terminal. The normal dev command calls the same handler directly in Node. The sam-ui command routes requests through SAM on port 3000.

The production build needs a same-origin /status API. The linked teacher demo branch adds local teacher sign-in, publishing and DynamoDB Local. Bedrock photo extraction is optional on that branch. Only one level of reviewed amendments is supported. No real notices or official data are used.

AI assistance: ChatGPT / Codex generated this starter,  sample data, tests and documentation. Update attribution and actual verification results before submission.

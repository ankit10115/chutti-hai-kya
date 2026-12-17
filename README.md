# Chutti Hai Kya?
Day 1 parent lookup for a fictional Ranchi school. All records are illustrative. The school and sample dates are fixed for the demo.

## Windows quick start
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

The production build needs a same-origin /status API. Publishing, sign-in, DynamoDB, audio and AI are future work. Only one level of reviewed amendments is supported. No real notices or official data are used.

AI assistance: ChatGPT / Codex generated this starter, including code, sample data, tests and documentation. Update attribution and actual verification results before submission.

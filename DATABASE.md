# Day 2 · DynamoDB Local for Windows
From the folder containing template.yaml, stop the old SAM process. Keep Docker Desktop running. Install the backend packages once with npm.cmd ci --prefix backend.

Start the local database once:

    docker run -d --name chutti-db -p 127.0.0.1:8000:8000 -v chutti-data:/home/dynamodblocal/data amazon/dynamodb-local -jar DynamoDBLocal.jar -sharedDb -dbPath ./data

If the container exists and is stopped, run docker start chutti-db. If it is already running, skip this step. If a volume permission error occurs, inspect docker logs chutti-db and use a writable volume.

    node backend/seed-local.mjs
    sam local start-api --env-vars local-db.json

In a second terminal run npm.cmd run sam-ui. Switch grades 5 and 9 on December 18. In another PowerShell tab check the response header and body:

    $result = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3000/status?school=pine&grade=5&date=2026-12-18'
    $result.Headers['X-Notice-Source']
    $result.Content

Expect dynamodb and closed. SAM reaches the database through Docker Desktop's host.docker.internal. If the local endpoint cannot be reached, check Docker networking. Seed inserts missing items only. This exercise uses local test credentials. It creates no AWS cloud resources. The normal npm.cmd run dev and default SAM command still use fixtures. To stop the DB run docker stop chutti-db.

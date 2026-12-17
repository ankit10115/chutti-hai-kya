import {CreateTableCommand, DynamoDBClient, waitUntilTableExists} from '@aws-sdk/client-dynamodb'
import {DynamoDBDocumentClient, PutCommand} from '@aws-sdk/lib-dynamodb'
import {notices} from './index.mjs'
import {localOptions} from './store.mjs'

const client = new DynamoDBClient(localOptions('http://127.0.0.1:8000'))
const database = DynamoDBDocumentClient.from(client)
const TableName = 'ChuttiNotices'
try {
  await client.send(new CreateTableCommand({
    TableName,
    KeySchema:[{AttributeName:'school',KeyType:'HASH'},{AttributeName:'id',KeyType:'RANGE'}],
    AttributeDefinitions:['school','id'].map(AttributeName => ({AttributeName,AttributeType:'S'})),
    ProvisionedThroughput:{ReadCapacityUnits:5,WriteCapacityUnits:5}
  }))
} catch (error) {
  if (error.name !== 'ResourceInUseException') throw error
}
await waitUntilTableExists({client,maxWaitTime:40,minDelay:1,maxDelay:4},{TableName})
for (const Item of notices) {
  try {
    await database.send(new PutCommand({TableName,Item,ConditionExpression:'attribute_not_exists(id)'}))
    console.log('Added',Item.id)
  } catch (error) {
    if (error.name !== 'ConditionalCheckFailedException') throw error
    console.log('Already exists',Item.id)
  }
}

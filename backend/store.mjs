import {DynamoDBClient} from '@aws-sdk/client-dynamodb'
import {DynamoDBDocumentClient, QueryCommand, GetCommand, TransactWriteCommand} from '@aws-sdk/lib-dynamodb'

export function localOptions(endpoint) {
  return {
    endpoint, region:'ap-south-1', maxAttempts:1,
    credentials:{accessKeyId:'local',secretAccessKey:'local'}
  }
}

let database
function db() {
  const endpoint = process.env.LOCAL_DB_URL
  const options = endpoint ? localOptions(endpoint) : {}
  database ??= DynamoDBDocumentClient.from(new DynamoDBClient(options))
  return database
}

export async function readPublished(school) {
  const records = []
  let cursor
  do {
    const page = await db().send(new QueryCommand({
      TableName:process.env.NOTICE_TABLE,
      KeyConditionExpression:'school = :school',
      FilterExpression:'#review = :published',
      ExpressionAttributeNames:{'#review':'review'},
      ExpressionAttributeValues:{':school':school, ':published':'published'},
      ConsistentRead:true,
      ExclusiveStartKey:cursor
    }))
    for (const item of page.Items ?? []) {
      const {school,id,first,last,start,end,review,action,time,text,replaces} = item
      records.push({school,id,first,last,start,end,review,action,time,text,replaces})
    }
    cursor = page.LastEvaluatedKey
  } while (cursor)
  return records
}

const revisionKey = {school:'pine',id:'#revision'}

export async function revision() {
  const {Item} = await db().send(new GetCommand({
    TableName:process.env.NOTICE_TABLE, Key:revisionKey, ConsistentRead:true
  }))
  return Item?.revision ?? 0
}

export async function publish(Item, expected) {
  const TableName = process.env.NOTICE_TABLE
  await db().send(new TransactWriteCommand({
    TransactItems:[
      {Put:{TableName, Item, ConditionExpression:'attribute_not_exists(id)'}},
      {Update:{
        TableName, Key:revisionKey,
        UpdateExpression:'SET #rev = :next',
        ConditionExpression:'attribute_not_exists(#rev) OR #rev = :expected',
        ExpressionAttributeNames:{'#rev':'revision'},
        ExpressionAttributeValues:{':expected':expected, ':next':expected+1}
      }}
    ]
  }))
}

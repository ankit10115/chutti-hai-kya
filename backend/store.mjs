import {DynamoDBClient} from '@aws-sdk/client-dynamodb'
import {DynamoDBDocumentClient, QueryCommand} from '@aws-sdk/lib-dynamodb'

export function localOptions(endpoint) {
  return {
    endpoint, region:'ap-south-1', maxAttempts:1,
    credentials:{accessKeyId:'local',secretAccessKey:'local'}
  }
}

let database
export async function readPublished(school) {
  const endpoint = process.env.LOCAL_DB_URL
  const options = endpoint ? localOptions(endpoint) : {}
  database ??= DynamoDBDocumentClient.from(new DynamoDBClient(options))
  const records = []
  let cursor
  do {
    const page = await database.send(new QueryCommand({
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

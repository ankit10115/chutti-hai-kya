import {defineConfig} from 'vite'
import {handler} from './backend/index.mjs'

export default defineConfig(({mode}) => {
  if (mode === 'sam') return {server:{proxy:{'/staff':'http://127.0.0.1:3000','/status':'http://127.0.0.1:3000'}}}
  return {
    plugins:[{
      name:'local-lambda',
      configureServer(server) {
        server.middlewares.use('/status', async (req,res) => {
          const url = new URL(req.url,'http://localhost')
          const result = await handler({queryStringParameters:Object.fromEntries(url.searchParams)})
          res.writeHead(result.statusCode, result.headers)
          res.end(result.body)
        })
      }
    }]
  }
})

'use strict';
// Exercise the actual installed SDKs. Every request terminates on loopback.
const assert = require('node:assert/strict');
const http = require('node:http');
const {once} = require('node:events');
const {createRequire} = require('node:module');
const path = require('node:path');
const {owner} = require('./installed.cjs');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const storage = owner(root,'@google-cloud/storage');
const {Storage} = root('@google-cloud/storage');
const {Gaxios} = storage('gaxios');
const data = Buffer.from([0,255,13,10,34,1,128]);
const pages = [];
let uploads = 0, gets = 0;

async function handle(req, res) {
  const url = new URL(req.url,'http://localhost');
  const json = object => {
    res.setHeader('content-type','application/json');
    res.end(JSON.stringify(object));
  };
  if (url.pathname.startsWith('/computeMetadata/v1/')) {
    assert.equal(req.headers['metadata-flavor'],'Google');
    res.setHeader('Metadata-Flavor','Google');
    if (url.pathname.endsWith('/project-id')) return res.end('fixture');
    if (url.pathname.endsWith('/token')) return json({access_token:'local',expires_in:3600,token_type:'Bearer'});
    return res.end('{"numericProjectId":3279739563200103600}');
  }
  if (url.pathname === '/oauth') {
    let body = '';
    for await (const chunk of req) body += chunk;
    assert.equal(new URLSearchParams(body).get('refresh_token'),'a+b=c');
    return json({access_token:'fresh',expires_in:3600});
  }
  if (url.pathname === '/agent') {
    if (++gets === 1) res.statusCode = 503;
    return json({ok:gets === 2});
  }
  assert.equal(req.headers.authorization,'Bearer fixture');
  if (req.method === 'POST') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    assert.equal(url.searchParams.get('uploadType'),'multipart');
    assert.equal(url.searchParams.get('name'),'folder/a #1.pdf');
    const bytes = Buffer.concat(chunks);
    const boundary = req.headers['content-type'].split('boundary=')[1].replaceAll('"','');
    const part = bytes.indexOf('\r\n\r\n',bytes.indexOf('--'+boundary,2));
    assert.ok(part > 0);
    assert.deepEqual(bytes.subarray(part+4,bytes.indexOf('\r\n--'+boundary,part)),data);
    uploads++;
    return json({name:'folder/a #1.pdf'});
  }
  assert.equal(url.pathname,'/storage/v1/b/fixture/o');
  const page = url.searchParams.get('pageToken');
  pages.push(page);
  if (page === 'last') return json({items:[{name:'two'}]});
  if (page === 'middle') return json({items:[],nextPageToken:'last'});
  assert.equal(page,null);
  return json({items:[{name:'one'}],nextPageToken:'middle'});
}

async function main() {
  const server = http.createServer((req,res) => {
    handle(req,res).catch(error => { console.error(error); process.exitCode = 1; res.writeHead(400); res.end(); });
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const agent = new http.Agent({keepAlive:true, maxSockets:1});
  try {
    delete process.env.GCE_METADATA_IP;
    process.env.GCE_METADATA_HOST = url;
    const auths = [owner(root,'google-auth-library'),
      owner(owner(owner(root,'@google-cloud/firestore-api'),'google-gax'),'google-auth-library')];
    const client = new Gaxios({agent,noProxy:['*']});
    const response = await client.request({url:url+'/agent',retry:true,retryConfig:{retryDelay:0,maxRetryDelay:0}});
    assert.equal(response.data.ok,true);
    assert.equal(gets,2);
    for (const load of auths) {
      const metadata = load('gcp-metadata');
      const {Compute,GoogleAuth,OAuth2Client} = load('./');
      metadata.resetIsAvailableCache();
      assert.equal((await metadata.instance()).numericProjectId.valueOf(),'3279739563200103600');
      assert.equal(await new GoogleAuth().getGCEProjectId(),'fixture');
      assert.equal((await new Compute().getAccessToken()).token,'local');
      const oauth = new OAuth2Client({clientId:'client',clientSecret:'fixture',endpoints:{oauth2TokenUrl:url+'/oauth'}});
      oauth.setCredentials({refresh_token:'a+b=c'});
      assert.equal((await oauth.getAccessToken()).token,'fresh');
    }
    const sdk = new Storage({projectId:'fixture',apiEndpoint:url,useAuthWithCustomEndpoint:true,
      retryOptions:{autoRetry:false}});
    sdk.authClient.authorizeRequest = async options => ({
      ...options,headers:{...options.headers,authorization:'Bearer fixture'},
    });
    const bucket = sdk.bucket('fixture');
    await bucket.file('folder/a #1.pdf').save(data,{resumable:false,validation:false,contentType:'application/pdf'});
    assert.equal(uploads,1);
    const [files] = await bucket.getFiles({prefix:'folder/'});
    assert.deepEqual(files.map(file => file.name),['one','two']);
    assert.deepEqual(pages,[null,'middle','last']);
    console.log('Google HTTP: agent retry, OAuth, metadata, multipart bytes and three-page listing passed');
  } finally {
    agent.destroy();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

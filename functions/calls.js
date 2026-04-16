const LIST_NAME = 'call-log';

async function ensureSyncListExists(client, syncServiceSid) {
  try {
    await client.sync.v1.services(syncServiceSid).syncLists(LIST_NAME).fetch();
  } catch (err) {
    if (err.status === 404) {
      await client.sync.v1.services(syncServiceSid).syncLists.create({ uniqueName: LIST_NAME });
    } else {
      throw err;
    }
  }
}

// GET /calls — fetch last 50 call log entries from Sync List
exports.handler = async function (context, event, callback) {
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  try {
    await ensureSyncListExists(client, syncServiceSid);
    const items = await client.sync.v1
      .services(syncServiceSid)
      .syncLists(LIST_NAME)
      .syncListItems.list({ order: 'desc', pageSize: 50 });
    response.setStatusCode(200);
    response.setBody(items.map((i) => i.data));
    callback(null, response);
  } catch (err) {
    console.error('calls GET error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.message });
    callback(null, response);
  }
};

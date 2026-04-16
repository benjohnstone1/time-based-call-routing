const MAP_NAME = 'routing-config';

async function ensureSyncMapExists(client, syncServiceSid) {
  try {
    await client.sync.v1.services(syncServiceSid).syncMaps(MAP_NAME).fetch();
  } catch (err) {
    if (err.status === 404) {
      await client.sync.v1.services(syncServiceSid).syncMaps.create({ uniqueName: MAP_NAME });
    } else {
      throw err;
    }
  }
}

async function fetchSyncItem(client, syncServiceSid, key) {
  try {
    const item = await client.sync.v1
      .services(syncServiceSid)
      .syncMaps(MAP_NAME)
      .syncMapItems(key)
      .fetch();
    return item.data;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

// GET /config — returns both hours and forwarding from Sync Map
exports.handler = async function (context, event, callback) {
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  try {
    await ensureSyncMapExists(client, syncServiceSid);
    const [hours, forwarding] = await Promise.all([
      fetchSyncItem(client, syncServiceSid, 'hours'),
      fetchSyncItem(client, syncServiceSid, 'forwarding'),
    ]);
    response.setStatusCode(200);
    response.setBody({ hours, forwarding });
    callback(null, response);
  } catch (err) {
    console.error('config GET error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.moreInfo || err.message });
    callback(null, response);
  }
};

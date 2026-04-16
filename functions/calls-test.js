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

// POST /calls-test — push a fake call entry into Sync List for UI testing
exports.handler = async function (context, event, callback) {
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  try {
    await ensureSyncListExists(client, syncServiceSid);
    const entry = {
      timestamp: new Date().toISOString(),
      callSid: `TEST-${Date.now()}`,
      caller: event.caller || '+15550001234',
      routedTo: event.routedTo || 'ai',
      forwardingNumber: event.forwardingNumber || null,
      forwardingLabel: event.forwardingLabel || null,
    };
    await client.sync.v1
      .services(syncServiceSid)
      .syncLists(LIST_NAME)
      .syncListItems.create({ data: entry });
    response.setStatusCode(200);
    response.setBody({ ok: true, entry });
    callback(null, response);
  } catch (err) {
    console.error('calls-test error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.message });
    callback(null, response);
  }
};

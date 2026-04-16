const LIST_NAME = 'call-log';

// POST /calls-clear — delete all items from the Sync List
exports.handler = async function (context, event, callback) {
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  try {
    const items = await client.sync.v1
      .services(syncServiceSid)
      .syncLists(LIST_NAME)
      .syncListItems.list({ pageSize: 100 });

    await Promise.all(
      items.map((item) =>
        client.sync.v1
          .services(syncServiceSid)
          .syncLists(LIST_NAME)
          .syncListItems(item.index)
          .remove()
      )
    );

    response.setStatusCode(200);
    response.setBody({ cleared: items.length });
    callback(null, response);
  } catch (err) {
    // If list doesn't exist yet, nothing to clear
    if (err.status === 404) {
      response.setStatusCode(200);
      response.setBody({ cleared: 0 });
      return callback(null, response);
    }
    console.error('calls-clear error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.message });
    callback(null, response);
  }
};

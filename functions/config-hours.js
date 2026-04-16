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

async function upsertSyncItem(client, syncServiceSid, key, data) {
  try {
    await client.sync.v1
      .services(syncServiceSid)
      .syncMaps(MAP_NAME)
      .syncMapItems.create({ key, data });
  } catch (createErr) {
    if (createErr.status === 409 || createErr.code === 54208) {
      await client.sync.v1
        .services(syncServiceSid)
        .syncMaps(MAP_NAME)
        .syncMapItems(key)
        .update({ data });
    } else {
      throw createErr;
    }
  }
}

exports.handler = async function (context, event, callback) {
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  const { startTime, endTime, days, timezone, enabled } = event;

  if (!startTime || !endTime || !days || !timezone) {
    response.setStatusCode(400);
    response.setBody({ error: 'startTime, endTime, days, and timezone are required' });
    return callback(null, response);
  }

  try {
    await ensureSyncMapExists(client, syncServiceSid);
    const parsedDays = typeof days === 'string' ? JSON.parse(days) : days;
    await upsertSyncItem(client, syncServiceSid, 'hours', {
      startTime,
      endTime,
      days: parsedDays,
      timezone,
      enabled: enabled === true || enabled === 'true',
    });
    response.setStatusCode(200);
    response.setBody({ success: true });
    callback(null, response);
  } catch (err) {
    console.error('config-hours error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.moreInfo || err.message });
    callback(null, response);
  }
};

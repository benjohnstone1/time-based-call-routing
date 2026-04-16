const { DateTime } = require("luxon");

const MAP_NAME = "routing-config";
const LIST_NAME = "call-log";

async function fetchSyncItem(client, syncServiceSid, mapName, key) {
  try {
    const item = await client.sync.v1
      .services(syncServiceSid)
      .syncMaps(mapName)
      .syncMapItems(key)
      .fetch();
    return item.data;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

function isWithinBypassWindow(hours) {
  if (!hours || !hours.enabled) return false;

  const { startTime, endTime, days, timezone } = hours;
  const now = DateTime.now().setZone(timezone);
  const currentDay = now.weekday % 7; // luxon: 1=Mon..7=Sun → 0=Sun..6=Sat

  if (!days.includes(currentDay)) return false;

  const [startH, startM] = startTime.split(":").map(Number);
  const [endH, endM] = endTime.split(":").map(Number);

  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  const nowMinutes = now.hour * 60 + now.minute;

  return nowMinutes >= startMinutes && nowMinutes < endMinutes;
}

async function logCallToSync(client, syncServiceSid, entry) {
  try {
    try {
      await client.sync.v1
        .services(syncServiceSid)
        .syncLists(LIST_NAME)
        .fetch();
    } catch (err) {
      if (err.status === 404) {
        await client.sync.v1
          .services(syncServiceSid)
          .syncLists.create({ uniqueName: LIST_NAME });
      }
    }
    await client.sync.v1
      .services(syncServiceSid)
      .syncLists(LIST_NAME)
      .syncListItems.create({ data: entry });
  } catch (err) {
    console.error("Failed to log call to Sync:", err.message);
  }
}

exports.handler = async function (context, event, callback) {
  const twiml = new Twilio.twiml.VoiceResponse();
  const client = context.getTwilioClient();
  const syncServiceSid = context.SYNC_SERVICE_SID;

  const timestamp = new Date().toISOString();
  const caller = event.From || "Unknown";
  const callSid = event.CallSid || null;

  let routedTo = "error";
  let forwardingNumber = null;
  let forwardingLabel = null;

  try {
    const [hours, forwarding] = await Promise.all([
      fetchSyncItem(client, syncServiceSid, MAP_NAME, "hours"),
      fetchSyncItem(client, syncServiceSid, MAP_NAME, "forwarding"),
    ]);

    if (isWithinBypassWindow(hours)) {
      routedTo = "staff";
      forwardingNumber = forwarding?.phoneNumber || null;
      forwardingLabel = forwarding?.label || null;
      const dest = forwarding
        ? `${forwarding.label ? forwarding.label + " at " : ""}${forwarding.phoneNumber}`
        : "our staff";
      twiml.say(
        { voice: "Polly.Joanna" },
        `Thank you for calling. We will now forward your call to ${dest}. Please hold.`,
      );
    } else {
      routedTo = "ai";
      twiml.say(
        { voice: "Polly.Joanna" },
        `Thank you for calling. We will now connect you to our AI voice agent. Please hold.`,
      );
    }
  } catch (err) {
    console.error("Voice webhook error:", err.message);
    routedTo = "error";
    twiml.say(
      "Sorry, we encountered a configuration error. Please try again later.",
    );
  }

  const logEntry = {
    timestamp,
    callSid,
    caller,
    routedTo,
    forwardingNumber,
    forwardingLabel,
  };
  // Fire-and-forget log — don't await so TwiML is returned immediately
  logCallToSync(client, syncServiceSid, logEntry);

  callback(null, twiml);
};

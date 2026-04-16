exports.handler = function (context, event, callback) {
  const AccessToken = Twilio.jwt.AccessToken;
  const SyncGrant = AccessToken.SyncGrant;

  const response = new Twilio.Response();
  response.appendHeader('Content-Type', 'application/json');
  response.appendHeader('Access-Control-Allow-Origin', '*');

  try {
    const token = new AccessToken(
      context.ACCOUNT_SID,
      context.TWILIO_API_KEY,
      context.TWILIO_API_SECRET,
      { ttl: 3600, identity: 'dashboard-user' }
    );

    const syncGrant = new SyncGrant({ serviceSid: context.SYNC_SERVICE_SID });
    token.addGrant(syncGrant);

    response.setStatusCode(200);
    response.setBody({ token: token.toJwt() });
    callback(null, response);
  } catch (err) {
    console.error('sync-token error:', err.message);
    response.setStatusCode(500);
    response.setBody({ error: err.message });
    callback(null, response);
  }
};

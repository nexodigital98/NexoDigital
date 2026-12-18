function createNetlifyEvent(req) {
  const url = new URL(req.url || "/", "https://vercel.invalid");
  const queryStringParameters = {};
  for (const [key, value] of url.searchParams.entries()) {
    if (Object.prototype.hasOwnProperty.call(queryStringParameters, key)) {
      const current = queryStringParameters[key];
      queryStringParameters[key] = Array.isArray(current) ? [...current, value] : [current, value];
    } else {
      queryStringParameters[key] = value;
    }
  }

  let body;
  if (req.body !== undefined && req.body !== null) {
    body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  }

  return {
    httpMethod: String(req.method || "GET").toUpperCase(),
    headers: req.headers || {},
    body,
    queryStringParameters,
    path: url.pathname,
    rawUrl: url.toString()
  };
}

function sendNetlifyResponse(res, result) {
  const response = result && typeof result === "object" ? result : {};
  const headers = response.headers || {};
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined && value !== null) res.setHeader(name, value);
  }
  res.statusCode = Number(response.statusCode) || 200;
  if (res.statusCode === 204 || response.body === undefined || response.body === "") {
    res.end();
    return;
  }
  res.end(response.body);
}

module.exports = { createNetlifyEvent, sendNetlifyResponse };

const express = require('express');
const client = require('prom-client');  // ✅ Import Prometheus client

const app = express();
const PORT = process.env.PORT || 8080;

// 🧩 Create a registry and collect default Node.js metrics
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// 🧩 Optional: define a custom counter metric
const httpRequestCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});
register.registerMetric(httpRequestCounter);

// Middleware to count requests
app.use((req, res, next) => {
  res.on('finish', () => {
    httpRequestCounter.inc({ method: req.method, route: req.path, status_code: res.statusCode });
  });
  next();
});

// Serve static files
app.use(express.static('public'));

// Default route
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// 🧩 Expose the /metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on port ${PORT} and exposing metrics at /metrics`);
});

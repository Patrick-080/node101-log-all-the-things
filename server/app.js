const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const logFilePath = path.join(__dirname, '..', 'log.csv');
const logHeader = 'Agent,Time,Method,Resource,Version,Status\n';

function ensureLogFile() {
  if (!fs.existsSync(logFilePath)) {
    fs.writeFileSync(logFilePath, logHeader);
  }
}

app.use((req, res, next) => {
  ensureLogFile();
  const agent = req.headers['user-agent'];
  const time = new Date().toISOString();
  const method = req.method;
  const resource = req.originalUrl;
  const version = `HTTP/${req.httpVersion}`;
  const status = 200;
  const logEntry = `${agent},${time},${method},${resource},${version},${status}\n`;

  try {
    fs.appendFileSync(logFilePath, logEntry);
  } catch (err) {
    console.error('Error writing to log file', err);
  }

  console.log(logEntry);
  next();
});

app.get('/', (req, res) => {
  res.send('ok');
});

app.get('/logs', (req, res) => {
  ensureLogFile();
  fs.readFile(logFilePath, 'utf8', (err, data) => {
    if (err) {
      return res.status(500).send('Internal Server Error');
    }

    const lines = data.split('\n').filter(line => line.trim() !== '');
    const logLines = lines.slice(1);

    const logs = logLines.map(line => {
      const [Agent, Time, Method, Resource, Version, Status] =
        line.split(',').map(field => field.replace(/"/g, ''));

      return { Agent, Time, Method, Resource, Version, Status };
    });

    res.json(logs);
  });
});

module.exports = app;

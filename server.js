const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const svgCaptcha = require('svg-captcha');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

app.set('trust proxy', 1);

const recordsPath = path.join(ROOT, 'data', 'records.json');
const reportPdfPath = path.join(ROOT, 'data', 'report-template.pdf');
const TOKEN_TTL_MS = 30 * 60 * 1000;
const SIGN_SECRET =
  process.env.SESSION_SECRET || 'tj-verify-secret-change-in-production';

function loadRecords() {
  return JSON.parse(fs.readFileSync(recordsPath, 'utf8'));
}

function findRecord(verifyCode, idNumber) {
  const code = String(verifyCode || '').trim();
  const id = String(idNumber || '').trim();
  return loadRecords().find((r) => r.verifyCode === code && r.idNumber === id);
}

function createToken(record) {
  const payload = {
    vc: record.verifyCode,
    id: record.idNumber,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function getTokenRecord(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SIGN_SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return findRecord(payload.vc, payload.id);
  } catch {
    return null;
  }
}

function loadReportPdf() {
  if (!fs.existsSync(reportPdfPath)) {
    throw new Error('缺少 PDF：请将社保证明原件.pdf 放到 data/report-template.pdf');
  }
  return fs.readFileSync(reportPdfPath);
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: SIGN_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 2 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: 'lax',
    },
  })
);

const publicDir = path.join(ROOT, 'public');
app.use('/css', express.static(path.join(publicDir, 'css')));
app.use('/js', express.static(path.join(publicDir, 'js')));
app.use('/images', express.static(path.join(publicDir, 'images')));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/verify.html', (req, res) => res.redirect('/'));

app.get('/viewer.html', (req, res) => {
  res.sendFile(path.join(publicDir, 'viewer.html'));
});

app.get('/api/captcha', (req, res) => {
  const captcha = svgCaptcha.create({
    size: 4,
    ignoreChars: '0oO1ilI',
    noise: 3,
    color: true,
    background: '#eef0f2',
    width: 130,
    height: 44,
  });
  req.session.captcha = captcha.text.toLowerCase();
  res.type('svg');
  res.send(captcha.data);
});

app.post('/api/verify', (req, res) => {
  const { verifyCode, idNumber, captcha } = req.body;
  const inputCaptcha = String(captcha || '').trim().toLowerCase();
  const sessionCaptcha = (req.session.captcha || '').toLowerCase();

  if (inputCaptcha && inputCaptcha !== sessionCaptcha) {
    return res.status(400).json({
      success: false,
      message: '图形验证码错误，请重新输入',
      refreshCaptcha: true,
    });
  }
  if (inputCaptcha) req.session.captcha = null;

  if (!verifyCode || !idNumber) {
    return res.status(400).json({ success: false, message: '请填写校验码和证件号码' });
  }

  const record = findRecord(verifyCode, idNumber);
  if (!record) {
    return res.status(404).json({
      success: false,
      message: '未查询到相关证明信息，请核对校验码和证件号码',
    });
  }

  res.json({ success: true, token: createToken(record) });
});

function sendReportPdf(res, inline) {
  const pdf = loadReportPdf();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    inline ? 'inline; filename="report.pdf"' : 'attachment; filename="report.pdf"'
  );
  res.send(pdf);
}

app.get('/api/report/:token', (req, res) => {
  if (!getTokenRecord(req.params.token)) {
    return res.status(404).send('证明已过期或不存在，请重新查询');
  }
  try {
    sendReportPdf(res, true);
  } catch (err) {
    console.error(err);
    res.status(500).send('打开PDF失败');
  }
});

app.head('/api/download/:token', (req, res) => {
  if (!getTokenRecord(req.params.token)) return res.status(404).end();
  try {
    const pdf = loadReportPdf();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdf.length);
    res.end();
  } catch {
    res.status(500).end();
  }
});

app.get('/api/download/:token', (req, res) => {
  if (!getTokenRecord(req.params.token)) {
    return res.status(404).send('证明已过期或不存在，请重新查询');
  }
  try {
    sendReportPdf(res, false);
  } catch (err) {
    console.error(err);
    res.status(500).send('下载失败');
  }
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`验证平台已启动: http://localhost:${PORT}`);
    console.log(`第二页PDF: ${reportPdfPath}`);
  });
}

module.exports = app;

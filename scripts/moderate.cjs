const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const marker = '<!-- milkbeeno-submission:v1 -->';

function parseSubmission(body) {
  if (typeof body !== 'string' || body.length > 100000 || !body.startsWith(marker)) throw Error('Not a journal submission');
  const match = /^<!-- milkbeeno-submission:v1 -->\s*```json\s*([\s\S]*?)\s*```\s*$/.exec(body);
  if (!match) throw Error('Invalid submission format');
  const data = JSON.parse(match[1]);
  if (!['create', 'update', 'delete'].includes(data.action)) throw Error('Invalid action');
  if (data.action !== 'create' && (typeof data.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(data.id))) throw Error('Invalid article ID');
  if (data.action !== 'delete') {
    if (typeof data.title !== 'string' || !data.title.trim() || data.title.length > 120) throw Error('Invalid title');
    if (typeof data.html !== 'string' || !data.html.trim() || data.html.length > 60000) throw Error('Invalid article content');
  }
  return data;
}

function extractImages(html) {
  const images = [];
  const output = html.replace(/(<img\b[^>]*\bsrc\s*=\s*["'])(data:image\/jpeg;base64,([A-Za-z0-9+/=]+))(["'])/gi, (match, prefix, source, encoded, suffix) => {
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.length > 22000 || bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff || bytes.toString('base64') !== encoded) throw Error('Invalid or oversized image');
    if (images.length >= 4) throw Error('Too many images');
    const filename = 'images/submissions/' + crypto.createHash('sha256').update(bytes).digest('hex') + '.jpg';
    images.push({ filename, bytes });
    return prefix + filename + suffix;
  });
  if (/data:image/i.test(output)) throw Error('Unsupported embedded image');
  return { html: output, images };
}

function moderate(event, records, now = new Date()) {
  const owner = event.repository?.owner?.login;
  // Check the authenticated webhook actor, never author_association or user-supplied text.
  if (!owner || event.sender?.login?.toLowerCase() !== owner.toLowerCase()) throw Error('Only the repository owner can moderate');
  if (event.action !== 'created' || event.issue?.pull_request || !event.issue?.number) throw Error('Invalid review event');
  const command = event.comment?.body?.trim();
  if (!['/publish', '/reject'].includes(command)) throw Error('Unsupported review command');
  const submission = parseSubmission(event.issue.body);
  if (command === '/reject') return { records, changed: false, rejected: true };
  const id = submission.action === 'create' ? 'issue-' + event.issue.number : submission.id;
  const existing = records.find(item => item.id === id);
  if (submission.action === 'delete') {
    return { records: records.filter(item => item.id !== id), changed: !!existing, rejected: false };
  }
  if (submission.action === 'update' && !existing) throw Error('Article no longer exists');
  // A review publishes only the issue snapshot captured by the approval event.
  const revision = crypto.createHash('sha256').update(event.issue.body).digest('hex');
  if (existing?.submissionRevision === revision) return { records, changed: false, rejected: false };
  const media = extractImages(submission.html);
  const article = {
    ...(existing || {}), id, title: submission.title.trim(), html: media.html,
    time: existing?.time || now.toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false }),
    author: event.issue.user.login, sourceIssue: event.issue.number,
    submissionRevision: revision, reviewedBy: event.sender.login, reviewedAt: now.toISOString()
  };
  const next = existing ? records.map(item => item.id === id ? article : item) : [article, ...records];
  return { records: next, changed: true, rejected: false, images: media.images };
}

async function main() {
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const file = path.resolve('data/articles.json');
  const result = moderate(event, JSON.parse(fs.readFileSync(file, 'utf8')));
  if (process.argv[2] !== 'close') {
    if (result.changed) {
      for (const image of result.images || []) {
        fs.mkdirSync(path.dirname(image.filename), { recursive: true });
        fs.writeFileSync(image.filename, image.bytes);
      }
      fs.writeFileSync(file, JSON.stringify(result.records, null, 2) + '\n');
    }
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${result.changed}\n`);
    return;
  }
  // Closing the request records the review outcome; later issue edits never publish automatically.
  const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/issues/${event.issue.number}`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: 'closed', state_reason: result.rejected ? 'not_planned' : 'completed' })
  });
  if (!response.ok) throw Error('Could not close reviewed submission: HTTP ' + response.status);
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { parseSubmission, moderate, extractImages };

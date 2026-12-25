// Builds examples/step16-test.json from the Style A test: डायलॉग मोड कैमरा, मीडियम शॉट, पैन, झटका + सीन ट्रांज़िशन (आइरिस, व्हिप)
const fs = require('fs'), path = require('path');
const job = JSON.parse(fs.readFileSync(path.join(__dirname, '../examples/styleA-test.json'), 'utf8'));
const [s1, s2, s3] = job.doc.scenes;
s1.cam = { mode: 'dialogue', zoom: 1.5 };
s2.cam = { mode: 'medium', zoom: 1.2, shake: 0 }; s2.trans = { type: 'circle', dur: 0.9 };
s2.lines[0].start = undefined;
s3.cam = { mode: 'panr', zoom: 1.2 }; s3.trans = { type: 'whip', dur: 0.7 };
job.title = 'टेस्ट क्लिप – स्टेप 16 कैमरा व ट्रांज़िशन';
fs.writeFileSync(path.join(__dirname, '../examples/step16-test.json'), JSON.stringify(job));
console.log('examples/step16-test.json');

// Writes the render plan for GitHub Actions outputs (matrix of chunk ids, safe title, resolution).
const fs = require('fs'), p = require(require('path').resolve(process.argv[2] || 'work/prepared.json'));
if(!Array.isArray(p.chunks)||!p.chunks.length||p.chunks.length>256)throw Error('GitHub रेंडर मैट्रिक्स में 1–256 हिस्से चाहिए। अध्याय छोटा करें या PC पर रेंडर करें।');
const title = String(p.title || 'video').replace(/[\r\n"'`$\\]/g, ' ').slice(0, 80);
const out = `matrix=${JSON.stringify(p.chunks.map(c => c.id))}\ntitle=${title}\nres=${p.settings.res}\n`;
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out); else process.stdout.write(out);
console.log(p.chunks.length, 'chunk(s),', p.total.toFixed(1), 's');

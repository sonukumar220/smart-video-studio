// Supertonic must run in-browser (no server route exists). Static guards.
const fs=require('fs'),assert=require('assert');
const tts=fs.readFileSync(__dirname+'/../tts.js','utf8');
const mod=fs.readFileSync(__dirname+'/../supertonic-browser.js','utf8');
assert(!tts.includes("api + '/supertonic'"),'dead server route must not be called');
assert(tts.includes("import(opt.superModule || './supertonic-browser.js"),'tts.js lazy-loads browser module');
assert(mod.includes('huggingface.co/Supertone/supertonic-3'),'model from HuggingFace');
assert(mod.includes('onnxruntime-web@1.20.1'),'ONNX Runtime Web');
assert(mod.includes("tts.infer(parts[i],'hi'"),'Hindi inference');
assert(tts.includes("b.engine==='supertonic'"),'mood prosody keeps supertonic engine');
console.log('supertonic-browser tests pass');

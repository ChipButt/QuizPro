import {readFileSync,writeFileSync} from 'node:fs';
const path='data/quiz-library.json', library=JSON.parse(readFileSync(path,'utf8'));
if(!Array.isArray(library.roundLibrary)) throw Error('Invalid round library');
const isPerformerRound=r=>typeof r==='object'&&r!==null&&Array.isArray(r.questions)&&(/^(?:Guess the Performer\s*[–—-]\s*\d{4})$/i.test(r.title??'')||/^saved-round-guess-the-performer-\d{4}$/.test(r.id??''));
const old='Which actor or performer is represented by this image?', wording='Guess the Performer';
const rounds=library.roundLibrary.filter(isPerformerRound);
for(const n of ['0001','0002']){const r=rounds.find(r=>r.id==='saved-round-guess-the-performer-'+n);if(!r||r.questions.length!==10)throw Error('Missing expected saved round '+n);}
let changed=0,copies=0;
function visit(o){if(!o||typeof o!=='object')return;if(isPerformerRound(o)){for(const q of o.questions){if(q.text!==wording){q.text=wording;changed++;}}copies++;}
else if(/^question-guess-the-performer-\d{4}-\d{2}$/.test(o.id??'')&&o.text===old){o.text=wording;changed++;}
for(const v of Object.values(o))if(v&&typeof v==='object')visit(v);}
visit(library);
if(changed){library.updatedAt=new Date().toISOString();writeFileSync(path,JSON.stringify(library,null,2)+'\n');}
console.log(JSON.stringify({savedRounds:rounds.map(r=>({title:r.title,count:r.questions.length,correct:r.questions.every(q=>q.text===wording)})),changed,roundsAndCopies:copies}));

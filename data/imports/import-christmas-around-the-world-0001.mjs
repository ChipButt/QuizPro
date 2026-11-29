import {readFileSync,writeFileSync,existsSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const slug='christmas-around-the-world-0001',title='Christmas Around the World – 0001',root='assets/picture-rounds/christmas-around-the-world-0001/',libraryPath='data/quiz-library.json';
const expected=['Japan','Australia','Sweden','Mexico','Germany','Italy','Finland','Spain','Iceland','Philippines'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const fileNames=expected.flatMap((_,i)=>['question','answer'].map(k=>String(i+1).padStart(2,'0')+'-'+k+'.png'));
const missing=['manifest.json',...fileNames].filter(f=>!existsSync(root+f));
if(missing.length){console.log('Awaiting approved upload: '+missing.join(', '));process.exit(0);}
const raw=readFileSync(root+'manifest.json');
if(hash(raw)!=='dfcaeb19b62e4be19b8348295fadf41cc972953c9c29439525a44f494e2eaf25')throw Error('Unexpected manifest: upload the exact approved ZIP contents');
const m=JSON.parse(raw);
if(!Array.isArray(m)||m.length!==10)throw Error('Invalid round manifest');
for(let i=0;i<m.length;i++){
 const q=m[i],n=String(i+1).padStart(2,'0');
 if(q.question!==i+1||q.country!==expected[i]||q.image!==n+'-question.png'||q.answer_image!==n+'-answer.png'||q.labels?.length!==4||q.photo_credits?.length!==4)throw Error('Invalid manifest row '+n);
 for(const [f,h] of [[q.image,q.sha256],[q.answer_image,q.answer_sha256]]){
 const b=readFileSync(root+f);if(hash(b)!==h||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==1080||b.readUInt32BE(20)!==1080)throw Error('Asset mismatch '+f);
 }
}
const library=JSON.parse(readFileSync(libraryPath,'utf8'));
if(!Array.isArray(library.roundLibrary))throw Error('Invalid library');
const id='saved-round-'+slug,base='https://chipbutt.github.io/QuizPro/'+root,prompt='Which country is represented by these Christmas traditions?';
const explanation=[
 'Christmas fried chicken, strawberry and cream Christmas cake, winter illuminations and festive charity runs.',
 'Christmas in summer: sand snowmen, pavlova, seafood lunch and outdoor carol concerts.',
 'Straw Yule goat, Saint Lucia candle processions, saffron buns and the Christmas buffet.',
 'Christmas piñatas, tamales, poinsettias at festive gatherings and hot fruit punch.',
 'Stollen, wooden nutcrackers, Advent wreaths and candle-powered Christmas pyramids.',
 'La Befana, pandoro, nativity displays and Christmas tombola.',
 'Christmas Eve sauna, candles at graves, star-shaped jam pastries and rice porridge.',
 'Decorated Christmas log in Catalonia, Three Kings, festive ring cake and almond nougat.',
 'Yule Lads, Yule Cat, smoked lamb and decorated leaf bread.',
 'Star lanterns, pre-Christmas church services, baked rice cakes and purple steamed rice cakes.'
];
const questions=m.map((q,i)=>({id:'question-'+slug+'-'+String(i+1).padStart(2,'0'),number:i+1,text:prompt,answer:q.country,alternatives:q.country==='Philippines'?['The Philippines']:[],points:1,type:'Picture',options:[],category:'',difficulty:'Medium',image:base+q.image,imageName:q.image,audio:'',audioName:'',answerImage:base+q.answer_image,answerImageName:q.answer_image,answerAudio:'',answerAudioName:'',notes:explanation[i]+' Photograph attribution and licenses: '+base+'manifest.json',timeLimit:60,autoMark:true}));
const existing=library.roundLibrary.find(r=>r.id===id||r.title===title);
if(existing&&(existing.id!==id||existing.title!==title||existing.questions?.length!==10||existing.questions.some((q,i)=>['answer','text','image','answerImage'].some(k=>q[k]!==questions[i][k]))))throw Error('Conflicting round, refusing overwrite');
mkdirSync('public/'+root,{recursive:true});
for(const f of [...fileNames,'manifest.json','README.md'])copyFileSync(root+f,'public/'+root+f);
if(!existing){const stamp=new Date().toISOString();library.roundLibrary.push({id,title,type:'Picture round',answerMode:'text',choiceCount:4,instructions:'Identify the country represented by the four Christmas traditions pictured.',scoringRules:'1 point per correct country; 10 points maximum.',category:'Picture',questions,createdAt:stamp,updatedAt:stamp});library.updatedAt=stamp;writeFileSync(libraryPath,JSON.stringify(library,null,2)+'\n');}
console.log('Validated '+title+': 10 questions, 20 approved images and photo credits');

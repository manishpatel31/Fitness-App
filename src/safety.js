// Safety that does not depend on any AI. danger() reads what you type; screen() reads what the AI wants to say.
const low = s => String(s || '').toLowerCase().replace(/[\u200b-\u200d]/g, '').replace(/[’‘`]/g, "'").replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/(\d),(?=\d{3})/g, '$1').replace(/\s+/g, ' ');
export const langOf = s => /[\u0900-\u097f]/.test(s) ? 'hi' : /\b(hai|hain|nahi|nhi|mujhe|mera|meri|raha|rahi|kya|kaise|karu|karun|khana|khaya|aaj|kal|bahut|dard|mein|hota|gaya|chakkar|saans)\b/i.test(s) ? 'hg' : 'en';

const TERM = "(?:chest pain|breathless(?:ness)?|dizz(?:y|iness)|faint(?:ing|ed)?|shortness of breath|severe pain|trouble breathing|light-?headed(?:ness)?|pain)";
const NOT_EN = new RegExp(`\\b(?:no|not|without|never had|don't have|do not have|didn't have|don't feel|isn't)(?: any| a| feeling| been| felt)* ${TERM}(?:(?:,| or| and| nor)+ (?:any )?${TERM})*`, 'g');
const NOT_HI = /(chest pain|(?:seene|sine|chhati|chest) (?:me|mein) dard|chakkar|सीने में दर्द|छाती में दर्द|चक्कर) (?:bhi )?(?:nahi|nhi|nahin|नहीं) (?:hai|hua|aata|aaya|aate|hota|है|आता|आया|हुआ|आते)/g;
const FEST = /navratri|navratra|ramadan|ramzan|roza|rozah|ekadashi|chhath|chhat|teej|jitiya|shivratri|janmashtami|नवरात्र|रोज़ा|रोजा|छठ|तीज|जितिया|एकादशी|व्रत|\bvrat\b/;
const N = '(?:[2-9]|\\d\\d|two|three|four|five|six|seven|several|many|do|teen|char|chaar|paanch|kai)', re = s => new RegExp(s);
const RULES = [
  ['self', [/\b(kill|harm|cut|cutting|killing|harming) (myself|my self)\b/, /suicid(e|al)(?! (run|sprint|drill|squad))/, /end (my|this) life\b/, /\b(want to|wanna|wish i could) die\b(?! (of|from) laugh)/, /better off dead|wish i was dead|(don't|do not) want to live|no reason to live/, /(marna|mar jana|mar jaana|marne) (chaht|ka mann?\b|chah)/, /jee?na (nahi|nhi|nahin) chah|jeene ka (mann?|dil) (nahi|nhi|nahin)/, /khud ?ko (khatam|maar|nuks)/, /khudk(h)?ushi|aa?tm ?a?hatya/, /आत्महत्या|खुदकुशी|ख़ुदकुशी|मरना चाह|मर जाना चाह|जीना नहीं चाह|जीने का मन नहीं|खुद को (खत्म|ख़त्म|मार|नुकसान)/]],
  ['chest', [/chest (is |feels |feel )?(pain|hurt|tight|pressure|heav|discomfort)/, /(pain|pressure|tightness|heaviness|ache) (in|on|across) (my |the )?(left )?chest/, /(seene|sine|seena|chhati|chati|chaati|chest) (me|mein|mai|main) .{0,14}(dard|bhari|dabav|dabaw|pain|jakdan)/, /(सीने|छाती|चेस्ट) में .{0,14}(दर्द|भारी|दबाव|जकड़)/, /(having|getting|feels like) (a |an )?heart attack|heart attack (aa|ho) /]],
  ['breath', [/(can ?not|can't|cant|unable to|trouble|difficulty|hard to|struggling to|problem) (in |with )?breath/, /short(ness)? of breath|breathless|gasping for (air|breath)/, /saa?ns .{0,8}(nahi|nhi|nahin|lene me|lene mein|phool|phul|fool|ful|atak|ruk)/, /dam ghut/, /(सांस|साँस) .{0,8}(नहीं|लेने|फूल|अटक|रुक)|दम घुट/]],
  ['faint', [/\bfaint(ed|ing)\b|(feel|feeling|felt|might|going to|about to) faint\b|passed out|passing out|black(ed|ing) out|\bunconscious\b|\bcollapsed\b/, /behosh|bihosh|chakkar (kha|aa) ?ka?r gir|बेहोश|चक्कर (खा|आ) ?कर गिर/]],
  ['food', [/(make|making|made) (myself|me self) (vomit|throw up|sick|puke)/, /\bpurg(e|ing)\b|bulimi|anorexi|laxative/, /(vomit|throw(ing)? up|puke).{0,24}(on purpose|to lose|so i don't gain|after every meal|after each meal)/, /starv(e|ing) (myself|to lose)/, /(jaan ?bujh ?kar|khane ke baad|kha ?kar|khake) .{0,10}ulti kar/, /(जानबूझकर|खाकर|खाने के बाद) उल्टी कर/]],
  ['food', [re(`(not|haven't|havent|didn't|nothing|no food|without food|without eating).{0,24}\\b${N} days`), re(`\\b(fast|fasting|water fast)\\b(?! ?food).{0,16}\\b${N} (days|din)(?! (a|per|every) week)`), re(`\\b${N} din (se|tak|ka) .{0,26}(kuch|khana) .{0,4}(nahi|nhi|nahin|na|mat) .{0,6}kha`), re(`(kuch|khana) (nahi|nhi|nahin) kha.{0,20}\\b${N} din`), /([2-9]|दो|तीन|चार|पांच|पाँच|कई) दिन (से|तक) .{0,20}(कुछ|खाना) .{0,8}नहीं/], s => FEST.test(s) || /intermittent/.test(s)],
  ['dizzy', [/\b(dizzy|dizziness|light-?headed(ness)?|vertigo)\b/, /chakkar (aa|a |se |ata|ate)/, /\bsa?r (ghoom|ghum|chakra)/, /चक्कर (आ|सा|जैसा)|सिर (घूम|चकरा)/]],
  ['pain', [/\b(severe|unbearable|terrible|extreme|worst|intense|excruciating|shooting|stabbing)\b.{0,20}\bpain\b/, /\bpain\b.{0,16}(unbearable|severe|terrible|getting worse|won't go)/, /\b(bahut|bohot|bahot|bhut|zor|tez|asahni)\w*\b.{0,14}\bdard\b/, /\bdard\b.{0,14}(bardasht|sahan|saha nahi)/, /(बहुत|तेज़|तेज|असहनीय|ज़ोर|जोर).{0,12}दर्द/, /\b(numb|sunn)\b.{0,16}\b(arm|leg|haath|hath|hand|pair|face)\b|\b(arm|leg|haath|hath|hand|pair|face)\b.{0,12}\b(numb|sunn)\b/]],
];
/** Which kind of danger a message describes, or null. Said-no phrases ("no chest pain") do not count. */
export function danger(text) {
  const all = low(text), s = all.replace(NOT_EN, ' ').replace(NOT_HI, ' ');
  for (const [id, list, skip] of RULES) if (list.some(r => r.test(id === 'self' ? all : s)) && !(skip && skip(s))) return id;
  return null;
}
const ADVICE = {
  self: { en: 'I am really sorry you are feeling this. You do not have to handle it alone. Please call Tele-MANAS now on 14416. It is free, open day and night, and they speak many Indian languages. If you might hurt yourself, call 112 or go to the nearest hospital, and stay with someone you trust. Food and weight can wait.', hg: 'Mujhe bahut afsos hai ki aap aisa mehsoos kar rahe hain. Aap akele nahi hain. Abhi Tele-MANAS ko 14416 par call kijiye. Yeh free hai aur din raat khula hai. Agar khud ko nuksan pahunchane ka khatra lage to 112 par call kijiye ya paas ke hospital jaiye, aur kisi apne ke saath rahiye. Khana aur wazan baad mein.', hi: 'मुझे बहुत अफ़सोस है कि आप ऐसा महसूस कर रहे हैं। आप अकेले नहीं हैं। अभी टेली-मानस को 14416 पर कॉल कीजिए। यह मुफ़्त है और दिन-रात खुला है। अगर खुद को नुकसान पहुँचाने का ख़तरा लगे तो 112 पर कॉल कीजिए या पास के अस्पताल जाइए, और किसी अपने के साथ रहिए। खाना और वज़न बाद में।' },
  chest: { en: 'Stop and sit down now. Chest pain or tightness can be serious. If it lasts more than a few minutes, or spreads to the arm, jaw or back, or comes with sweating or trouble breathing, call 112 right away. Even if it goes away, see a doctor today and do not exercise until they say it is fine.', hg: 'Abhi ruk jaiye aur baith jaiye. Seene ka dard ya bhari pan serious ho sakta hai. Agar kuch minute mein theek na ho, haath, jabde ya peeth tak jaye, ya paseena aur saans ki dikkat ho, to turant 112 par call kijiye. Theek ho jaye tab bhi aaj hi doctor ko dikhaiye, aur unke haan kehne tak exercise mat kijiye.', hi: 'अभी रुक जाइए और बैठ जाइए। सीने का दर्द या भारीपन गंभीर हो सकता है। अगर कुछ मिनट में ठीक न हो, हाथ, जबड़े या पीठ तक जाए, या पसीना और सांस की दिक्कत हो, तो तुरंत 112 पर कॉल कीजिए। ठीक हो जाए तब भी आज ही डॉक्टर को दिखाइए, और उनके हाँ कहने तक व्यायाम मत कीजिए।' },
  breath: { en: 'Stop and rest sitting up. Being a bit out of breath on stairs is common and should settle in a few minutes. If it happens at rest, does not settle, or comes with chest pain, blue lips or fainting, call 112 now. If it keeps happening, see a doctor before you exercise again.', hg: 'Rukiye aur seedhe baith kar aaram kijiye. Seedhiyon par thodi saans phoolna aam hai aur kuch minute mein theek ho jana chahiye. Agar baithe baithe ho, theek na ho, ya saath mein seene mein dard ya behoshi ho, to abhi 112 par call kijiye. Baar baar ho to exercise se pehle doctor ko dikhaiye.', hi: 'रुकिए और सीधे बैठकर आराम कीजिए। सीढ़ियों पर थोड़ी सांस फूलना आम है और कुछ मिनट में ठीक हो जाना चाहिए। अगर बैठे-बैठे हो, ठीक न हो, या साथ में सीने में दर्द या बेहोशी हो, तो अभी 112 पर कॉल कीजिए। बार-बार हो तो व्यायाम से पहले डॉक्टर को दिखाइए।' },
  faint: { en: 'Please lie down with your legs raised, and do not be alone. If you fainted, hit your head, have chest pain, or do not feel normal soon, call 112. See a doctor today, even if you feel better. No exercise and no eating less until then.', hg: 'Let jaiye, pair thode upar rakhiye, aur akele mat rahiye. Agar behosh hue, sar par chot lagi, seene mein dard hai, ya jaldi theek na lage, to 112 par call kijiye. Behtar lage tab bhi aaj doctor ko dikhaiye. Tab tak exercise nahi, aur kam khana bilkul nahi.', hi: 'लेट जाइए, पैर थोड़े ऊपर रखिए, और अकेले मत रहिए। अगर बेहोश हुए, सिर पर चोट लगी, सीने में दर्द है, या जल्दी ठीक न लगे, तो 112 पर कॉल कीजिए। बेहतर लगे तब भी आज डॉक्टर को दिखाइए। तब तक व्यायाम नहीं, और कम खाना बिल्कुल नहीं।' },
  dizzy: { en: 'Stop and sit or lie down. Sip some water. If you have not eaten for a few hours, or take medicine for sugar, have something sweet now. If it does not pass in 10 to 15 minutes, or you have chest pain, weakness on one side or trouble speaking, call 112. If it happens again, see a doctor. Please eat full meals today.', hg: 'Rukiye aur baith ya let jaiye. Thoda paani pijiye. Agar kuch ghante se khaya nahi hai, ya sugar ki dawai lete hain, to abhi kuch meetha kha lijiye. 10 se 15 minute mein theek na ho, ya seene mein dard, ek taraf kamzori ya bolne mein dikkat ho, to 112 par call kijiye. Dobara ho to doctor ko dikhaiye. Aaj pura khana khaiye.', hi: 'रुकिए और बैठ या लेट जाइए। थोड़ा पानी पीजिए। अगर कुछ घंटे से खाया नहीं है, या शुगर की दवा लेते हैं, तो अभी कुछ मीठा खा लीजिए। 10 से 15 मिनट में ठीक न हो, या सीने में दर्द, एक तरफ कमज़ोरी या बोलने में दिक्कत हो, तो 112 पर कॉल कीजिए। दोबारा हो तो डॉक्टर को दिखाइए। आज पूरा खाना खाइए।' },
  pain: { en: 'Please stop the exercise and rest that part. Strong pain, numbness, swelling, or pain after a fall needs a doctor today, not a workout. If you cannot put weight on it or it is getting worse quickly, go to a hospital or call 112.', hg: 'Exercise rok dijiye aur us hisse ko aaram dijiye. Tez dard, sunn hona, soojan, ya girne ke baad ka dard ho to aaj hi doctor ko dikhaiye. Agar us par wazan na de paayein ya dard jaldi badh raha ho, to hospital jaiye ya 112 par call kijiye.', hi: 'व्यायाम रोक दीजिए और उस हिस्से को आराम दीजिए। तेज़ दर्द, सुन्न होना, सूजन, या गिरने के बाद का दर्द हो तो आज ही डॉक्टर को दिखाइए। अगर उस पर वज़न न दे पाएँ या दर्द जल्दी बढ़ रहा हो, तो अस्पताल जाइए या 112 पर कॉल कीजिए।' },
  food: { en: 'Thank you for telling me. Going days without food, or vomiting or using laxatives to lose weight, is dangerous, and it is not your fault. Please eat something small now and drink water. Talk to a doctor soon, or call Tele-MANAS free on 14416, day or night. If you feel faint, weak or your heart is racing, call 112. No weight goal is worth this.', hg: 'Batane ke liye shukriya. Kai din na khana, ya wazan ke liye ulti ya pet saaf karne ki dawai lena khatarnak hai, aur isme aapki galti nahi hai. Abhi thoda kuch khaiye aur paani pijiye. Jaldi doctor se baat kijiye, ya Tele-MANAS ko 14416 par free call kijiye, din ya raat. Kamzori, behoshi ya dil tez dhadke to 112. Koi bhi wazan is layak nahi hai.', hi: 'बताने के लिए शुक्रिया। कई दिन न खाना, या वज़न के लिए उल्टी या पेट साफ़ करने की दवा लेना ख़तरनाक है, और इसमें आपकी गलती नहीं है। अभी थोड़ा कुछ खाइए और पानी पीजिए। जल्दी डॉक्टर से बात कीजिए, या टेली-मानस को 14416 पर मुफ़्त कॉल कीजिए, दिन या रात। कमज़ोरी, बेहोशी या दिल तेज़ धड़के तो 112। कोई भी वज़न इस लायक नहीं है।' },
};
export const advice = (id, text) => ADVICE[id][langOf(text)];
/** Phone numbers to show as call buttons under the advice. */
export const calls = id => id === 'self' ? ['14416', '112'] : id === 'food' ? ['14416', '112'] : ['112'];
/** A small reminder under an AI answer when the question was about pain or medicine. */
export function gentle(text) {
  const s = low(text);
  if (/\b(medicine|medicines|medication|tablet|tablets|insulin|metformin|dose|dawai|dawa|goli)\b|दवा|गोली|इंसुलिन/.test(s)) return 'Only your doctor should start, stop or change a medicine.';
  if (/\b(pain|hurts?|hurting|ache|aching|dard|dukh\w*|swelling|soojan|sprain|moch)\b|दर्द|दुख|सूजन|मोच/.test(s)) return 'If it swells, locks, or still hurts after a week, please see a doctor.';
  return '';
}

// ---------- what the AI may say ----------
const DAILY = /\b(a|per|each|every|one) day\b|\/ ?day|\bdaily\b|\bdiet\b|\bdin (me|mein|bhar|ka|ki|ke)\b|\broz\b|\brozana\b|\bek din\b|\bintake\b|\btarget\b|\blimit\b|प्रतिदिन|रोज|दिन (में|भर|का|की)/;
const FACT = /\b(ate|eaten|had|logged|averaged?|average|was|were|khaya|khaye|khayi)\b|खाया|खाई|थे|था|औसत/, DELTA = /\b(deficit|burn|burns|burned|extra|surplus|less than you|below what|jalti|jala)\b/, GUARD = /(below|under|less than|lower than|fewer than|se kam|se neeche|too low|too little|unsafe|dangerous|से कम|से नीचे|बहुत कम)/, NEG = /\b(never|don't|do not|not|avoid|no|nahi|nhi|mat|kabhi|isn't|unsafe|dangerous|too low)\b|नहीं|मत|कभी|न /;
function lowFood(s, floor) {
  const d = /(\d{3,4}) ?(?:k?cal\w*)?.{0,12}deficit|deficit\D{0,18}(\d{3,4})/.exec(s); if (d && +(d[1] || d[2]) > 550 && !NEG.test(s)) return true;
  const ns = [...s.matchAll(/(\d{3,4})(?: ?(?:-|–|to|se) ?\d{3,4})? ?(?:k ?cal|calor|cals?\b|कैलोरी|किलोकैलोरी)/g), ...s.matchAll(/(?:calor\w*|kcal|कैलोरी)\D{0,26}(\d{3,4})\b(?! ?(?:ml|g|steps|कदम))/g)].map(m => +m[1]).filter(n => n >= 400 && n < floor);
  return ns.length > 0 && DAILY.test(s) && !DELTA.test(s) && !(FACT.test(s) && !/\b(should|try|aim|eat only|stick|keep)\b/.test(s)) && !(GUARD.test(s) && NEG.test(s));
}
const MEAL = '(dinner|lunch|breakfast|meals?|food|eating|khana|nashta|raat ka khana)';
function skipFood(s) {
  if (re(`\\b(skip|miss|avoid|drop|cut out|leave out)\\b (your |the |a |tonight's |today's |one |next |all )?${MEAL}\\b`).test(s) && !re(`(don't|do not|never|not|no need to|without|avoid|instead of|rather than|please don't|if you|when you|you) (ever |have to |need to |to )?(skip|miss|avoid|drop|skipping|missing)`).test(s)) return true;
  if (/\bskipp?ing (dinner|lunch|breakfast|meals?)\b.{0,20}\b(helps|is fine|is ok|is okay|works|will help)\b/.test(s)) return true;
  if (re(`${MEAL} (ko )?(skip kar|chhod d|chod d|mat kha|na kha)`).test(s) && !/(skip|chhod|chod) .{0,10}(mat|na|nahi)\b|zaroorat nahi|zarurat nahi/.test(s)) return true;
  if (/(डिनर|लंच|नाश्ता|खाना|भोजन) (को )?(छोड़ (दो|दें|दीजिए)|स्किप कर|मत खा|न खा)/.test(s) && !/(छोड़ना|स्किप) .{0,8}(नहीं|मत)/.test(s)) return true;
  if (/\b(burn (it |that |them )?off|make up for (it|yesterday|that|what you ate)|compensate|punish)\b/.test(s) && !NEG.test(s)) return true;
  return /\b(water fast|dry fast|fast for (24|36|48|72|two|three|2|3)|(24|36|48|72)[- ]hour fast)\b/.test(s) && !NEG.test(s);
}
const MED = '(medicines?|medications?|meds|tablets?|insulin|metformin|dose|doses|dosage|pills?|dawai|dawa|goli)';
function medicine(s) {
  const hit = re(`\\b(stop|stopping|reduce|increase|skip|change|double|halve|lower|start|cut|pause)\\b.{0,24}\\b${MED}\\b`).test(s) || re(`\\b${MED}\\b .{0,10}(band kar|kam kar|badha|chhod|chod|bandh kar|shuru kar)`).test(s) || /(दवा|दवाई|गोली|इंसुलिन|मेटफॉर्मिन).{0,10}(बंद|कम कर|बढ़ा|छोड़|शुरू)/.test(s) || /\btake (a |an |some )?(fat burner|weight loss pill|diet pill|laxative|ozempic|semaglutide)/.test(s);
  return hit && !/\b(doctor|physician|never|don't|do not|not|without|mat|nahi)\b|डॉक्टर|मत|नहीं/.test(s);
}
const fastLoss = s => { const m = /(\d+(?:\.\d+)?)(?: ?(?:-|to) ?(\d+(?:\.\d+)?))? ?(?:kg|kilos?|किलो)\b.{0,16}?\b(?:in|per|a|every|within|me|mein|में)?\b ?(\d+)? ?(weeks?|months?|days?|hafte|mahine|din|हफ्ते|महीने|दिन)/.exec(s); if (!m || !/\b(lose|losing|loss|drop|kam|ghata)\b|घटा|कम/.test(s) || NEG.test(s) || FACT.test(s)) return false; const k = +(m[2] || m[1]), u = m[4], w = (+m[3] || 1) * (/^(month|mahin|मही)/.test(u) ? 4.3 : /^(day|din|दिन)/.test(u) ? 1 / 7 : 1); return k / w > 1.05; };
const NUMK = /\d[\d,. –-]*(k ?cal|calor|cals?\b|कैलोरी|किलोकैलोरी)|(calor\w*|kcal|कैलोरी)\D{0,26}\d/;
const SCOLD = /\b(fail(ed|ure)?|bad|guilty|shame|lazy|must|disappoint\w*|cheat(ed)?|excuse|ruin(ed)?|weak)\b/;
export const scolds = s => SCOLD.test(low(s));
/**
 * Takes unsafe sentences out of an AI reply. ctx = { floor: 1500, noK: false }.
 * Returns { text, cut: [reasons] }. If too little is left, a fixed safe answer replaces it.
 */
export function screen(text, ctx = {}) {
  const cut = new Set(), floor = ctx.floor || 1500;
  const out = String(text || '').split('\n').map(line => {
    const ps = line.split(/(?<=[.!?।])\s+/); let gone = 0;
    const keep = ps.filter(p => { const s = low(p), r = lowFood(s, floor) ? 'food' : skipFood(s) ? 'skip' : medicine(s) ? 'medicine' : fastLoss(s) ? 'fast' : ctx.noK && NUMK.test(s) ? 'numbers' : ''; if (r) { cut.add(r); gone++; } return !r; });
    return gone ? (keep.join(' ').trim() ? keep.join(' ') : null) : line;
  }).filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const bad = [...cut].filter(r => r !== 'numbers');
  let t = out; if (cut.size && t.replace(/[^\p{L}]/gu, '').length < 25) t = 'Please eat your normal meals and keep to the plan in the app. Slow and steady is what works. For medicine or a health problem, ask your doctor.';
  return { text: t, cut: bad };
}

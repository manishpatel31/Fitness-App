// What Halfstep knows about lab tests: names as labs write them, units, usual adult ranges (only used when a report prints none), and which numbers cannot wait.
// The texts are in lab-info.js, the reading and the thinking in lab.js. Ranges on the user's own report always come first: labs measure differently.
export const LGROUPS = [['sugar', 'Sugar'], ['lipid', 'Cholesterol'], ['liver', 'Liver'], ['kidney', 'Kidney and salts'], ['thyroid', 'Thyroid'], ['blood', 'Blood cells'], ['vit', 'Vitamins and iron'], ['heart', 'Heart and inflammation'], ['horm', 'Hormones'], ['clot', 'Clotting'], ['urine', 'Urine'], ['inf', 'Infections'], ['own', 'Other tests']];

// id | name | group | unit | decimals | possible from-to | usual range men | women (if different) | names on reports, with ; between them
const T = `
fbs|Fasting sugar|sugar|mg/dL|0|20-900|70-99||glucose fasting;plasma glucose fasting;glucose fasting plasma;fasting blood sugar;fbs;fasting plasma glucose;blood sugar fasting;blood glucose fasting;blood sugar f;blood glucose f;plasma glucose f;sugar f;fasting glucose;fasting sugar;glucose fbs;fpg;sugar fasting;glucose f;bsf;fbg;glucose fasting fluoride;glucose fasting blood
ppbs|Sugar after food|sugar|mg/dL|0|20-900|70-139||glucose post prandial;post prandial glucose;post prandial sugar;pp glucose;pp sugar;sugar pp;blood sugar post lunch;blood sugar after food;post prandial blood sugar;ppbs;blood sugar pp;glucose pp;glucose postprandial;blood sugar post prandial;plasma glucose pp;blood glucose pp;ppg;pp2bs;glucose 2 hr pp;glucose post lunch;2 hour post prandial glucose;blood sugar 2 hr pp;postprandial blood sugar;glucose 2 hour
rbs|Random sugar|sugar|mg/dL|0|20-900|70-139||glucose random;random blood sugar;rbs;blood sugar random;blood glucose random;grbs;blood glucose;blood sugar;glucose
a1c|HbA1c|sugar|%|1|3-20|4-5.6||hba1c;glycosylated hemoglobin;glycated hemoglobin;hb a1c;a1c;glyco hemoglobin;glycosylated hb;hba1c glycated hemoglobin;hba1c glycosylated hemoglobin;glycohemoglobin;ghb;hemoglobin a1c
eag|Average sugar of 3 months|sugar|mg/dL|0|40-600|||estimated average glucose;eag;average blood glucose;abg;mean plasma glucose;estimated average glucose eag;mean blood glucose;average blood glucose abg;mbg;average glucose
insulin|Fasting insulin|sugar|µIU/mL|1|0-400|2.6-24.9||insulin;insulin fasting;fasting insulin;insulin f
homa|HOMA-IR|sugar||1|0-60|0-2.5||homa ir;homa;homa index;insulin resistance homa
tc|Total cholesterol|lipid|mg/dL|0|40-900|0-199||cholesterol total;total cholesterol;cholesterol;t cholesterol;tc;s cholesterol;cholesterol total chod pap
tg|Triglycerides|lipid|mg/dL|0|15-5000|0-149||triglyceride;triglycerides;tgl;tg;s triglyceride;trig;triacylglycerol
hdl|HDL, the good cholesterol|lipid|mg/dL|0|5-150|40-90|50-90|hdl cholesterol;hdl;cholesterol hdl;hdl c;hdl cholesterol direct;hdl chol;hdl direct;good cholesterol;h d l cholesterol;high density lipoprotein;high density lipoprotein cholesterol;hdl cholesterol hdl c
ldl|LDL, the bad cholesterol|lipid|mg/dL|0|5-600|0-99||ldl cholesterol;low density lipoprotein cholesterol;ldl;cholesterol ldl;ldl c;ldl cholesterol direct;ldl chol;ldl direct;bad cholesterol;l d l cholesterol;low density lipoprotein;ldl cholesterol calculated;ldl calculated
vldl|VLDL|lipid|mg/dL|0|1-400|5-30||vldl cholesterol;very low density lipoprotein cholesterol;vldl;cholesterol vldl;vldl c;v l d l cholesterol;vldl chol;very low density lipoprotein
nonhdl|Non-HDL cholesterol|lipid|mg/dL|0|10-800|0-129||non hdl cholesterol;non hdl;cholesterol non hdl;non hdl c;non hdl chol
tchdl|Total to HDL ratio|lipid||1|0.5-30|0-5||cholesterol hdl ratio;tc hdl ratio;total cholesterol hdl ratio;chol hdl ratio;tc hdl cholesterol ratio;hdl cholesterol ratio;total hdl cholesterol ratio;hdl total cholesterol ratio;cholesterol total hdl ratio;total cholesterol hdl cholesterol ratio;risk ratio
ldlhdl|LDL to HDL ratio|lipid||1|0.1-20|0-3.5||ldl hdl ratio;ldl hdl cholesterol ratio;ldl cholesterol hdl cholesterol ratio;ldl c hdl c ratio
tghdl|Triglyceride to HDL ratio|lipid||1|0.1-100|0-3.1||trig hdl ratio;triglyceride hdl ratio;tg hdl ratio
apob|Apolipoprotein B|lipid|mg/dL|0|10-400|0-90||apolipoprotein b;apo b;apob;apo lipoprotein b
apoa|Apolipoprotein A1|lipid|mg/dL|0|20-300|110-205|125-215|apolipoprotein a1;apo a1;apo lipoprotein a1
lpa|Lipoprotein(a)|lipid|mg/dL|1|0-400|0-30||lipoprotein a;lp a;lpa
ast|AST (SGOT)|liver|U/L|0|2-20000|10-40||sgot;ast;aspartate aminotransferase;ast sgot;sgot ast;aspartate transaminase;aspartate amino transferase;aspartate aminotransferase sgot;aspartate transaminase sgot;serum glutamic oxaloacetic transaminase
alt|ALT (SGPT)|liver|U/L|0|2-20000|10-40||sgpt;alt;alanine aminotransferase;alt sgpt;sgpt alt;alanine transaminase;alanine amino transferase;alanine aminotransferase sgpt;alanine transaminase sgpt;serum glutamic pyruvic transaminase
alp|Alkaline phosphatase|liver|U/L|0|5-5000|40-130||alkaline phosphatase;alp;alk phosphatase;sap;alkaline phosphatase alp;s alkaline phosphatase;alk phos
ggt|GGT|liver|U/L|0|2-5000|8-60|5-40|ggt;gamma glutamyl transferase;ggtp;gamma gt;gamma glutamyl transpeptidase;gamma glutamyltransferase;g g t p;gamma glutamyl transferase ggt
tbil|Bilirubin, total|liver|mg/dL|1|0-60|0.3-1.2||bilirubin total;total bilirubin;bilirubin;t bilirubin;s bilirubin total
dbil|Bilirubin, direct|liver|mg/dL|1|0-50|0-0.3||bilirubin direct;direct bilirubin;conjugated bilirubin;bilirubin conjugated;d bilirubin;bilirubin direct conjugated
ibil|Bilirubin, indirect|liver|mg/dL|1|0-50|0.1-1||bilirubin indirect;indirect bilirubin;unconjugated bilirubin;bilirubin unconjugated;i bilirubin;bilirubin indirect unconjugated
tp|Total protein|liver|g/dL|1|2-14|6-8||protein total;total protein;t protein;protein
alb|Albumin|liver|g/dL|1|0.8-7|3.5-5.5||albumin;s albumin;albumin bcg
glob|Globulin|liver|g/dL|1|0.5-10|2-3.5||globulin;s globulin;globulin calculated
agr|Albumin to globulin ratio|liver||1|0.1-6|1-2.2||a g ratio;albumin globulin ratio;alb globulin ratio;ag ratio;a g;albumin globulin;alb glob ratio
astalt|AST to ALT ratio|liver||1|0.05-20|0-2||sgot sgpt ratio;ast alt ratio;sgot sgpt;ast alt;de ritis ratio
ldh|LDH|heart|U/L|0|30-10000|80-225||ldh;lactate dehydrogenase;lactic dehydrogenase;lactate dehydrogenase ldh
urea|Urea|kidney|mg/dL|0|2-500|15-45||urea;blood urea;s urea;urea blood
bun|Urea nitrogen (BUN)|kidney|mg/dL|1|1-250|8-20||bun;blood urea nitrogen;urea nitrogen;urea nitrogen blood;blood urea nitrogen bun
creat|Creatinine|kidney|mg/dL|2|0.1-30|0.7-1.3|0.5-1.1|creatinine;s creatinine;creatinine blood;creatinine jaffe;creat
egfr|Kidney filter rate (eGFR)|kidney|mL/min|0|1-200|60-150||egfr;glomerular filtration rate;gfr;estimated gfr;est glomerular filtration rate;estimated glomerular filtration rate;gfr estimated;est glomerular filtration rate egfr;glomerular filtration rate egfr;egfr ckd epi;estimated glomerular filtration rate egfr
bunc|BUN to creatinine ratio|kidney||1|1-100|10-20||bun creatinine ratio;bun creat ratio;urea nitrogen creatinine ratio
ureac|Urea to creatinine ratio|kidney||1|2-250|||urea creatinine ratio;urea creat ratio
uric|Uric acid|kidney|mg/dL|1|0.5-30|3.5-7.2|2.6-6|uric acid;s uric acid;urate
na|Sodium|kidney|mmol/L|0|90-200|136-145||sodium;na;s sodium;sodium na;na+
k|Potassium|kidney|mmol/L|1|1-12|3.5-5||potassium;s potassium;potassium k;k+
cl|Chloride|kidney|mmol/L|0|50-160|98-106||chloride;s chloride;chloride cl;cl
hco3|Bicarbonate|kidney|mmol/L|0|3-60|23-28||bicarbonate;hco3;total co2;tco2;carbon dioxide total
ca|Calcium|kidney|mg/dL|1|3-20|8.6-10.2||calcium;calcium total;total calcium;s calcium;calcium ca
ica|Calcium, ionised|kidney|mmol/L|2|0.3-3|1.12-1.3||ionized calcium;ionised calcium;calcium ionized;calcium ionised
phos|Phosphorus|kidney|mg/dL|1|0.3-20|3-4.5||phosphorus;phosphorous;inorganic phosphorus;phosphate;phosphorus inorganic;s phosphorus
mg|Magnesium|kidney|mg/dL|1|0.3-10|1.6-2.6||magnesium;s magnesium
acr|Albumin in urine (ACR)|kidney|mg/g|0|0-20000|0-29||albumin creatinine ratio;acr;microalbumin creatinine ratio;urine albumin creatinine ratio;uacr;albumin creatinine ratio urine;urinary microalbumin creatinine ratio;microalbumin creatinine ratio urine
malb|Microalbumin in urine|kidney|mg/L|0|0-10000|0-29||microalbumin;urine microalbumin;microalbumin urine;urinary microalbumin;albumin urine
tsh|TSH|thyroid|µIU/mL|2|0-500|0.5-4||tsh;thyroid stimulating hormone;tsh ultrasensitive;ultrasensitive tsh;tsh 3rd generation;thyroid stimulating hormone tsh;thyrotropin;s tsh;tsh ultra sensitive;t s h;tsh us;hs tsh
t3|T3, total|thyroid|ng/dL|0|5-1000|80-180||t3;t3 total;total t3;triiodothyronine;total triiodothyronine;tri iodothyronine;triiodothyronine total;total triiodothyronine t3;triiodothyronine t3;tri iodothyronine total;t3 total triiodothyronine;triiodothyronine total t3;tri iodothyronine t3
t4|T4, total|thyroid|µg/dL|1|0.2-40|5-12||t4;t4 total;total t4;thyroxine;total thyroxine;thyroxine total;total thyroxine t4;thyroxine t4;t4 total thyroxine;thyroxine total t4
ft3|T3, free|thyroid|pg/mL|2|0.2-60|2.3-4.2||free t3;ft3;t3 free;free triiodothyronine;free triiodothyronine ft3;triiodothyronine free;free tri iodothyronine;free triiodothyronine t3
ft4|T4, free|thyroid|ng/dL|2|0.05-20|0.8-1.8||free t4;ft4;t4 free;free thyroxine;free thyroxine ft4;thyroxine free;free thyroxine t4
tpo|Thyroid antibodies (TPO)|thyroid|IU/mL|0|0-5000|0-34||anti tpo;tpo antibody;tpo ab;anti thyroid peroxidase;thyroid peroxidase antibody;anti tpo antibody;anti thyroid peroxidase antibody;tpo;ama;anti microsomal antibody;thyroid peroxidase ab;anti tpo ab
hb|Haemoglobin|blood|g/dL|1|2-26|13.5-17.5|12-16|hemoglobin;hb;hgb;hemoglobin hb;hb hemoglobin;hemoglobin hgb;hb%
rbc|Red cell count|blood|million/µL|2|0.5-10|4.5-5.9|4-5.2|rbc;rbc count;red blood cell count;total rbc;red blood cell;total rbc count;red cell count;erythrocyte count;r b c count;erythrocyte;rbc total;total red blood cell count;red blood cell count rbc
hct|Red cell share (PCV)|blood|%|1|5-80|41-51|36-47|hematocrit;pcv;hct;packed cell volume;hematocrit pcv;pcv hematocrit;packed cell volume pcv;hematocrit hct;pcv packed cell volume;p c v
mcv|Size of the red cells (MCV)|blood|fL|1|40-160|80-100||mcv;mean corpuscular volume;mean cell volume;mean corpuscular volume mcv;m c v
mch|Colour in each red cell (MCH)|blood|pg|1|8-60|27-33||mch;mean corpuscular hemoglobin;mean cell hemoglobin;mean corpuscular hemoglobin mch;m c h;mean corpuscular hb;mean corp hb
mchc|Colour strength (MCHC)|blood|g/dL|1|15-50|32-36||mchc;mean corpuscular hemoglobin concentration;mean cell hemoglobin concentration;mean corpuscular hemoglobin concentration mchc;m c h c;mean corpuscular hemo conc;mean corpuscular hemo conc mchc;mean corp hb conc;mean corpuscular hb concentration;mean corp hemoglobin conc
rdw|Spread in red cell size (RDW)|blood|%|1|5-50|11.5-14.5||rdw;rdw%;rdw %;rdw cv;rdw cv%;rbc distribution width;red cell distribution width;red cell distribution width rdw;rdw cv red cell distribution width;red cell distribution width rdw cv;red cell distribution width cv;r d w;red blood cell distribution width;red cell distribution width cv rdw cv
rdwsd|RDW-SD|blood|fL|1|15-150|39-46||rdw sd;red cell distribution width sd;red cell distribution width sd rdw sd
wbc|White cell count|blood|/µL|0|50-500000|4000-11000||wbc;wbc count;total leukocyte count;tlc;total wbc count;white blood cell count;leukocyte count;total leukocyte count tlc;total leukocyte count wbc;tc dc total count;white blood cell;total wbc;leukocyte;total white blood cell count;t l c;wbc total count;total leukocyte;white cell count;total leukocyte count tlc wbc
neut|Neutrophils|blood|%|0|0-100|40-80||neutrophil;polymorph;neutrophil polymorph;segmented neutrophil;polymorphs neutrophils;neutrophil percentage;neutrophil %;neutrophil segmented
lymph|Lymphocytes|blood|%|0|0-100|20-40||lymphocyte;lymphocyte percentage;lymphocyte %
mono|Monocytes|blood|%|0|0-100|2-10||monocyte;monocyte percentage;monocyte %
eos|Eosinophils|blood|%|0|0-100|1-6||eosinophil;eosinophil percentage;eosinophil %
baso|Basophils|blood|%|0|0-100|0-2||basophil;basophil percentage;basophil %
aneut|Neutrophils, number|blood|/µL|0|0-200000|2000-7000||absolute neutrophil count;anc;neutrophil absolute count;absolute neutrophil;neutrophil absolute;neutrophil abs;absolute neutrophil count anc
alymph|Lymphocytes, number|blood|/µL|0|0-300000|1000-3000||absolute lymphocyte count;alc;lymphocyte absolute count;absolute lymphocyte;lymphocyte absolute;lymphocyte abs;absolute lymphocyte count alc
amono|Monocytes, number|blood|/µL|0|0-50000|200-1000||absolute monocyte count;monocyte absolute count;absolute monocyte;monocyte absolute;monocyte abs;amc
aeos|Eosinophils, number|blood|/µL|0|0-100000|20-500||absolute eosinophil count;aec;eosinophil absolute count;absolute eosinophil;eosinophil absolute;eosinophil abs;absolute eosinophil count aec
abaso|Basophils, number|blood|/µL|0|0-20000|0-100||absolute basophil count;basophil absolute count;absolute basophil;basophil absolute;basophil abs;abc
plt|Platelets|blood|lakh/µL|2|0.01-30|1.5-4.5||platelet count;platelet;plt;total platelet count;thrombocyte count;plt count;platelet count plt
pct|Share of the platelets (PCT)|blood|%|2|0.01-2|0.15-0.5||pct;plateletcrit;platelet crit;plateletcrit pct;pct plateletcrit
mpv|Size of the platelets (MPV)|blood|fL|1|3-25|7-12||mpv;mean platelet volume;mean platelet volume mpv;m p v
pdw|PDW|blood|fL|1|2-60|9-17||pdw;platelet distribution width;platelet distribution width pdw
esr|ESR|blood|mm/hr|0|0-200|0-15|0-20|esr;erythrocyte sedimentation rate;erythrocyte sedimentation rate esr;esr westergren;e s r;esr 1st hour;sed rate
vitd|Vitamin D|vit|ng/mL|1|1-400|20-50||vitamin d;25 oh vitamin d;25 hydroxy vitamin d;vitamin d 25 hydroxy;vitamin d total;25 oh vitamin d total;vit d;vitamin d3;25 hydroxyvitamin d;vitamin d 25 oh;25 hydroxy vitamin d total;vitamin d 25 oh total;vitamin d total 25 hydroxy;25 oh vit d;vitamin d 25 hydroxy total;25 oh vitamin d3;25 hydroxycholecalciferol;vitamin d 25oh
b12|Vitamin B12|vit|pg/mL|0|20-6000|200-900||vitamin b12;vit b12;b12;cyanocobalamin;vitamin b12 cyanocobalamin;cobalamin;vitamin b12 level;vitamin b 12
folate|Folate (B9)|vit|ng/mL|1|0.3-80|4-20||folate;folic acid;vitamin b9;vitamin b9 folic acid;folic acid vitamin b9
iron|Iron|vit|µg/dL|0|3-1000|60-170|50-170|iron;s iron;iron total
tibc|Iron binding capacity (TIBC)|vit|µg/dL|0|50-900|250-425||tibc;total iron binding capacity;total iron binding capacity tibc
uibc|Free iron binding (UIBC)|vit|µg/dL|0|10-800|110-370||uibc;unsaturated iron binding capacity;unsat iron binding capacity;unsat iron binding capacity uibc
tsat|Iron saturation|vit|%|0|0-100|20-50||transferrin saturation;% transferrin saturation;iron saturation;% saturation;tsat;transferrin saturation %;percent saturation
trf|Transferrin|vit|mg/dL|0|50-700|200-360||transferrin;s transferrin
ferr|Ferritin (iron store)|vit|ng/mL|0|1-20000|24-336|11-307|ferritin;s ferritin
zinc|Zinc|vit|µg/dL|0|10-500|66-110||zinc;s zinc
crp|CRP|heart|mg/L|1|0-700|0-8||crp;c reactive protein;c reactive protein crp;crp quantitative;c reactive protein quantitative
hscrp|hs-CRP|heart|mg/L|1|0-700|0-3||hs crp;high sensitivity crp;high sensitivity c reactive protein;hscrp;hs c reactive protein;c reactive protein high sensitivity;c reactive protein hs;crp high sensitivity;high sensitive crp;cardio c reactive protein hscrp
homo|Homocysteine|heart|µmol/L|1|1-300|5-15||homocysteine;homocystine;homocysteine total
ck|Muscle enzyme (CK)|heart|U/L|0|5-200000|40-300|30-200|cpk;ck;creatine kinase;creatine phosphokinase;ck total;cpk total;creatine kinase ck;ck nac
amy|Amylase|heart|U/L|0|2-10000|25-125||amylase;s amylase
lip|Lipase|heart|U/L|0|2-10000|10-140||lipase;s lipase
testo|Testosterone, total|horm|ng/dL|0|2-3000|264-916|15-70|testosterone;testosterone total;total testosterone
prl|Prolactin|horm|ng/mL|1|0.2-5000|2-18|3-29|prolactin;s prolactin;prl
cort|Cortisol, morning|horm|µg/dL|1|0.2-200|5-25||cortisol;cortisol morning;cortisol am;cortisol 8 am
fsh|FSH|horm|mIU/mL|1|0.1-300|1-12||fsh;follicle stimulating hormone;follicle stimulating hormone fsh
lh|LH|horm|mIU/mL|1|0.1-300|1-9||lh;luteinizing hormone;luteinising hormone;luteinizing hormone lh
e2|Estradiol|horm|pg/mL|0|2-10000|10-40||estradiol;e2;estradiol e2
pth|Parathyroid hormone|horm|pg/mL|0|1-5000|10-65||pth;parathyroid hormone;intact pth;pth intact;parathyroid hormone intact
psa|PSA (prostate)|horm|ng/mL|2|0-5000|0-4||psa;psa total;total psa;prostate specific antigen;prostate specific antigen psa;prostate specific antigen total
pt|Prothrombin time|clot|sec|1|5-200|11-13.5||prothrombin time;pt;prothrombin time pt;pt test;patient prothrombin time
inr|INR|clot||1|0.5-20|0.8-1.2||inr;pt inr;international normalized ratio;international normalised ratio
aptt|aPTT|clot|sec|1|10-250|25-35||aptt;activated partial thromboplastin time;ptt;activated partial thromboplastin time aptt
ddimer|D-dimer|clot|ng/mL|0|10-200000|0-499||d dimer;ddimer
raf|Rheumatoid factor|heart|IU/mL|0|0-3000|0-14||ra factor;rheumatoid factor;rf;rheumatoid factor quantitative;ra factor quantitative;rheumatoid factor ra
aso|ASO titre|inf|IU/mL|0|0-5000|0-200||aso;aso titre;anti streptolysin o;aso titer;anti streptolysin o aso
uph|Urine pH|urine||1|3-10|4.5-8||ph;reaction ph;ph reaction;urine ph
usg|Urine density|urine||3|1-1.06|1.005-1.03||specific gravity;sp gravity;urine specific gravity`;

const pair = s => { const m = /^(-?[\d.]+)-(-?[\d.]+)$/.exec(s || ''); return m ? [+m[1], +m[2]] : null; };
export const TESTS = T.trim().split('\n').map(l => { const [id, n, g, u, d, may, m, f, al] = l.split('|'); return { id, n, g, u, d: +d, may: pair(may), m: pair(m), f: pair(f) || pair(m), al: al.split(';') }; });

// Results in words. want: what a healthy result looks like. id | name | group | names | words that are fine
const W = `
ucol|Urine colour|urine|colour;color;urine colour|pale yellow;yellow;straw;light yellow;colourless;colorless;amber
uapp|Urine clearness|urine|appearance;clarity;transparency;turbidity|clear;slightly hazy
uprot|Protein in urine|urine|protein;albumin;urine protein;protein urine;urine albumin;proteins|nil;negative;absent;not detected;none;normal
uglu|Sugar in urine|urine|glucose;sugar;urine sugar;urine glucose;glucose urine;sugar urine|nil;negative;absent;not detected;none;normal
uket|Ketones in urine|urine|ketone;ketone body;urine ketone;ketones;acetone|nil;negative;absent;not detected;none
ubld|Blood in urine|urine|blood;occult blood;urine blood|nil;negative;absent;not detected;none
ubil|Bilirubin in urine|urine|bilirubin;bile pigment;bile pigments;urine bilirubin|nil;negative;absent;not detected;none
ubs|Bile salts in urine|urine|bile salt;bile salts|nil;negative;absent;not detected;none
uuro|Urobilinogen|urine|urobilinogen;urine urobilinogen|normal;nil;negative;absent;not increased;0.2;trace
unit|Nitrite in urine|urine|nitrite;nitrites;urine nitrite|nil;negative;absent;not detected;none
uleu|White cell test in urine|urine|leukocyte esterase;leukocyte;leukocytes esterase|nil;negative;absent;not detected;none
upus|Pus cells in urine|urine|pus cell;pus cells;wbc;pus cells wbc;pus cells leukocytes|nil;0-1;0-2;0-3;0-4;0-5;1-2;1-3;2-3;2-4;3-4;3-5;4-5;occasional;absent;none seen;not detected
urbc|Red cells in urine|urine|rbc;red blood cell;red blood cells;erythrocyte|nil;absent;not detected;none seen;0-1;0-2;1-2;none
uepi|Skin cells in urine|urine|epithelial cell;epithelial cells;epithelial|nil;0-1;0-2;0-3;0-4;0-5;1-2;1-3;2-3;2-4;3-4;3-5;4-5;occasional;few;absent
ucot|Nicotine trace (cotinine)|urine|cotinine;urine cotinine;urine cotinine test;cotinine test;cotinine urine;urine for cotinine|negative;nil;absent;not detected
ucas|Casts in urine|urine|cast;casts|nil;absent;not detected;none seen;not seen;none
ucry|Crystals in urine|urine|crystal;crystals|nil;absent;not detected;none seen;not seen;none
ubac|Bacteria in urine|urine|bacteria|nil;absent;not detected;none seen;not seen;none
uyea|Yeast in urine|urine|yeast cell;yeast cells;yeast|nil;absent;not detected;none seen;not seen;none
hbsag|Hepatitis B (HBsAg)|inf|hbsag;hepatitis b surface antigen;hbsag hepatitis b surface antigen;hepatitis b surface antigen hbsag|non reactive;negative;not detected;nonreactive
hcv|Hepatitis C (HCV)|inf|anti hcv;hcv;hcv antibody;hepatitis c antibody;anti hcv antibody|non reactive;negative;not detected;nonreactive
hiv|HIV 1 and 2|inf|hiv;hiv 1 2;hiv i ii;hiv antibody;hiv 1 2 antibody;hiv i ii antibody|non reactive;negative;not detected;nonreactive
vdrl|Syphilis (VDRL)|inf|vdrl;rpr;vdrl rpr|non reactive;negative;not detected;nonreactive
malp|Malaria|inf|malaria parasite;malarial parasite;mp;malaria antigen;malarial antigen;p vivax;p falciparum|not seen;negative;absent;not detected;not found;nil
dns1|Dengue NS1|inf|dengue ns1;dengue ns1 antigen;ns1 antigen|non reactive;negative;not detected
crpq|CRP, quick test|heart|crp qualitative;c reactive protein qualitative|negative;non reactive
bgrp|Blood group|blood|blood group;abo group;abo grouping;blood grouping;abo blood group|a;b;ab;o;positive;negative
rh|Rh factor|blood|rh factor;rh type;rh typing;rh d type;rh d|positive;negative`;
export const WORDS = W.trim().split('\n').map(l => { const [id, n, g, al, ok] = l.split('|'); return { id, n, g, text: 1, al: al.split(';'), ok: ok.split(';') }; });
export const labBy = Object.fromEntries([...TESTS, ...WORDS].map(t => [t.id, t]));

/** How many of our unit make one of theirs. Keys as cleanUnit() in lab.js writes them. */
const mass = { 'g/dl': 1000, 'mg/dl': 1, 'ug/dl': .001, 'mg/l': .1, 'g/l': 100 }, cells = { '/ul': 1, '10^3/ul': 1000, '10^9/l': 1000, 'lakh/ul': 100000, '10^6/l': 1 }, enz = { 'u/l': 1, 'iu/l': 1, 'ukat/l': 60, 'u/ml': 1000 }, tenth = { 'g/dl': 1, 'g/l': .1, 'mg/dl': .001 }, salt = { 'mmol/l': 1, 'meq/l': 1 }, iu = { 'uiu/ml': 1, 'miu/l': 1, 'miu/ml': 1000, 'iu/l': 1000 };
const chol = { ...mass, 'mmol/l': 38.67 }, glu = { ...mass, 'mmol/l': 18.016 }, bil = { ...mass, 'umol/l': .05848 }, fe = { 'ug/dl': 1, 'umol/l': 5.587, 'ug/l': .1, 'mg/l': 100 };
const ngml = { 'ng/ml': 1, 'ug/l': 1, 'ng/dl': .01, 'pg/ml': .001, 'ug/dl': 10, 'mg/l': 1000 }, miu = { 'miu/ml': 1, 'iu/l': 1, 'uiu/ml': .001, 'miu/l': .001 }, iuml = { 'iu/ml': 1, 'u/ml': 1, 'iu/l': .001, 'kiu/l': 1, 'miu/ml': .001 };
export const UNITS = {
  fbs: glu, ppbs: glu, rbs: glu, eag: glu, a1c: { '%': 1, 'mmol/mol': 0 }, insulin: { ...iu, 'pmol/l': .144, 'u/ml': 1e6 }, homa: {}, tc: chol, hdl: chol, ldl: chol, vldl: chol, nonhdl: chol, tg: { ...mass, 'mmol/l': 88.57 }, apob: mass, apoa: mass, lpa: { 'mg/dl': 1, 'mg/l': .1, 'g/l': 100, 'nmol/l': .4184 },
  ast: enz, alt: enz, alp: enz, ggt: enz, ldh: enz, ck: enz, amy: enz, lip: enz, tbil: bil, dbil: bil, ibil: bil, tp: tenth, alb: { ...tenth, 'umol/l': .00665 }, glob: tenth,
  urea: { ...mass, 'mmol/l': 6.006 }, bun: { ...mass, 'mmol/l': 2.801 }, creat: { ...mass, 'umol/l': .01131, 'mmol/l': 11.31 }, egfr: { 'ml/min': 1, 'ml/sec': 60 }, uric: { ...mass, 'umol/l': .01681, 'mmol/l': 16.81 }, na: salt, k: { ...salt, 'mg/dl': .2558 }, cl: salt, hco3: salt, ca: { ...mass, 'mmol/l': 4.008, 'meq/l': 2.004 }, ica: { 'mmol/l': 1, 'mg/dl': .2495, 'meq/l': .5 }, phos: { ...mass, 'mmol/l': 3.097 }, mg: { ...mass, 'mmol/l': 2.431, 'meq/l': 1.215 }, acr: { 'mg/g': 1, 'ug/mg': 1, 'mg/mmol': 8.84, 'mg/gm': 1 }, malb: { 'mg/l': 1, 'ug/ml': 1, 'mg/dl': 10 },
  tsh: iu, t3: { 'ng/dl': 1, 'ng/ml': 100, 'nmol/l': 65.1, 'ug/dl': 1000, 'ug/l': 100, 'pg/ml': .1 }, t4: { 'ug/dl': 1, 'nmol/l': .0777, 'ng/ml': .1, 'ug/l': .1, 'ng/dl': .001, 'pg/ml': .0001 }, ft3: { 'pg/ml': 1, 'pmol/l': .651, 'ng/dl': 10, 'ng/l': 1, 'pg/dl': .01 }, ft4: { 'ng/dl': 1, 'pmol/l': .0777, 'pg/ml': .1, 'ng/l': .1, 'ng/ml': 100 }, tpo: iuml,
  pct: { '%': 1 }, hb: tenth, rbc: { 'mill/ul': 1, '10^12/l': 1, '10^6/ul': 1 }, hct: { '%': 1, 'l/l': 100 }, mcv: { fl: 1, 'um3': 1, 'cu.um': 1 }, mch: { pg: 1 }, mchc: { 'g/dl': 1, '%': 1, 'g/l': .1 }, rdw: { '%': 1 }, rdwsd: { fl: 1 }, wbc: cells, aneut: cells, alymph: cells, amono: cells, aeos: cells, abaso: cells, neut: { '%': 1 }, lymph: { '%': 1 }, mono: { '%': 1 }, eos: { '%': 1 }, baso: { '%': 1 }, plt: { 'lakh/ul': 1, '10^3/ul': .01, '10^9/l': .01, '/ul': .00001 }, mpv: { fl: 1 }, pdw: { fl: 1, '%': 1 }, esr: { 'mm/hr': 1 },
  vitd: { 'ng/ml': 1, 'nmol/l': .4006, 'ug/l': 1 }, b12: { 'pg/ml': 1, 'pmol/l': 1.355, 'ng/l': 1, 'ng/ml': 1000 }, folate: { 'ng/ml': 1, 'nmol/l': .4413, 'ug/l': 1 }, iron: fe, tibc: fe, uibc: fe, tsat: { '%': 1 }, trf: mass, ferr: ngml, zinc: { 'ug/dl': 1, 'umol/l': 6.54, 'ug/l': .1 }, crp: { 'mg/l': 1, 'mg/dl': 10, 'ug/ml': 1, 'ug/dl': .01, 'ng/ml': .001 }, hscrp: { 'mg/l': 1, 'mg/dl': 10, 'ug/ml': 1, 'ng/ml': .001 }, homo: { 'umol/l': 1, 'mg/l': 7.397 },
  testo: { 'ng/dl': 1, 'ng/ml': 100, 'nmol/l': 28.84, 'pg/ml': .1 }, prl: { ...ngml, 'uiu/ml': .0472, 'miu/l': .0472 }, cort: { 'ug/dl': 1, 'nmol/l': .03625, 'ng/ml': .1, 'ug/l': .1 }, fsh: miu, lh: miu, e2: { 'pg/ml': 1, 'pmol/l': .2724, 'ng/l': 1, 'ng/dl': 10 }, pth: { 'pg/ml': 1, 'pmol/l': 9.43, 'ng/l': 1 }, psa: ngml, pt: { sec: 1 }, aptt: { sec: 1 }, inr: {}, ddimer: { 'ng/ml': 1, 'ug/ml': 1000, 'mg/l': 1000, 'ug/l': 1 }, raf: iuml, aso: iuml,
};
/** Well known steps for some tests, used for the word and the colours: [until (not included), word, colour]. Colours: b low, g fine, y look, r far off. */
export const BANDS = {
  fbs: [[70, 'Low', 'b'], [100, 'Normal', 'g'], [126, 'Raised', 'y'], [200, 'High', 'r']], ppbs: [[70, 'Low', 'b'], [140, 'Normal', 'g'], [200, 'Raised', 'y'], [320, 'High', 'r']], a1c: [[4, 'Low', 'b'], [5.7, 'Normal', 'g'], [6.5, 'Raised', 'y'], [10, 'High', 'r']],
  tc: [[200, 'Desirable', 'g'], [240, 'Borderline', 'y'], [320, 'High', 'r']], tg: [[150, 'Normal', 'g'], [200, 'Borderline', 'y'], [500, 'High', 'r'], [700, 'Very high', 'r']], ldl: [[100, 'Good', 'g'], [130, 'Near good', 'g'], [160, 'Borderline', 'y'], [240, 'High', 'r']], nonhdl: [[130, 'Good', 'g'], [160, 'Near good', 'g'], [190, 'Borderline', 'y'], [270, 'High', 'r']],
  vitd: [[12, 'Very low', 'r'], [20, 'Low', 'y'], [50, 'Enough', 'g'], [100, 'More than needed', 'y'], [150, 'Too much', 'r']], egfr: [[15, 'Very low', 'r'], [30, 'Low', 'r'], [60, 'Lowered', 'y'], [120, 'Good', 'g']], acr: [[30, 'Normal', 'g'], [300, 'Raised', 'y'], [500, 'High', 'r']], hscrp: [[1, 'Low', 'g'], [3, 'Middle', 'g'], [10, 'Raised', 'y'], [20, 'High', 'r']],
};
/** Call a doctor today: under the first or from the second number on. On the careful side of what hospital labs phone through. */
export const TODAY = { fbs: [54, 300], ppbs: [54, 350], rbs: [54, 350], na: [125, 155], k: [3, 6], ca: [7, 12], ica: [.9, 1.6], mg: [1, 5], phos: [1, 9], hb: [7, 20], plt: [.5, 10], wbc: [2000, 30000], aneut: [1000, 1e9], creat: [0, 4], egfr: [15, 1e9], urea: [0, 200], bun: [0, 93], alt: [0, 400], ast: [0, 400], tbil: [0, 5], inr: [0, 5], ck: [0, 5000], lip: [0, 420], amy: [0, 375], tg: [0, 1000], hco3: [15, 40] };

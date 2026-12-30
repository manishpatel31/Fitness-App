// Dish list. Energy and protein are typical home-cooking estimates for the portion named, not lab values.
// The kcal column is the plain estimate; MARGIN is added on top when the list is read, so intake is never under-counted.
export const MARGIN = 1.10;
export const safeK = k => k < 30 ? Math.ceil(k * MARGIN - 1e-9) : Math.ceil(k * MARGIN / 5 - 1e-9) * 5;
// id | name | Hindi | group | portion | kcal | protein g | v veg, e egg, n non-veg | o = changes with oil | other spellings
const RAW = `
roti|Roti|रोटी|bread|1 medium, 40 g|120|3|v||chapati phulka chapathi
rotighee|Roti with ghee|घी रोटी|bread|1 medium, 45 g|150|3|v||ghee chapati
paratha|Plain paratha|पराठा|bread|1 medium, 65 g|220|4|v|o|
alooparatha|Aloo paratha|आलू पराठा|bread|1 medium, 120 g|290|5|v|o|potato
sattuparatha|Sattu paratha|सत्तू पराठा|bihari|1 medium, 110 g|300|8|v|o|
gobhiparatha|Gobhi paratha|गोभी पराठा|bread|1 medium, 120 g|260|5|v|o|cauliflower
paneerparatha|Paneer paratha|पनीर पराठा|bread|1 medium, 120 g|330|10|v|o|
methiparatha|Methi paratha|मेथी पराठा|bread|1 medium, 70 g|230|5|v|o|
puri|Puri|पूरी|bread|1 small, 25 g|110|2|v||poori
kachori|Kachori|कचौड़ी|snack|1 medium|210|4|v||kachauri
naan|Naan|नान|bread|1 piece|260|8|v||nan
butternaan|Butter naan|बटर नान|bread|1 piece|320|8|v||
tandoori|Tandoori roti|तंदूरी रोटी|bread|1 piece|140|4|v||
bajraroti|Bajra roti|बाजरा रोटी|bread|1 medium|130|3|v||
makkiroti|Makki roti|मकई की रोटी|bihari|1 medium|165|3|v||makai corn maize
maruaroti|Marua roti|मड़ुआ रोटी|bihari|1 medium|120|2.5|v||ragi madua
chawalroti|Rice roti|चावल की रोटी|bihari|1 medium|125|2|v||chawal
bread|Bread|ब्रेड|bread|1 slice|80|2.5|v||toast
brownbread|Brown bread|ब्राउन ब्रेड|bread|1 slice|70|3|v||
breadbutter|Bread and butter|ब्रेड बटर|bread|1 slice|110|2.5|v||toast makhan
pav|Pav|पाव|bread|1 piece|110|3.5|v||bun
rice|Rice|चावल|rice|1 katori, 150 g|200|2.5|v||bhat chawal steamed
brownrice|Brown rice|ब्राउन राइस|rice|1 katori, 150 g|180|3|v||
jeerarice|Jeera rice|जीरा राइस|rice|1 katori, 150 g|235|3|v|o|
pulao|Veg pulao|पुलाव|rice|1 katori, 150 g|240|4|v|o|pulav
friedrice|Veg fried rice|फ्राइड राइस|rice|1 plate, 300 g|500|9|v|o|chinese
khichdi|Khichdi|खिचड़ी|rice|1 katori, 180 g|200|6|v||khichri
dahichawal|Curd rice|दही चावल|rice|1 katori, 180 g|190|4|v||dahi bhat
vegbiryani|Veg biryani|वेज बिरयानी|rice|1 plate, 300 g|500|10|v|o|
arhardal|Arhar dal|अरहर दाल|dal|1 katori, 150 g|160|7|v||toor tur daal
moongdal|Moong dal|मूंग दाल|dal|1 katori, 150 g|150|7.5|v||mung daal
masoordal|Masoor dal|मसूर दाल|dal|1 katori, 150 g|150|8|v||daal
chanadal|Chana dal|चना दाल|dal|1 katori, 150 g|180|8|v||daal
uraddal|Urad dal|उड़द दाल|dal|1 katori, 150 g|170|8|v||kali daal
dalfry|Dal fry|दाल फ्राई|dal|1 katori, 150 g|200|8|v|o|tadka daal
dalmakhani|Dal makhani|दाल मखनी|dal|1 katori, 150 g|260|9|v|o|daal
rajma|Rajma|राजमा|dal|1 katori, 150 g|210|9|v|o|kidney beans
chole|Chole|छोले|dal|1 katori, 150 g|240|9|v|o|chana masala chhole kabuli
kalachana|Kala chana curry|काला चना|dal|1 katori, 150 g|200|9|v|o|black
sambar|Sambar|सांभर|dal|1 katori, 150 g|120|4.5|v||sambhar
kadhi|Kadhi bari|कढ़ी बरी|bihari|1 katori, 150 g|170|6|v|o|kadhi pakora badi
dalpitha|Dal pitha|दाल पीठा|bihari|1 piece|95|3.5|v||pittha
aloobhujia|Aloo bhujia|आलू भुजिया|sabzi|1 katori, 120 g|210|2.5|v|o|potato fry
aloosabzi|Aloo sabzi|आलू की सब्जी|sabzi|1 katori, 150 g|170|3|v|o|potato curry rasedar
aloogobhi|Aloo gobhi|आलू गोभी|sabzi|1 katori, 120 g|160|3.5|v|o|cauliflower
aloomatar|Aloo matar|आलू मटर|sabzi|1 katori, 130 g|170|4.5|v|o|peas
gobhi|Gobhi sabzi|गोभी की सब्जी|sabzi|1 katori, 120 g|135|3|v|o|cauliflower phool
bhindi|Bhindi|भिंडी|sabzi|1 katori, 100 g|145|2.5|v|o|okra bhujia ladyfinger
lauki|Lauki sabzi|लौकी|sabzi|1 katori, 150 g|110|1.5|v|o|kaddu ghiya bottle gourd
nenua|Nenua sabzi|नेनुआ|bihari|1 katori, 130 g|105|1.5|v|o|torai turai ridge sponge gourd ghiura
parwal|Parwal sabzi|परवल|bihari|1 katori, 120 g|145|2.5|v|o|potol pointed gourd bhujia
karela|Karela|करेला|sabzi|1 katori, 100 g|145|2|v|o|bitter gourd bhujia
baingan|Baingan sabzi|बैंगन|sabzi|1 katori, 120 g|145|2|v|o|brinjal eggplant
kaddu|Kaddu sabzi|कद्दू|sabzi|1 katori, 130 g|125|1.5|v|o|kohda pumpkin konhra
palak|Palak saag|पालक साग|sabzi|1 katori, 130 g|115|3.5|v|o|spinach
sarsosaag|Sarson saag|सरसों साग|sabzi|1 katori, 130 g|145|4|v|o|mustard greens
chanasaag|Chana saag|चने का साग|bihari|1 katori, 130 g|125|4|v|o|
lalsaag|Lal saag|लाल साग|bihari|1 katori, 120 g|110|3|v|o|red amaranth
pattagobhi|Patta gobhi|पत्ता गोभी|sabzi|1 katori, 120 g|120|2|v|o|cabbage bandh
beans|Beans sabzi|बीन्स|sabzi|1 katori, 120 g|120|2.5|v|o|french sem
mixveg|Mixed veg|मिक्स वेज|sabzi|1 katori, 130 g|155|3|v|o|
kathal|Kathal sabzi|कटहल|bihari|1 katori, 150 g|200|3|v|o|jackfruit
oal|Oal sabzi|ओल|bihari|1 katori, 130 g|185|2.5|v|o|suran jimikand yam
arbi|Arbi sabzi|अरबी|sabzi|1 katori, 120 g|185|2.5|v|o|kachu pechki taro
matarpaneer|Matar paneer|मटर पनीर|sabzi|1 katori, 150 g|270|10|v|o|
palakpaneer|Palak paneer|पालक पनीर|sabzi|1 katori, 150 g|260|11|v|o|
paneermasala|Paneer butter masala|पनीर बटर मसाला|sabzi|1 katori, 150 g|360|12|v|o|shahi
paneerbhurji|Paneer bhurji|पनीर भुर्जी|sabzi|1 katori, 120 g|300|15|v|o|
soyabean|Soyabean curry|सोयाबीन|sabzi|1 katori, 150 g|210|13|v|o|soya chunks nutrela badi
malaikofta|Malai kofta|मलाई कोफ्ता|sabzi|1 katori, 150 g|370|8|v|o|
litti|Litti|लिट्टी|bihari|1 medium, 90 g|240|6|v||
littighee|Litti dipped in ghee|घी लिट्टी|bihari|1 medium, 100 g|330|6|v||
aloochokha|Aloo chokha|आलू चोखा|bihari|1 katori, 130 g|160|2.5|v|o|bharta mashed potato
bainganchokha|Baingan chokha|बैंगन चोखा|bihari|1 katori, 130 g|110|2|v|o|bharta brinjal
tamatarchokha|Tomato chokha|टमाटर चोखा|bihari|1 katori|75|1.5|v|o|tamatar chutney
sattudrink|Sattu sharbat, salted|सत्तू शरबत|bihari|1 glass, 30 g sattu|130|7|v||drink namkeen ghol
sattusweet|Sattu sharbat, sweet|मीठा सत्तू|bihari|1 glass, 30 g sattu|200|7|v||drink meetha ghol
churadahi|Chura dahi|चूड़ा दही|bihari|1 plate, 60 g chura|420|10|v||poha curd chuda
churafry|Chura bhuja|चूड़ा भूजा|bihari|1 katori, 45 g|220|3|v|o|fried chuda
bhuja|Bhuja mix with chana|भूजा|bihari|1 bowl, 40 g|165|5|v||bhunja murmura chabena
murmura|Murmura|मुरमुरा|bihari|1 bowl, 20 g|75|1|v||mudhi muri puffed rice farhi
jhalmuri|Jhalmuri|झालमुड़ी|snack|1 bowl|200|4|v||bhel muri
ghugni|Ghugni|घुगनी|bihari|1 katori, 150 g|210|8|v|o|chana matar
makhana|Roasted makhana|मखाना|bihari|1 bowl, 30 g|125|3|v||fox nuts phool
makhanakheer|Makhana kheer|मखाना खीर|sweet|1 katori, 150 g|250|6|v||
thekua|Thekua|ठेकुआ|bihari|1 piece, 30 g|150|1.5|v||khajur
khaja|Khaja|खाजा|bihari|1 piece|170|2|v||silao
tilkut|Tilkut|तिलकुट|bihari|1 piece|110|2|v||til gaya
anarsa|Anarsa|अनरसा|bihari|1 piece|120|1.5|v||
laai|Lai|लाई|bihari|1 piece|130|2|v||barh ramdana laddu
malpua|Malpua|मालपुआ|bihari|1 piece|200|3|v||pua
parwalmithai|Parwal mithai|परवल की मिठाई|bihari|1 piece|130|3|v||
chandrakala|Chandrakala|चंद्रकला|bihari|1 piece|220|3|v||pidukiya gujiya
balushahi|Balushahi|बालूशाही|bihari|1 piece|210|2.5|v||
adauri|Adauri bari sabzi|अदौरी बरी|bihari|1 katori|200|7|v|o|badi
tarua|Tarua|तरुआ|bihari|1 piece|70|1|v|o|bachka pakora
bachka|Bachka|बचका|bihari|1 piece|65|1.5|v|o|pakoda
kulthidal|Kulthi dal|कुलथी दाल|bihari|1 katori, 150 g|150|8|v||horse gram
rasiaw|Rasiaw kheer|रसिआव|bihari|1 katori|240|3|v||gud rice jaggery
egg|Boiled egg|अंडा उबला|nonveg|1 egg|80|6.5|e||anda egg
eggwhite|Egg white|अंडे की सफेदी|nonveg|1 egg|17|3.5|e||anda
omelette|Omelette|ऑमलेट|nonveg|2 eggs|230|13|e|o|omlet
friedegg|Fried egg|अंडा फ्राई|nonveg|1 egg|110|6.5|e|o|half fry anda poach
eggbhurji|Egg bhurji|अंडा भुर्जी|nonveg|2 eggs|250|13|e|o|anda scrambled
eggcurry|Egg curry|अंडा करी|nonveg|2 eggs, with gravy|300|14|e|o|anda jhol
eggroll|Egg roll|एग रोल|snack|1 roll|400|12|e|o|anda
breadomelette|Bread omelette|ब्रेड ऑमलेट|nonveg|1 plate|400|17|e|o|anda
chickencurry|Chicken curry|चिकन करी|nonveg|1 katori, 150 g|280|22|n|o|murga jhol
chickenfry|Chicken fry|चिकन फ्राई|nonveg|1 piece, 90 g|230|17|n|o|murga
chickengrill|Grilled or tandoori chicken|तंदूरी चिकन|nonveg|1 piece, 110 g|180|22|n||roast tikka murga
butterchicken|Butter chicken|बटर चिकन|nonveg|1 katori, 150 g|380|21|n|o|
chickenbiryani|Chicken biryani|चिकन बिरयानी|nonveg|1 plate, 350 g|640|26|n|o|
chickenroll|Chicken roll|चिकन रोल|snack|1 roll|460|19|n|o|
chilli|Chilli chicken|चिली चिकन|nonveg|1 plate|470|28|n|o|
muttoncurry|Mutton curry|मटन करी|nonveg|1 katori, 150 g|350|21|n|o|champaran ahuna handi meat gosht
muttonbiryani|Mutton biryani|मटन बिरयानी|nonveg|1 plate, 350 g|700|26|n|o|
keema|Keema|कीमा|nonveg|1 katori, 130 g|320|20|n|o|
fishcurry|Fish curry|मछली करी|nonveg|1 piece, 100 g|210|18|n|o|machhli rohu katla jhol macchi
fishfry|Fish fry|मछली फ्राई|nonveg|1 piece, 100 g|230|18|n|o|machhli macchi
prawn|Prawn curry|झींगा|nonveg|1 katori, 150 g|210|18|n|o|jhinga
liver|Chicken liver|कलेजी|nonveg|1 katori|210|22|n|o|kaleji
poha|Poha|पोहा|breakfast|1 plate, 200 g|290|5|v|o|
upma|Upma|उपमा|breakfast|1 plate, 200 g|290|6|v|o|suji
idli|Idli|इडली|breakfast|1 piece|60|2|v||
dosa|Plain dosa|डोसा|breakfast|1 piece|160|4|v|o|
masaladosa|Masala dosa|मसाला डोसा|breakfast|1 piece|290|6|v|o|
vada|Medu vada|वड़ा|breakfast|1 piece|130|4|v||
chilla|Besan chilla|बेसन चीला|breakfast|1 piece|150|6|v|o|cheela
moongchilla|Moong chilla|मूंग चीला|breakfast|1 piece|140|7|v|o|cheela
oats|Oats with milk|ओट्स|breakfast|1 bowl|220|9|v||
masalaoats|Masala oats|मसाला ओट्स|breakfast|1 bowl|170|5|v||
daliya|Daliya|दलिया|breakfast|1 bowl|180|6|v||dalia porridge
cornflakes|Cornflakes with milk|कॉर्नफ्लेक्स|breakfast|1 bowl|200|7|v||
sprouts|Sprouts|अंकुरित|breakfast|1 katori|90|7|v||ankurit moong chana
sandwich|Veg sandwich|सैंडविच|breakfast|1 piece|240|7|v||
maggi|Maggi|मैगी|snack|1 packet|330|8|v||noodles
pasta|Pasta|पास्ता|snack|1 plate|380|10|v|o|
chowmein|Veg chowmein|चाऊमीन|snack|1 plate, 300 g|500|9|v|o|noodles chow mein
eggchowmein|Egg chowmein|एग चाऊमीन|snack|1 plate, 330 g|570|15|e|o|noodles
chickenchowmein|Chicken chowmein|चिकन चाऊमीन|snack|1 plate, 350 g|610|22|n|o|noodles
vegmomo|Veg momo|वेज मोमो|snack|1 piece|45|1.2|v||momos
chickenmomo|Chicken momo|चिकन मोमो|snack|1 piece|55|2.6|n||momos
samosa|Samosa|समोसा|snack|1 medium, 90 g|270|4|v||singhara
pakora|Pakora|पकौड़ा|snack|1 piece|65|1.2|v||pakoda bhajiya pyaji
aloochop|Aloo chop|आलू चॉप|snack|1 piece|170|2.5|v||
panipuri|Pani puri|गोलगप्पा|snack|6 pieces|210|3.5|v||golgappa phuchka
chaat|Chaat|चाट|snack|1 plate|360|8|v||tikki
alootikki|Aloo tikki|आलू टिक्की|snack|1 piece|150|2.5|v|o|
pavbhaji|Pav bhaji|पाव भाजी|snack|1 plate|530|12|v|o|
cholebhature|Chole bhature|छोले भटूरे|snack|1 plate|780|19|v|o|
burger|Veg burger|बर्गर|snack|1 piece|330|8|v||
pizza|Pizza|पिज़्ज़ा|snack|1 slice|250|10|v||
fries|French fries|फ्रेंच फ्राइज़|snack|1 plate|320|4|v||chips finger
namkeen|Namkeen|नमकीन|snack|1 handful, 30 g|170|4|v||bhujia sev mixture
chips|Potato chips|चिप्स|snack|1 small pack|160|2|v||lays
kurkure|Kurkure|कुरकुरे|snack|1 pack of ₹10, 40 g|225|2.5|v||
biscuit|Biscuit|बिस्कुट|snack|2 pieces|70|1|v||marie parle cookie
creambiscuit|Cream biscuit|क्रीम बिस्कुट|snack|2 pieces|105|1|v||
rusk|Rusk|रस्क|snack|1 piece|45|1|v||toast
mathri|Mathri or nimki|निमकी|snack|2 pieces|130|2|v||namakpara
roastedchana|Roasted chana|भुना चना|snack|1 handful, 30 g|115|6.5|v||bhuna
peanuts|Roasted peanuts|मूंगफली|snack|1 handful, 30 g|170|7.5|v||mungfali badam chinia
bhutta|Bhutta|भुट्टा|snack|1 cob|130|4|v||corn makai
soup|Veg soup|सूप|snack|1 bowl|80|2.5|v||
salad|Salad|सलाद|fruit|1 katori|25|1|v||kheera tamatar cucumber
kheera|Cucumber|खीरा|fruit|1 medium|20|1|v||
chai|Chai with sugar|चाय|drink|1 cup, 150 ml|85|2|v||tea
chainosugar|Chai, no sugar|फीकी चाय|drink|1 cup|45|2|v||tea phiki
blacktea|Lemon or black tea|नींबू चाय|drink|1 cup|20|0|v||nimbu lal
greentea|Green tea|ग्रीन टी|drink|1 cup|2|0|v||
coffee|Coffee with milk|कॉफी|drink|1 cup|90|3|v||
blackcoffee|Black coffee|ब्लैक कॉफी|drink|1 cup|5|0|v||
milk|Milk|दूध|dairy|1 glass, 250 ml|165|8|v||doodh
tonedmilk|Toned milk|टोन्ड दूध|dairy|1 glass, 250 ml|145|7.5|v||doodh sudha
haldimilk|Haldi milk|हल्दी दूध|dairy|1 glass, 250 ml|185|8|v||doodh turmeric
lassi|Sweet lassi|लस्सी|drink|1 glass, 250 ml|250|7|v||
chaas|Chaas|छाछ|drink|1 glass|45|2.5|v||mattha buttermilk
nimbupani|Nimbu pani with sugar|नींबू पानी|drink|1 glass|70|0|v||lemon shikanji
coconut|Coconut water|नारियल पानी|drink|1 glass|45|0.5|v||dab nariyal
colddrink|Cold drink|कोल्ड ड्रिंक|drink|1 glass|105|0|v||coke pepsi thums soda
juice|Packed fruit juice|जूस|drink|1 glass|120|0.5|v||
sugarcane|Sugarcane juice|गन्ने का रस|drink|1 glass|160|0|v||ganna
beer|Beer|बीयर|drink|1 bottle, 330 ml|145|1|v||
dahi|Dahi|दही|dairy|1 katori, 150 g|100|5|v||curd yogurt
mishtidoi|Sweet dahi|मीठा दही|dairy|1 katori, 150 g|180|5|v||meetha mishti
raita|Raita|रायता|dairy|1 katori, 150 g|100|3.5|v||boondi
paneer|Paneer|पनीर|dairy|50 g|155|9|v||raw
ghee|Ghee|घी|dairy|1 teaspoon|45|0|v||
butter|Butter|मक्खन|dairy|1 teaspoon|35|0|v||makhan
cheese|Cheese|चीज़|dairy|1 slice|65|4|v||
chutney|Green chutney|हरी चटनी|sabzi|1 tablespoon|15|0.5|v||dhaniya pudina
achar|Achar|अचार|sabzi|1 teaspoon|25|0|v||pickle
papad|Roasted papad|पापड़|snack|1 piece|35|2|v||
friedpapad|Fried papad|तला पापड़|snack|1 piece|65|2|v||tilauri
whey|Whey protein|व्हे प्रोटीन|dairy|1 scoop|120|24|v||shake
banana|Banana|केला|fruit|1 medium|105|1.3|v||kela
apple|Apple|सेब|fruit|1 medium|95|0.5|v||seb
guava|Guava|अमरूद|fruit|1 medium|65|2.5|v||amrud
orange|Orange|संतरा|fruit|1 medium|60|1.2|v||santra
papaya|Papaya|पपीता|fruit|1 katori|60|0.7|v||papita
mango|Mango|आम|fruit|1 medium|150|1.5|v||aam malda langra
litchi|Litchi|लीची|fruit|10 pieces|65|0.8|v||lychee
watermelon|Watermelon|तरबूज|fruit|1 katori|45|1|v||tarbuj
grapes|Grapes|अंगूर|fruit|1 katori|100|1|v||angoor
pomegranate|Pomegranate|अनार|fruit|1 katori|120|2.5|v||anar
pineapple|Pineapple|अनानास|fruit|1 katori|80|0.8|v||
almonds|Almonds|बादाम|fruit|10 pieces|70|2.5|v||badam
cashew|Cashews|काजू|fruit|10 pieces|90|3|v||kaju
walnut|Walnuts|अखरोट|fruit|4 halves|55|1.3|v||akhrot
dates|Dates|खजूर|fruit|2 pieces|50|0.5|v||khajur
raisins|Raisins|किशमिश|fruit|1 tablespoon|45|0.5|v||kishmish
gud|Gud|गुड़|sweet|1 small piece|40|0|v||jaggery
sugar|Sugar|चीनी|sweet|1 teaspoon|20|0|v||
honey|Honey|शहद|sweet|1 teaspoon|20|0|v||
rasgulla|Rasgulla|रसगुल्ला|sweet|1 piece|125|3|v||rosogolla
gulabjamun|Gulab jamun|गुलाब जामुन|sweet|1 piece|160|2|v||
jalebi|Jalebi|जलेबी|sweet|1 piece, 35 g|140|1|v||
laddu|Besan laddu|लड्डू|sweet|1 piece, 40 g|190|3|v||ladoo motichoor
peda|Peda|पेड़ा|sweet|1 piece|95|2|v||
barfi|Barfi|बर्फी|sweet|1 piece|130|3|v||kaju katli
kheer|Kheer|खीर|sweet|1 katori, 150 g|240|5|v||payas
halwa|Suji halwa|हलवा|sweet|1 katori, 120 g|320|3.5|v|o|
gajarhalwa|Gajar halwa|गाजर हलवा|sweet|1 katori, 120 g|310|5|v||carrot
sewai|Sewai|सेवई|sweet|1 katori|240|5|v||vermicelli semiya
icecream|Ice cream|आइसक्रीम|sweet|1 scoop|140|2.5|v||kulfi
chocolate|Chocolate|चॉकलेट|sweet|1 small bar|130|2|v||
kinderjoy|Kinder Joy|किंडर जॉय|sweet|1 egg, 20 g|110|1.5|v||kinderjoy
dairymilk|Dairy Milk, small|डेयरी मिल्क|sweet|1 bar, 13 g|70|1|v||cadbury dairymilk chocolate
kitkat|KitKat|किटकैट|sweet|2 fingers, 18 g|95|1.3|v||kit kat chocolate
fivestar|5 Star|फाइव स्टार|sweet|1 bar, 40 g|210|1.5|v||five star chocolate
cake|Cake|केक|sweet|1 slice|260|3.5|v||pastry
`;
export const GROUPS = [['bread', 'Roti, bread'], ['rice', 'Rice'], ['dal', 'Dal'], ['sabzi', 'Sabzi'], ['bihari', 'Bihari'], ['nonveg', 'Egg, non-veg'], ['breakfast', 'Breakfast'], ['snack', 'Snacks'], ['drink', 'Drinks'], ['dairy', 'Milk, dahi'], ['fruit', 'Fruit, nuts'], ['sweet', 'Sweets']];
export const FOODS = RAW.trim().split('\n').map(l => {
  const [id, n, hi, g, u, k, p, diet, oil, al] = l.split('|');
  return { id, n, hi, g, u, k: safeK(+k), p: +p, diet, oil: oil === 'o', al: al || '' };
});
export const NORM = s => String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([bcdgjkpt])h+/g, '$1').replace(/n(?=[bcdgjkpt])/g, '').replace(/(.)\1+/g, '$1').replace(/v/g, 'w').replace(/y\b/g, 'i').trim();
/** Search that forgives Hinglish spelling: "chokha", "choka", "paratha", "parantha". Veg users don't see non-veg. */
export function search(q, list, diet) {
  const words = NORM(q).split(/\s+/).filter(Boolean), allow = diet === 'v' ? 'v' : diet === 'e' ? 've' : 'ven';
  return list.filter(f => allow.includes(f.diet || 'v')).map(f => {
    const name = f._n || (f._n = NORM(f.n)), all = f._a || (f._a = ' ' + NORM(f.n + ' ' + f.al + ' ' + (f.hi || '')));
    if (!words.every(w => all.includes(w))) return null;
    let s = 0; words.forEach(w => { if (name === words.join(' ')) s += 6; if (name.startsWith(w)) s += 4; if (all.includes(' ' + w)) s += 3; if ((all + ' ').includes(' ' + w + ' ')) s += 5; });
    s -= name.split(' ').length * 0.6;
    return { f, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s || (a.f.al.length ? 0 : 1) - (b.f.al.length ? 0 : 1)).map(x => x.f);
}
const SKIP = new Set('how many much name the and are you can what which calorie calories calori kcal cal protein weight khana khaya khaye khaun khau kya kitna kitni kitne hai hain mein aur ka ki ke se for with from have had eat ate eating today aaj kal day food small big one two per hota hoti hello please tell batao about good bad healthy lunch dinner breakfast snack more less plan week'.split(' ').map(NORM));
/** Dishes named in a sentence, so the coach answers with the same numbers the app logs. */
export function mentioned(text, list, max = 8) {
  const w = NORM(text).split(/\s+/).filter(Boolean), used = new Set(), out = [];
  for (let n = 3; n; n--) for (let i = 0; i + n <= w.length; i++) {
    const g = w.slice(i, i + n), at = g.map((_, k) => i + k); if (at.some(k => used.has(k)) || g.some(x => x.length < 3 && n === 1) || g.every(x => SKIP.has(x)) || (n > 1 && g.some(x => SKIP.has(x)))) continue;
    const hit = search(g.join(' '), list, 'n').filter(f => g.every(x => (f._a + ' ').includes(' ' + x + ' '))).slice(0, n > 1 ? 2 : 3);
    if (hit.length) { at.forEach(k => used.add(k)); hit.forEach(f => { if (!out.includes(f) && out.length < max) out.push(f); }); }
  }
  return out;
}
export const byId = Object.fromEntries(FOODS.map(f => [f.id, f]));

/** Starter plates, until your own usual meals take over. slot | diet | name | food:quantity … */
export const STARTERS = [
  ['b', 'v', '2 roti, aloo bhujia, chai', 'roti:2 aloobhujia:1 chai:1'], ['b', 'v', 'Sattu paratha, dahi', 'sattuparatha:1 dahi:1'], ['b', 'v', 'Chura dahi', 'churadahi:1'],
  ['b', 'e', '2 boiled eggs, 2 bread, chai', 'egg:2 bread:2 chai:1'], ['b', 'v', 'Poha, chai', 'poha:1 chai:1'],
  ['l', 'v', '3 roti, dal, sabzi, salad', 'roti:3 arhardal:1 mixveg:1 salad:1'], ['l', 'v', 'Rice, dal, sabzi', 'rice:1.5 arhardal:1 aloogobhi:1'], ['l', 'n', 'Rice, fish curry', 'rice:1.5 fishcurry:1 salad:1'], ['l', 'v', '2 roti, chole, dahi', 'roti:2 chole:1 dahi:1'],
  ['s', 'v', 'Chai, 2 biscuits', 'chai:1 biscuit:1'], ['s', 'v', 'Bhuja with chana', 'bhuja:1'], ['s', 'v', 'Banana', 'banana:1'], ['s', 'v', 'Roasted chana, chai', 'roastedchana:1 chai:1'],
  ['d', 'v', '2 roti, lauki sabzi, dal', 'roti:2 lauki:1 arhardal:1'], ['d', 'v', 'Khichdi, aloo chokha, dahi', 'khichdi:1.5 aloochokha:0.5 dahi:1'], ['d', 'v', '2 litti, baingan chokha', 'litti:2 bainganchokha:1'], ['d', 'n', '2 roti, chicken curry, salad', 'roti:2 chickencurry:1 salad:1'], ['d', 'e', '2 roti, egg curry', 'roti:2 eggcurry:1'],
].map(([m, diet, n, s], i) => ({ id: 'st' + i, m, diet, n, items: s.split(' ').map(x => { const [id, q] = x.split(':'); return { id, q: +q }; }) }));
export const PIECE = /piece|medium|small|slice|egg|cob|roll/;

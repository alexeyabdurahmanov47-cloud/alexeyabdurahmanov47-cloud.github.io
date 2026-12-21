/* SpaceRent — справочники и демо-данные прототипа */
{
// Город: код страны; рус; англ; широта; долгота; столица(1)
const RAW = `UZ;Ташкент;Tashkent;41.311;69.279;1
UZ;Самарканд;Samarkand;39.654;66.959
UZ;Бухара;Bukhara;39.768;64.421
UZ;Хива;Khiva;41.378;60.364
UZ;Фергана;Fergana;40.389;71.786
UZ;Наманган;Namangan;40.998;71.672
UZ;Андижан;Andijan;40.783;72.344
UZ;Нукус;Nukus;42.460;59.603
UZ;Карши;Karshi;38.861;65.790
UZ;Термез;Termez;37.224;67.278
KZ;Астана;Astana;51.169;71.449;1
KZ;Алматы;Almaty;43.238;76.889
KZ;Шымкент;Shymkent;42.317;69.587
KZ;Актау;Aktau;43.651;51.158
KZ;Караганда;Karaganda;49.806;73.085
KG;Бишкек;Bishkek;42.875;74.590;1
KG;Каракол;Karakol;42.491;78.393
KG;Ош;Osh;40.528;72.799
TJ;Душанбе;Dushanbe;38.560;68.774;1
TJ;Худжанд;Khujand;40.283;69.622
TM;Ашхабад;Ashgabat;37.950;58.383;1
RU;Москва;Moscow;55.756;37.617;1
RU;Санкт-Петербург;Saint Petersburg;59.939;30.316
RU;Казань;Kazan;55.796;49.106
RU;Сочи;Sochi;43.585;39.723
RU;Екатеринбург;Yekaterinburg;56.838;60.597
RU;Новосибирск;Novosibirsk;55.030;82.920
RU;Калининград;Kaliningrad;54.710;20.511
RU;Владивосток;Vladivostok;43.115;131.885
RU;Нижний Новгород;Nizhny Novgorod;56.327;44.006
TR;Анкара;Ankara;39.933;32.860;1
TR;Стамбул;Istanbul;41.008;28.978
TR;Анталья;Antalya;36.897;30.713
TR;Измир;Izmir;38.423;27.143
TR;Бодрум;Bodrum;37.035;27.430
TR;Аланья;Alanya;36.544;31.999
GE;Тбилиси;Tbilisi;41.716;44.783;1
GE;Батуми;Batumi;41.643;41.636
GE;Кутаиси;Kutaisi;42.268;42.718
AM;Ереван;Yerevan;40.179;44.499;1
AZ;Баку;Baku;40.409;49.867;1
AE;Абу-Даби;Abu Dhabi;24.453;54.377;1
AE;Дубай;Dubai;25.205;55.271
SA;Эр-Рияд;Riyadh;24.713;46.675;1
QA;Доха;Doha;25.285;51.531;1
EG;Каир;Cairo;30.044;31.236;1
EG;Хургада;Hurghada;27.257;33.812
EG;Шарм-эш-Шейх;Sharm El Sheikh;27.916;34.330
IL;Тель-Авив;Tel Aviv;32.085;34.782
JO;Амман;Amman;31.954;35.911;1
MA;Марракеш;Marrakesh;31.629;-7.981
MA;Касабланка;Casablanca;33.573;-7.590
TN;Тунис;Tunis;36.806;10.181;1
ZA;Кейптаун;Cape Town;-33.925;18.424
ZA;Йоханнесбург;Johannesburg;-26.204;28.047
KE;Найроби;Nairobi;-1.292;36.822;1
TZ;Занзибар;Zanzibar;-6.165;39.199
NG;Лагос;Lagos;6.524;3.379
GH;Аккра;Accra;5.604;-0.187;1
ET;Аддис-Абеба;Addis Ababa;9.030;38.740;1
MU;Порт-Луи;Port Louis;-20.161;57.499;1
SC;Виктория;Victoria;-4.619;55.452;1
GB;Лондон;London;51.507;-0.128;1
GB;Эдинбург;Edinburgh;55.953;-3.188
GB;Манчестер;Manchester;53.481;-2.243
IE;Дублин;Dublin;53.350;-6.260;1
FR;Париж;Paris;48.857;2.352;1
FR;Ницца;Nice;43.710;7.262
FR;Лион;Lyon;45.764;4.836
FR;Марсель;Marseille;43.296;5.370
DE;Берлин;Berlin;52.520;13.405;1
DE;Мюнхен;Munich;48.135;11.582
DE;Гамбург;Hamburg;53.551;9.994
DE;Франкфурт;Frankfurt;50.110;8.682
ES;Мадрид;Madrid;40.417;-3.704;1
ES;Барселона;Barcelona;41.387;2.168
ES;Валенсия;Valencia;39.470;-0.376
ES;Малага;Malaga;36.721;-4.421
PT;Лиссабон;Lisbon;38.722;-9.139;1
PT;Порту;Porto;41.158;-8.629
IT;Рим;Rome;41.903;12.496;1
IT;Милан;Milan;45.464;9.190
IT;Венеция;Venice;45.440;12.316
IT;Флоренция;Florence;43.770;11.256
IT;Неаполь;Naples;40.852;14.268
NL;Амстердам;Amsterdam;52.368;4.904;1
BE;Брюссель;Brussels;50.850;4.352;1
CH;Берн;Bern;46.948;7.447;1
CH;Цюрих;Zurich;47.377;8.540
CH;Женева;Geneva;46.204;6.143
AT;Вена;Vienna;48.208;16.373;1
CZ;Прага;Prague;50.076;14.438;1
PL;Варшава;Warsaw;52.230;21.012;1
PL;Краков;Krakow;50.065;19.945
HU;Будапешт;Budapest;47.498;19.040;1
GR;Афины;Athens;37.984;23.728;1
GR;Салоники;Thessaloniki;40.640;22.944
GR;Санторини;Santorini;36.393;25.461
HR;Загреб;Zagreb;45.815;15.982;1
HR;Сплит;Split;43.508;16.440
HR;Дубровник;Dubrovnik;42.650;18.094
ME;Будва;Budva;42.287;18.840
RS;Белград;Belgrade;44.787;20.457;1
BG;София;Sofia;42.698;23.322;1
BG;Варна;Varna;43.214;27.915
RO;Бухарест;Bucharest;44.427;26.103;1
SE;Стокгольм;Stockholm;59.329;18.069;1
NO;Осло;Oslo;59.914;10.752;1
DK;Копенгаген;Copenhagen;55.676;12.568;1
FI;Хельсинки;Helsinki;60.170;24.938;1
EE;Таллин;Tallinn;59.437;24.754;1
LV;Рига;Riga;56.950;24.106;1
LT;Вильнюс;Vilnius;54.687;25.280;1
BY;Минск;Minsk;53.902;27.562;1
UA;Киев;Kyiv;50.450;30.523;1
UA;Львов;Lviv;49.839;24.030
MD;Кишинёв;Chisinau;47.011;28.863;1
CY;Лимасол;Limassol;34.707;33.022
MT;Валлетта;Valletta;35.899;14.514;1
IS;Рейкьявик;Reykjavik;64.147;-21.942;1
US;Вашингтон;Washington;38.907;-77.037;1
US;Нью-Йорк;New York;40.713;-74.006
US;Лос-Анджелес;Los Angeles;34.052;-118.244
US;Майами;Miami;25.762;-80.192
US;Сан-Франциско;San Francisco;37.775;-122.419
US;Чикаго;Chicago;41.878;-87.630
US;Лас-Вегас;Las Vegas;36.170;-115.140
US;Сиэтл;Seattle;47.606;-122.332
US;Гонолулу;Honolulu;21.307;-157.858
CA;Оттава;Ottawa;45.421;-75.697;1
CA;Торонто;Toronto;43.653;-79.383
CA;Ванкувер;Vancouver;49.283;-123.121
CA;Монреаль;Montreal;45.502;-73.567
MX;Мехико;Mexico City;19.433;-99.133;1
MX;Канкун;Cancun;21.162;-86.851
CU;Гавана;Havana;23.114;-82.367;1
DO;Пунта-Кана;Punta Cana;18.582;-68.405
BR;Бразилиа;Brasilia;-15.794;-47.882;1
BR;Рио-де-Жанейро;Rio de Janeiro;-22.907;-43.173
BR;Сан-Паулу;Sao Paulo;-23.551;-46.633
AR;Буэнос-Айрес;Buenos Aires;-34.604;-58.382;1
CL;Сантьяго;Santiago;-33.449;-70.669;1
PE;Лима;Lima;-12.046;-77.043;1
CO;Богота;Bogota;4.711;-74.072;1
CO;Медельин;Medellin;6.244;-75.581
CN;Пекин;Beijing;39.904;116.407;1
CN;Шанхай;Shanghai;31.230;121.474
CN;Гуанчжоу;Guangzhou;23.129;113.264
CN;Шэньчжэнь;Shenzhen;22.543;114.058
CN;Чэнду;Chengdu;30.573;104.066
CN;Санья;Sanya;18.253;109.512
HK;Гонконг;Hong Kong;22.320;114.169;1
TW;Тайбэй;Taipei;25.033;121.565;1
JP;Токио;Tokyo;35.676;139.650;1
JP;Осака;Osaka;34.694;135.502
JP;Киото;Kyoto;35.012;135.768
KR;Сеул;Seoul;37.567;126.978;1
KR;Пусан;Busan;35.180;129.076
TH;Бангкок;Bangkok;13.756;100.502;1
TH;Пхукет;Phuket;7.880;98.392
TH;Чиангмай;Chiang Mai;18.788;98.985
TH;Паттайя;Pattaya;12.927;100.877
VN;Ханой;Hanoi;21.028;105.854;1
VN;Хошимин;Ho Chi Minh City;10.823;106.630
VN;Нячанг;Nha Trang;12.239;109.197
VN;Дананг;Da Nang;16.054;108.202
MY;Куала-Лумпур;Kuala Lumpur;3.139;101.687;1
SG;Сингапур;Singapore;1.352;103.820;1
ID;Джакарта;Jakarta;-6.208;106.846;1
ID;Бали (Денпасар);Bali (Denpasar);-8.650;115.216
PH;Манила;Manila;14.599;120.984;1
IN;Нью-Дели;New Delhi;28.614;77.209;1
IN;Мумбаи;Mumbai;19.076;72.878
IN;Гоа;Goa;15.496;73.828
IN;Бангалор;Bengaluru;12.972;77.595
LK;Коломбо;Colombo;6.927;79.861
MV;Мале;Male;4.175;73.509;1
NP;Катманду;Kathmandu;27.717;85.324;1
PK;Лахор;Lahore;31.549;74.344
BD;Дакка;Dhaka;23.810;90.413;1
MN;Улан-Батор;Ulaanbaatar;47.886;106.906;1
KH;Сиемреап;Siem Reap;13.362;103.860
LA;Луангпхабанг;Luang Prabang;19.886;102.135
IR;Тегеран;Tehran;35.689;51.389;1
AU;Канберра;Canberra;-35.281;149.130;1
AU;Сидней;Sydney;-33.869;151.209
AU;Мельбурн;Melbourne;-37.814;144.963
AU;Брисбен;Brisbane;-27.470;153.026
AU;Перт;Perth;-31.950;115.860
NZ;Веллингтон;Wellington;-41.287;174.776;1
NZ;Окленд;Auckland;-36.849;174.763
NZ;Квинстаун;Queenstown;-45.031;168.663`;

// Базовая цена ночи в USD по стране и местная валюта
const CTRY = {UZ:[28,'UZS'],KZ:[38,'KZT'],KG:[28,'KGS'],TJ:[26,'TJS'],TM:[30,'TMT'],RU:[45,'RUB'],TR:[48,'TRY'],GE:[40,'GEL'],AM:[36,'AMD'],AZ:[42,'AZN'],AE:[120,'AED'],SA:[95,'SAR'],QA:[110,'QAR'],EG:[32,'EGP'],IL:[120,'ILS'],JO:[45,'JOD'],MA:[42,'MAD'],TN:[32,'TND'],ZA:[50,'ZAR'],KE:[38,'KES'],TZ:[45,'TZS'],NG:[40,'NGN'],GH:[38,'GHS'],ET:[30,'ETB'],MU:[85,'MUR'],SC:[130,'SCR'],GB:[125,'GBP'],IE:[120,'EUR'],FR:[115,'EUR'],DE:[90,'EUR'],ES:[85,'EUR'],PT:[80,'EUR'],IT:[95,'EUR'],NL:[130,'EUR'],BE:[85,'EUR'],CH:[150,'CHF'],AT:[95,'EUR'],CZ:[65,'CZK'],PL:[55,'PLN'],HU:[55,'HUF'],GR:[80,'EUR'],HR:[75,'EUR'],ME:[55,'EUR'],RS:[45,'RSD'],BG:[42,'BGN'],RO:[45,'RON'],SE:[105,'SEK'],NO:[125,'NOK'],DK:[120,'DKK'],FI:[95,'EUR'],EE:[65,'EUR'],LV:[55,'EUR'],LT:[55,'EUR'],BY:[32,'BYN'],UA:[30,'UAH'],MD:[30,'MDL'],CY:[85,'EUR'],MT:[90,'EUR'],IS:[160,'ISK'],US:[140,'USD'],CA:[115,'CAD'],MX:[60,'MXN'],CU:[40,'CUP'],DO:[75,'DOP'],BR:[55,'BRL'],AR:[45,'ARS'],CL:[55,'CLP'],PE:[45,'PEN'],CO:[42,'COP'],CN:[60,'CNY'],HK:[110,'HKD'],TW:[70,'TWD'],JP:[95,'JPY'],KR:[75,'KRW'],TH:[40,'THB'],VN:[32,'VND'],MY:[40,'MYR'],SG:[140,'SGD'],ID:[45,'IDR'],PH:[38,'PHP'],IN:[32,'INR'],LK:[35,'LKR'],MV:[160,'MVR'],NP:[25,'NPR'],PK:[28,'PKR'],BD:[26,'BDT'],MN:[35,'MNT'],KH:[30,'KHR'],LA:[28,'LAK'],IR:[30,'IRR'],AU:[120,'AUD'],NZ:[110,'NZD']};

// Примерные курсы к 1 USD (демо, не для расчётов)
const RATES = {USD:1,EUR:.88,GBP:.76,CHF:.81,RUB:82,UZS:12300,KZT:520,KGS:87.5,TJS:10.6,TMT:3.5,TRY:41,GEL:2.7,AMD:385,AZN:1.7,AED:3.6725,SAR:3.75,QAR:3.64,EGP:48,ILS:3.5,JOD:.709,MAD:9.2,TND:2.95,ZAR:18,KES:129,TZS:2600,NGN:1500,GHS:12,ETB:140,MUR:46,SCR:14,SEK:9.6,NOK:10.3,DKK:6.6,ISK:125,PLN:3.7,CZK:21.5,HUF:340,RON:4.45,BGN:1.72,RSD:103,UAH:41.5,BYN:3.2,MDL:17.2,CAD:1.38,MXN:18.5,BRL:5.5,ARS:1300,CLP:950,PEN:3.6,COP:4000,DOP:62,CUP:24,CNY:7.15,HKD:7.8,TWD:31,JPY:150,KRW:1400,THB:33,VND:26000,MYR:4.3,SGD:1.3,IDR:16500,PHP:57,INR:87,LKR:300,MVR:15.4,NPR:139,PKR:282,BDT:122,MNT:3550,KHR:4000,LAK:21600,IRR:42000,AUD:1.53,NZD:1.7};

const CITIES = RAW.split('\n').map((l,i)=>{const p=l.split(';');return{i,cc:p[0],ru:p[1],en:p[2],lat:+p[3],lon:+p[4],cap:p[5]==='1'}});

const TYPES = ['apartment','studio','house','room','villa'];
const AMEN = ['wifi','ac','kitchen','washer','parking','pets','pool','workspace','balcony'];

// i18n
const T = {
ru:{navCatalog:'Каталог',navHost:'Сдать жильё',globeHint:'Крутите глобус и приближайте: появятся города и объявления',heroTitle:'Жильё на любой точке планеты',heroLead:'Выберите страну и город на глобусе или в форме, либо просто опишите, что ищете.',country:'Страна',city:'Город',allCities:'Все города',noCities:'В демо-базе нет городов этой страны',checkin:'Заезд',checkout:'Выезд',guests:'Гости',find:'Найти жильё',aiPh:'Например: двушка в Ташкенте до $50, можно с собакой',aiBtn:'ИИ-поиск',aiWait:'ИИ ищет по базе объявлений…',aiNone:'ИИ-поиск недоступен в этом просмотре — включила простой поиск по словам.',aiErr:'ИИ не ответил, попробуйте ещё раз.',aiReset:'Сбросить ИИ-подборку',catTitle:'Каталог жилья',priceFrom:'Цена от',priceTo:'Цена до',type:'Тип жилья',anyType:'Любой',rooms:'Комнат от',rating:'Рейтинг от',sort:'Сортировка',sRating:'Сначала с высоким рейтингом',sCheap:'Сначала дешёвые',sExp:'Сначала дорогие',sNear:'Ближе к центру',sNew:'Новые',demo:'Демо',demoNote:'Объявления от SpaceRent — примеры для наглядности; настоящие квартиры публикуют хозяева в разделе «Сдать жильё».',tabList:'Список',tabMap:'Карта',more:'Показать ещё',wholeCountry:'Вся страна',searchArea:'Искать в этой области',world:'Весь мир',found:'Найдено: {n}',foundIn:'{p}: найдено {n}',nearby:'Здесь пока пусто — показываем ближайшие в радиусе {r} км',nothing:'Ничего не найдено. Ослабьте фильтры или выберите другой город.',perNight:'/ночь',km:'{d} км от центра',hostTitle1:'Сдайте своё жильё',hostTitle2:'гостям со всего мира',profTitle:'Профиль хозяина',myTitle:'Мои объявления',modTitle:'Модерация',wizTitle:'Новое объявление',st1:'1. Место',st2:'2. Описание',st3:'3. Фото',st4:'4. Цена',address:'Адрес',addrPh:'Улица, дом',pickNote:'Нажмите на карте точное место дома — приближайте колесом мыши или двумя пальцами.',lTitle:'Название',roomsN:'Комнат',guestsMax:'Гостей до',area:'Площадь, м²',descr:'Описание',amen:'Удобства',photos:'Фотографии (до 10)',tourLink:'Ссылка на 3D-тур (Matterport и т. п., необязательно)',pricePer:'Цена за ночь',currency:'Валюта',minN:'Минимум ночей',modNote:'После отправки объявление проверит модератор, затем оно появится в каталоге.',back:'Назад',next:'Далее',send:'Отправить на модерацию',foot1:'Прототип. Курсы валют примерные, объявления-примеры не настоящие.',foot2:'Онлайн-оплата и чат с хозяином появятся в полной версии.',signedAs:'Вы вошли как {n}',noLogin:'Чтобы сдавать жильё, откройте SpaceRent, войдя в свой аккаунт Claude: регистрация идёт через него.',dispName:'Имя для гостей',contact:'Контакт (телефон или Telegram)',contactNote:'Имя и контакт увидят все посетители сайта.',save:'Сохранить профиль',saved:'Сохранено',noneMine:'Пока нет объявлений.',pending:'На модерации',approved:'Опубликовано',rejected:'Отклонено',approve:'Одобрить',reject:'Отклонить',del:'Удалить',noPending:'Нет объявлений на проверке.',needProfile:'Сначала сохраните профиль хозяина.',needPoint:'Отметьте точку на карте.',needTitle:'Укажите название.',sent:'Объявление отправлено на модерацию.',sentOk:'Объявление опубликовано.',uploading:'Загрузка фото…',noUpload:'Загрузка фото доступна редакторам этой страницы.',left:'←',right:'→',remove:'Убрать',pt:'Точка: {a}, {b}',hostBadge:'Хозяин SpaceRent',d3:'3D-тур',updated:'Обновлено {d}',source:'Источник: {s}',srcDemo:'пример SpaceRent',srcHost:'хозяин SpaceRent',book:'Забронировать',bookNote:'Онлайн-бронирование и оплата появятся в полной версии. Пока свяжитесь с хозяином напрямую.',bookDemo:'Это объявление-пример, его нельзя забронировать.',contactHost:'Контакт хозяина: {c}',conv:'Конвертер',total:'{n} ночей: {p}',nights:'ночей',showMap:'Показать на карте',dayNight:'День / ночь',tour3d:'Открыть 3D-тур',tourDemo:'3D-модель дома и комнат — пример для наглядности, не съёмка этого жилья.',walk:'Пройтись',doll:'Кукольный домик',hot_matt:'Ортопедический матрас',hot_floor:'Тёплый пол',hot_view:'Вид на парк',hot_kitchen:'Кухня с посудомойкой',hot_tv:'Smart TV',hot_desk:'Рабочее место',r_living:'Гостиная',r_bed:'Спальня',r_kitchen:'Кухня',clickRoom:'Нажмите на комнату',noPhoto:'Нет фото',extTour:'Открыть 3D-тур хозяина',area2:'{n} м²',plotF:'участок {n} сот.',v3go:'3D-осмотр',v_prev:'Назад',v_next:'Следующая комната',v_out:'Снаружи',v_in:'Войти внутрь',v_plan:'План',v_rooms:'Комнаты',v_why:'Зачем нужна',v_what:'Что здесь есть',v_load:'Загружаем 3D…',v_hint:'Крутите сцену мышью или пальцем, колесо — приблизить. Нажмите на комнату на плане, чтобы войти.',v_fail:'3D-осмотр не загрузился — показываем фото.',
rm_hall:'Прихожая',rd_hall:'Вход в жильё. Здесь снимают обувь, вешают верхнюю одежду и оставляют ключи; отсюда двери ведут во все комнаты.',rf_hall:'Шкаф для одежды|Скамья для обуви|Зеркало|Коврик',
rm_living:'Гостиная',rd_living:'Главная общая комната: здесь отдыхают, смотрят фильмы, принимают гостей и проводят вечера вместе.',rf_living:'Диван с подушками|Журнальный столик|Smart TV и тумба|Ковёр|Торшер и растение',
rm_kitchen:'Кухня',rd_kitchen:'Место, где готовят и хранят продукты. Здесь можно приготовить завтрак и ужин, не выходя в кафе.',rf_kitchen:'Рабочая поверхность и плита|Холодильник|Шкафы для посуды|Обеденный стол',
rm_dining:'Столовая',rd_dining:'Комната для совместных обедов и ужинов за большим столом — удобно для семьи и компании.',rf_dining:'Большой стол|Шесть стульев|Буфет для посуды|Подвесная лампа',
rm_bedroom:'Спальня',rd_bedroom:'Тихая комната для сна и отдыха. Здесь хранят одежду и вещи и собираются утром в новый день.',rf_bedroom:'Двуспальная кровать|Прикроватные тумбы|Шкаф|Ночник',
rm_bath:'Ванная',rd_bath:'Комната для гигиены: принять ванну или душ, умыться, почистить зубы.',rf_bath:'Ванна|Раковина с тумбой|Зеркало|Туалет|Тёплый пол',
rm_office:'Кабинет',rd_office:'Тихое рабочее место: удобно работать удалённо или учиться, не мешая остальным.',rf_office:'Рабочий стол|Монитор|Кресло|Книжный стеллаж',
rm_studio:'Студия',rd_studio:'Одна большая комната, где совмещены спальня, гостиная и мини-кухня, — удобно для одного-двух гостей.',rf_studio:'Кровать|Диван|Мини-кухня|Smart TV',
rm_terrace:'Терраса',rd_terrace:'Открытое пространство для отдыха на свежем воздухе: загорать, завтракать, смотреть на сад.',rf_terrace:'Шезлонги|Растения в кадках|Ограждение|Вид на сад',
rm_balcony:'Балкон',rd_balcony:'Небольшое открытое место, чтобы подышать воздухом, выпить кофе или посушить вещи.',rf_balcony:'Стеклянное ограждение|Растения|Шезлонг',liteMode:'Облегчённый режим (меньше эффектов)',no3dNote:'3D недоступен в этом браузере: включите «Графическое ускорение» в настройках Chrome и перезапустите его. Пока показываем фото.',side_home:'Глобус',side_recent:'Недавно смотрели',side_none:'Пока пусто — откройте любое объявление.',favs:'Избранное',favAdd:'В избранное',nightsX:'{n} ноч. × {p}',clean:'Уборка',deposit:'Залог (вернётся при выезде)',totalPay:'Итого к оплате',calcNote:'Примерный расчёт, точную сумму подтвердит хозяин.',pickDates:'Выберите дату выезда',planTitle:'Планировка',planHint:'Нажмите на комнату — камера 3D-осмотра перенесётся туда.',sup_title:'Техподдержка',sup_text:'Есть вопрос по бронированию, объявлению или работе сайта? Напишите нам в Telegram — ответим на русском, узбекском или английском.',sup_btn:'Написать в Telegram',sup_soon:'Ссылка на чат поддержки скоро появится.',howTitle:'Как это работает',how1t:'Найдите место на глобусе',how1d:'Покрутите Землю, приблизьте страну и город — объявления появятся прямо на карте.',how2t:'Осмотрите дом в 3D',how2d:'Облетите здание, загляните внутрь, переключите день и ночь, посмотрите детали.',how3t:'Свяжитесь с хозяином',how3d:'Цены в вашей валюте, описание на вашем языке, контакт хозяина — в один клик.',roomsF:'{n} комн.',guestsF:'до {n} гостей',minNF:'от {n} ноч.',rateNote:'≈ по примерному курсу',statC:'стран и территорий',statCi:'городов на карте',statL:'объявлений',statCur:'валют',destTitle:'Популярные направления',destLead:'Нажмите на город — глобус и каталог перенесутся туда.',fromP:'от {p}',mapLoading:'Загружаем подробную карту…',noRate:'нет курса',
t_apartment:'Квартира',t_studio:'Студия',t_house:'Дом',t_room:'Комната',t_villa:'Вилла',a_wifi:'Wi-Fi',a_ac:'Кондиционер',a_kitchen:'Кухня',a_washer:'Стиральная машина',a_parking:'Парковка',a_pets:'Можно с животными',a_pool:'Бассейн',a_workspace:'Рабочее место',a_balcony:'Балкон',only3d:'С 3D-туром',feat:['у центра','с балконом','с видом на город','после ремонта','в тихом дворе','у парка','рядом с метро','с панорамными окнами']},
en:{navCatalog:'Catalog',navHost:'List your place',globeHint:'Spin and zoom the globe: cities and listings appear',heroTitle:'A home anywhere on the planet',heroLead:'Pick a country and city on the globe or in the form, or just describe what you need.',country:'Country',city:'City',allCities:'All cities',noCities:'No cities of this country in the demo base',checkin:'Check-in',checkout:'Check-out',guests:'Guests',find:'Find a place',aiPh:'E.g. 2-room flat in Tashkent under $50, pets ok',aiBtn:'AI search',aiWait:'AI is searching the listings…',aiNone:'AI search is not available in this view — using simple keyword search.',aiErr:'AI did not answer, please try again.',aiReset:'Clear AI picks',catTitle:'Places to stay',priceFrom:'Price from',priceTo:'Price to',type:'Property type',anyType:'Any',rooms:'Rooms from',rating:'Rating from',sort:'Sort',sRating:'Top rated',sCheap:'Cheapest first',sExp:'Most expensive',sNear:'Closest to centre',sNew:'Newest',demo:'Demo',demoNote:'SpaceRent listings are examples for illustration; real homes are published by hosts in “List your place”.',tabList:'List',tabMap:'Map',more:'Show more',wholeCountry:'Whole country',searchArea:'Search this area',world:'Whole world',found:'Found: {n}',foundIn:'{p}: {n} found',nearby:'Nothing here yet — showing the nearest within {r} km',nothing:'Nothing found. Relax the filters or choose another city.',perNight:'/night',km:'{d} km from centre',hostTitle1:'List your home',hostTitle2:'for guests worldwide',profTitle:'Host profile',myTitle:'My listings',modTitle:'Moderation',wizTitle:'New listing',st1:'1. Place',st2:'2. Details',st3:'3. Photos',st4:'4. Price',address:'Address',addrPh:'Street, building',pickNote:'Click the exact spot of the house on the map — zoom with the mouse wheel or two fingers.',lTitle:'Title',roomsN:'Rooms',guestsMax:'Guests up to',area:'Area, m²',descr:'Description',amen:'Amenities',photos:'Photos (up to 10)',tourLink:'3D tour link (Matterport etc., optional)',pricePer:'Price per night',currency:'Currency',minN:'Minimum nights',modNote:'After sending, a moderator checks the listing, then it appears in the catalog.',back:'Back',next:'Next',send:'Send for review',foot1:'Prototype. Exchange rates are approximate, example listings are not real.',foot2:'Online payment and host chat come in the full version.',signedAs:'Signed in as {n}',noLogin:'To list a place, open SpaceRent signed in to your Claude account: sign-up goes through it.',dispName:'Name shown to guests',contact:'Contact (phone or Telegram)',contactNote:'Every visitor of the site sees your name and contact.',save:'Save profile',saved:'Saved',noneMine:'No listings yet.',pending:'In review',approved:'Published',rejected:'Rejected',approve:'Approve',reject:'Reject',del:'Delete',noPending:'Nothing to review.',needProfile:'Save your host profile first.',needPoint:'Mark the spot on the map.',needTitle:'Add a title.',sent:'Listing sent for review.',sentOk:'Listing published.',uploading:'Uploading photos…',noUpload:'Photo upload is available to editors of this page.',left:'←',right:'→',remove:'Remove',pt:'Spot: {a}, {b}',hostBadge:'SpaceRent host',d3:'3D tour',updated:'Updated {d}',source:'Source: {s}',srcDemo:'SpaceRent example',srcHost:'SpaceRent host',book:'Book',bookNote:'Online booking and payment come in the full version. For now, contact the host directly.',bookDemo:'This is an example listing and cannot be booked.',contactHost:'Host contact: {c}',conv:'Converter',total:'{n} nights: {p}',nights:'nights',showMap:'Show on map',dayNight:'Day / night',tour3d:'Open 3D tour',tourDemo:'The 3D model of the building and rooms is an illustrative example, not a scan of this home.',walk:'Walk inside',doll:'Dollhouse',hot_matt:'Orthopedic mattress',hot_floor:'Underfloor heating',hot_view:'Park view',hot_kitchen:'Kitchen with dishwasher',hot_tv:'Smart TV',hot_desk:'Workspace',r_living:'Living room',r_bed:'Bedroom',r_kitchen:'Kitchen',clickRoom:'Click a room',noPhoto:'No photo',extTour:'Open the host’s 3D tour',area2:'{n} m²',plotF:'{m} m² plot',v3go:'3D tour',v_prev:'Back',v_next:'Next room',v_out:'Outside',v_in:'Go inside',v_plan:'Floor plan',v_rooms:'Rooms',v_why:'What it is for',v_what:'What’s here',v_load:'Loading 3D…',v_hint:'Drag to look around, wheel to zoom. Click a room on the plan to step inside.',v_fail:'The 3D view did not load — showing photos.',
rm_hall:'Entrance hall',rd_hall:'The way in. Take off shoes, hang coats and leave keys here; doors lead from here to every room.',rf_hall:'Wardrobe|Shoe bench|Mirror|Rug',
rm_living:'Living room',rd_living:'The main shared room: relax, watch films, host guests and spend evenings together.',rf_living:'Sofa with cushions|Coffee table|Smart TV and stand|Rug|Floor lamp and plant',
rm_kitchen:'Kitchen',rd_kitchen:'Where you cook and keep food — make breakfast and dinner without going out.',rf_kitchen:'Worktop and hob|Fridge|Cupboards|Dining table',
rm_dining:'Dining room',rd_dining:'A room for shared lunches and dinners at a big table — handy for families and groups.',rf_dining:'Large table|Six chairs|Sideboard|Pendant lamp',
rm_bedroom:'Bedroom',rd_bedroom:'A quiet room to sleep and rest, keep clothes and get ready in the morning.',rf_bedroom:'Double bed|Bedside tables|Wardrobe|Night lamp',
rm_bath:'Bathroom',rd_bath:'For hygiene: take a bath or shower, wash, brush your teeth.',rf_bath:'Bathtub|Vanity sink|Mirror|Toilet|Underfloor heating',
rm_office:'Study',rd_office:'A quiet workspace for remote work or study without disturbing others.',rf_office:'Desk|Monitor|Chair|Bookshelf',
rm_studio:'Studio',rd_studio:'One large room combining bedroom, living room and kitchenette — great for one or two guests.',rf_studio:'Bed|Sofa|Kitchenette|Smart TV',
rm_terrace:'Terrace',rd_terrace:'Open-air space to relax: sunbathe, have breakfast, look over the garden.',rf_terrace:'Sun loungers|Potted plants|Railing|Garden view',
rm_balcony:'Balcony',rd_balcony:'A small open spot for fresh air, a coffee or drying laundry.',rf_balcony:'Glass railing|Plants|Lounger',liteMode:'Lite mode (fewer effects)',no3dNote:'3D is not available in this browser: turn on “Graphics acceleration” in Chrome settings and restart it. Showing photos for now.',side_home:'Globe',side_recent:'Recently viewed',side_none:'Nothing yet — open any listing.',favs:'Favourites',favAdd:'Add to favourites',nightsX:'{n} nights × {p}',clean:'Cleaning',deposit:'Deposit (returned at check-out)',totalPay:'Total to pay',calcNote:'Approximate; the host confirms the exact amount.',pickDates:'Choose a check-out date',planTitle:'Floor plan',planHint:'Click a room — the 3D camera moves there.',sup_title:'Support',sup_text:'Questions about a booking, a listing or the site? Message us on Telegram — we answer in Russian, Uzbek or English.',sup_btn:'Message us on Telegram',sup_soon:'The support chat link is coming soon.',howTitle:'How it works',how1t:'Find a place on the globe',how1d:'Spin the Earth, zoom into a country and city — listings appear right on the map.',how2t:'Explore the home in 3D',how2d:'Fly around the building, look inside, switch day and night, check the details.',how3t:'Contact the host',how3d:'Prices in your currency, descriptions in your language, the host’s contact in one click.',roomsF:'{n} rooms',guestsF:'up to {n} guests',minNF:'min {n} nights',rateNote:'≈ at an approximate rate',statC:'countries and territories',statCi:'cities on the map',statL:'listings',statCur:'currencies',destTitle:'Popular destinations',destLead:'Tap a city — the globe and catalog move there.',fromP:'from {p}',mapLoading:'Loading the detailed map…',noRate:'no rate',
t_apartment:'Apartment',t_studio:'Studio',t_house:'House',t_room:'Room',t_villa:'Villa',a_wifi:'Wi-Fi',a_ac:'Air conditioning',a_kitchen:'Kitchen',a_washer:'Washing machine',a_parking:'Parking',a_pets:'Pets allowed',a_pool:'Pool',a_workspace:'Workspace',a_balcony:'Balcony',only3d:'With 3D tour',feat:['near the centre','with a balcony','with a city view','freshly renovated','in a quiet courtyard','by the park','near the metro','with panoramic windows']},
uz:{navCatalog:'Katalog',navHost:'Uy-joyni ijaraga berish',globeHint:'Globusni aylantiring va yaqinlashtiring: shaharlar va eʼlonlar paydo boʻladi',heroTitle:'Sayyoramizning istalgan nuqtasida uy-joy',heroLead:'Globusda yoki formada mamlakat va shaharni tanlang yoki shunchaki nima qidirayotganingizni yozing.',country:'Mamlakat',city:'Shahar',allCities:'Barcha shaharlar',noCities:'Demo bazada bu mamlakat shaharlari yoʻq',checkin:'Kirish',checkout:'Chiqish',guests:'Mehmonlar',find:'Uy-joy topish',aiPh:'Masalan: Toshkentda $50 gacha 2 xonali, it bilan mumkin',aiBtn:'SI-qidiruv',aiWait:'SI eʼlonlar bazasidan qidirmoqda…',aiNone:'Bu koʻrinishda SI-qidiruv mavjud emas — oddiy soʻz boʻyicha qidiruv yoqildi.',aiErr:'SI javob bermadi, yana urinib koʻring.',aiReset:'SI tanlovini tozalash',catTitle:'Uy-joylar katalogi',priceFrom:'Narx dan',priceTo:'Narx gacha',type:'Uy-joy turi',anyType:'Istalgan',rooms:'Xonalar dan',rating:'Reyting dan',sort:'Saralash',sRating:'Avval yuqori reyting',sCheap:'Avval arzonlari',sExp:'Avval qimmatlari',sNear:'Markazga yaqin',sNew:'Yangilari',demo:'Demo',demoNote:'SpaceRent eʼlonlari koʻrgazma uchun namunalar; haqiqiy uylarni uy egalari «Uy-joyni ijaraga berish» boʻlimida joylaydi.',tabList:'Roʻyxat',tabMap:'Xarita',more:'Yana koʻrsatish',wholeCountry:'Butun mamlakat',searchArea:'Shu hududda qidirish',world:'Butun dunyo',found:'Topildi: {n}',foundIn:'{p}: {n} ta topildi',nearby:'Bu yerda hozircha boʻsh — {r} km radiusdagi eng yaqinlari',nothing:'Hech narsa topilmadi. Filtrlarni yumshating yoki boshqa shaharni tanlang.',perNight:'/tun',km:'markazdan {d} km',hostTitle1:'Uy-joyingizni ijaraga bering',hostTitle2:'butun dunyo mehmonlariga',profTitle:'Uy egasi profili',myTitle:'Mening eʼlonlarim',modTitle:'Moderatsiya',wizTitle:'Yangi eʼlon',st1:'1. Joy',st2:'2. Tavsif',st3:'3. Rasmlar',st4:'4. Narx',address:'Manzil',addrPh:'Koʻcha, uy',pickNote:'Xaritada uyning aniq joyini bosing — sichqoncha gʻildiragi yoki ikki barmoq bilan yaqinlashtiring.',lTitle:'Nomi',roomsN:'Xonalar',guestsMax:'Mehmonlar gacha',area:'Maydon, m²',descr:'Tavsif',amen:'Qulayliklar',photos:'Rasmlar (10 tagacha)',tourLink:'3D-tur havolasi (Matterport va h.k., ixtiyoriy)',pricePer:'Bir tun narxi',currency:'Valyuta',minN:'Kamida tunlar',modNote:'Yuborilgandan soʻng eʼlonni moderator tekshiradi, keyin u katalogda paydo boʻladi.',back:'Orqaga',next:'Keyingi',send:'Moderatsiyaga yuborish',foot1:'Prototip. Valyuta kurslari taxminiy, namuna eʼlonlar haqiqiy emas.',foot2:'Onlayn toʻlov va uy egasi bilan chat toʻliq versiyada boʻladi.',signedAs:'Siz {n} sifatida kirdingiz',noLogin:'Uy-joy ijaraga berish uchun SpaceRentni Claude akkauntingizga kirib oching: roʻyxatdan oʻtish u orqali boʻladi.',dispName:'Mehmonlarga koʻrinadigan ism',contact:'Aloqa (telefon yoki Telegram)',contactNote:'Ism va aloqani sayt tashrifchilarining barchasi koʻradi.',save:'Profilni saqlash',saved:'Saqlandi',noneMine:'Hozircha eʼlonlar yoʻq.',pending:'Tekshiruvda',approved:'Eʼlon qilingan',rejected:'Rad etilgan',approve:'Tasdiqlash',reject:'Rad etish',del:'Oʻchirish',noPending:'Tekshiruvda eʼlonlar yoʻq.',needProfile:'Avval uy egasi profilini saqlang.',needPoint:'Xaritada nuqtani belgilang.',needTitle:'Nomini kiriting.',sent:'Eʼlon moderatsiyaga yuborildi.',sentOk:'Eʼlon chop etildi.',uploading:'Rasmlar yuklanmoqda…',noUpload:'Rasm yuklash bu sahifa muharrirlari uchun mavjud.',left:'←',right:'→',remove:'Olib tashlash',pt:'Nuqta: {a}, {b}',hostBadge:'SpaceRent uy egasi',d3:'3D-tur',updated:'Yangilangan: {d}',source:'Manba: {s}',srcDemo:'SpaceRent namunasi',srcHost:'SpaceRent uy egasi',book:'Bron qilish',bookNote:'Onlayn bron va toʻlov toʻliq versiyada boʻladi. Hozircha uy egasi bilan bevosita bogʻlaning.',bookDemo:'Bu namuna eʼlon, uni bron qilib boʻlmaydi.',contactHost:'Uy egasi bilan aloqa: {c}',conv:'Konvertor',total:'{n} tun: {p}',nights:'tun',showMap:'Xaritada koʻrsatish',dayNight:'Kun / tun',tour3d:'3D-turni ochish',tourDemo:'Bino va xonalarning 3D modeli koʻrgazma uchun namuna, bu uyning suratga olinishi emas.',walk:'Ichkarida yurish',doll:'Qoʻgʻirchoq uy',hot_matt:'Ortopedik matras',hot_floor:'Issiq pol',hot_view:'Bogʻga qaragan manzara',hot_kitchen:'Idish yuvish mashinali oshxona',hot_tv:'Smart TV',hot_desk:'Ish joyi',r_living:'Mehmonxona',r_bed:'Yotoqxona',r_kitchen:'Oshxona',clickRoom:'Xonani bosing',noPhoto:'Rasm yoʻq',extTour:'Uy egasining 3D-turini ochish',area2:'{n} m²',plotF:'{n} sotix yer',v3go:'3D koʻrik',v_prev:'Orqaga',v_next:'Keyingi xona',v_out:'Tashqarida',v_in:'Ichkariga kirish',v_plan:'Reja',v_rooms:'Xonalar',v_why:'Nima uchun kerak',v_what:'Bu yerda nima bor',v_load:'3D yuklanmoqda…',v_hint:'Sichqoncha yoki barmoq bilan aylantiring, gʻildirak — yaqinlashtirish. Kirish uchun rejadagi xonani bosing.',v_fail:'3D koʻrinish yuklanmadi — rasmlar koʻrsatilmoqda.',
rm_hall:'Dahliz',rd_hall:'Uyga kirish joyi. Bu yerda poyabzal yechiladi, ustki kiyim ilinadi va kalitlar qoldiriladi; bu yerdan barcha xonalarga eshiklar ochiladi.',rf_hall:'Kiyim shkafi|Poyabzal uchun skameyka|Koʻzgu|Gilamcha',
rm_living:'Mehmonxona',rd_living:'Asosiy umumiy xona: dam olish, film koʻrish, mehmon kutish va kechqurunlarni birga oʻtkazish uchun.',rf_living:'Yostiqli divan|Jurnal stolchasi|Smart TV|Gilam|Torsher va gul',
rm_kitchen:'Oshxona',rd_kitchen:'Ovqat tayyorlanadigan va mahsulotlar saqlanadigan joy — nonushta va kechki ovqatni uyda tayyorlash mumkin.',rf_kitchen:'Ish yuzasi va plita|Muzlatgich|Idish shkaflari|Ovqat stoli',
rm_dining:'Ovqatlanish xonasi',rd_dining:'Katta stol atrofida birgalikda tushlik va kechki ovqat uchun xona — oila va doʻstlar uchun qulay.',rf_dining:'Katta stol|Olti stul|Bufet|Osma chiroq',
rm_bedroom:'Yotoqxona',rd_bedroom:'Uxlash va dam olish uchun tinch xona; kiyim va narsalar shu yerda saqlanadi.',rf_bedroom:'Ikki kishilik karavot|Tumbochkalar|Shkaf|Tungi chiroq',
rm_bath:'Vannaxona',rd_bath:'Gigiyena uchun: vanna yoki dush qabul qilish, yuvinish, tish yuvish.',rf_bath:'Vanna|Tumbali rakovina|Koʻzgu|Hojatxona|Issiq pol',
rm_office:'Ish xonasi',rd_office:'Tinch ish joyi: boshqalarga xalaqit bermay masofadan ishlash yoki oʻqish uchun.',rf_office:'Ish stoli|Monitor|Kreslo|Kitob javoni',
rm_studio:'Studiya',rd_studio:'Yotoqxona, mehmonxona va mini-oshxona birlashgan bitta katta xona — bir-ikki mehmon uchun qulay.',rf_studio:'Karavot|Divan|Mini-oshxona|Smart TV',
rm_terrace:'Terrasa',rd_terrace:'Ochiq havoda dam olish joyi: quyoshda toblanish, nonushta, bogʻni tomosha qilish.',rf_terrace:'Shezlonglar|Tuvakdagi gullar|Toʻsiq|Bogʻ manzarasi',
rm_balcony:'Balkon',rd_balcony:'Toza havo olish, qahva ichish yoki kir quritish uchun kichik ochiq joy.',rf_balcony:'Shisha toʻsiq|Gullar|Shezlong',liteMode:'Yengil rejim (kamroq effektlar)',no3dNote:'Bu brauzerda 3D mavjud emas: Chrome sozlamalarida «Grafik tezlashtirish»ni yoqing va qayta ishga tushiring. Hozircha rasmlar koʻrsatilmoqda.',side_home:'Globus',side_recent:'Yaqinda koʻrilgan',side_none:'Hozircha boʻsh — istalgan eʼlonni oching.',favs:'Sevimlilar',favAdd:'Sevimlilarga',nightsX:'{n} tun × {p}',clean:'Tozalash',deposit:'Garov (chiqishda qaytariladi)',totalPay:'Jami toʻlov',calcNote:'Taxminiy hisob, aniq summani uy egasi tasdiqlaydi.',pickDates:'Chiqish sanasini tanlang',planTitle:'Reja',planHint:'Xonani bosing — 3D kamera u yerga oʻtadi.',sup_title:'Texnik yordam',sup_text:'Bron, eʼlon yoki sayt ishi boʻyicha savolingiz bormi? Bizga Telegramda yozing — rus, oʻzbek yoki ingliz tilida javob beramiz.',sup_btn:'Telegramda yozish',sup_soon:'Yordam chatiga havola tez orada paydo boʻladi.',howTitle:'Qanday ishlaydi',how1t:'Globusdan joy toping',how1d:'Yerni aylantiring, mamlakat va shaharni yaqinlashtiring — eʼlonlar xaritada paydo boʻladi.',how2t:'Uyni 3D da koʻring',how2d:'Bino atrofida uching, ichkariga qarang, kun va tunni almashtiring, tafsilotlarni koʻring.',how3t:'Uy egasi bilan bogʻlaning',how3d:'Narxlar sizning valyutangizda, tavsif sizning tilingizda, uy egasi bilan aloqa — bir bosishda.',roomsF:'{n} xona',guestsF:'{n} mehmongacha',minNF:'kamida {n} tun',rateNote:'≈ taxminiy kurs boʻyicha',statC:'mamlakat va hudud',statCi:'xaritadagi shahar',statL:'eʼlon',statCur:'valyuta',destTitle:'Mashhur yoʻnalishlar',destLead:'Shaharni bosing — globus va katalog u yerga oʻtadi.',fromP:'{p} dan',mapLoading:'Batafsil xarita yuklanmoqda…',noRate:'kurs yoʻq',
t_apartment:'Kvartira',t_studio:'Studiya',t_house:'Uy',t_room:'Xona',t_villa:'Villa',a_wifi:'Wi-Fi',a_ac:'Konditsioner',a_kitchen:'Oshxona',a_washer:'Kir yuvish mashinasi',a_parking:'Avtoturargoh',a_pets:'Hayvonlar bilan mumkin',a_pool:'Basseyn',a_workspace:'Ish joyi',a_balcony:'Balkon',only3d:'3D-tur bilan',feat:['markazga yaqin','balkonli','shahar manzarali','taʼmirdan keyin','tinch hovlida','bogʻ yonida','metro yonida','panorama derazali']}
};

// Детерминированный генератор
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];

// Демо-объявления (is_demo)
const LISTINGS=[];
CITIES.forEach(c=>{
 const r=rng(c.i*7919+17), n=(c.cap?6:4)+Math.floor(r()*3), base=(CTRY[c.cc]||[50])[0];
 for(let k=0;k<n;k++){
  const type=pick(r,TYPES), rooms=type==='studio'||type==='room'?1:type==='villa'?3+Math.floor(r()*3):1+Math.floor(r()*3);
  const mult={apartment:1,studio:.75,house:1.5,room:.5,villa:2.6}[type]*(1+(rooms-1)*.22);
  const am=AMEN.filter(()=>r()<.5); if(!am.includes('wifi')&&r()<.8)am.unshift('wifi');
  const dist=Math.pow(r(),1.6)*(c.cap?14:9), ang=r()*Math.PI*2;
  LISTINGS.push({id:'d'+c.i+'-'+k,demo:true,cc:c.cc,city:c.i,type,rooms,guests:Math.max(1,rooms*2-(r()<.4?1:0)),
   lat:c.lat+Math.sin(ang)*dist/111,lon:c.lon+Math.cos(ang)*dist/(111*Math.cos(c.lat*Math.PI/180)),
   usd:Math.round(base*mult*(.7+r()*.8)),rating:Math.round((4.2+r()*.8)*10)/10,reviews:3+Math.floor(r()*180),
   am,has3d:r()<.35,feat:Math.floor(r()*8),area:Math.round((type==='room'?14:type==='studio'?26:30+rooms*22)*(.85+r()*.4)),
   seed:Math.floor(r()*1e9),age:Math.floor(r()*120)});
 }
});

// Демо-интерьер в SVG (только для демо-объявлений)
function interior(seed,variant){
 const r=rng(seed+variant*101);
 const wall=pick(r,['#e8ded2','#d9e3e6','#efe6d8','#dfe7dc','#e9dccf','#d8dbe8','#e7d9d9']);
 const floor=pick(r,['#b98a5e','#a8774d','#c9a27a','#8f6a4a','#d4b48e']);
 const acc=pick(r,['#c8553d','#2f6f73','#d9a441','#5b6c9e','#8a5a83','#3f7d58','#3d5a80']);
 const acc2=pick(r,['#f2c14e','#e9e3d5','#9bc1bc','#f4a259','#c9cba3']);
 const id='g'+seed+'_'+variant, wx=30+Math.floor(r()*210);
 let f='';
 if(variant===0){f=`<rect x="150" y="150" width="190" height="48" rx="12" fill="${acc}"/><rect x="150" y="128" width="190" height="34" rx="12" fill="${acc}" opacity=".85"/><rect x="165" y="138" width="40" height="26" rx="8" fill="${acc2}"/><rect x="285" y="138" width="40" height="26" rx="8" fill="${acc2}"/><rect x="190" y="208" width="110" height="10" rx="4" fill="#3b2f2a"/><rect x="200" y="216" width="6" height="22" fill="#3b2f2a"/><rect x="284" y="216" width="6" height="22" fill="#3b2f2a"/><rect x="40" y="165" width="22" height="28" rx="4" fill="#7a5c45"/><circle cx="51" cy="148" r="20" fill="#4e8a5a"/><circle cx="40" cy="135" r="13" fill="#5f9e69"/><line x1="370" y1="70" x2="370" y2="195" stroke="#333" stroke-width="3"/><path d="M355 70h30l-6-18h-18z" fill="${acc2}"/><circle class="glow" cx="370" cy="66" r="16" fill="#ffd98a" opacity="0"/>`}
 else if(variant===1){f=`<rect x="120" y="120" width="210" height="34" rx="6" fill="#5a4636"/><rect x="110" y="150" width="230" height="52" rx="8" fill="#f4f1ea"/><rect x="110" y="175" width="230" height="30" rx="6" fill="${acc}"/><rect x="130" y="135" width="60" height="22" rx="8" fill="#fff"/><rect x="260" y="135" width="60" height="22" rx="8" fill="#fff"/><rect x="350" y="165" width="40" height="36" rx="4" fill="#7a5c45"/><circle class="glow" cx="370" cy="150" r="14" fill="#ffd98a" opacity="0"/><rect x="362" y="148" width="16" height="16" rx="3" fill="${acc2}"/>`}
 else {f=`<rect x="0" y="140" width="400" height="60" fill="#e9e6e0"/><rect x="0" y="134" width="400" height="8" fill="#8c8c8c"/><rect x="0" y="60" width="400" height="44" fill="${acc}" opacity=".9"/>${[0,1,2,3,4,5].map(i=>`<rect x="${10+i*66}" y="148" width="56" height="44" rx="3" fill="${acc}" opacity=".8"/><circle cx="${60+i*66}" cy="170" r="2" fill="#222"/>`).join('')}<rect x="250" y="112" width="44" height="22" rx="3" fill="#333"/><circle cx="90" cy="125" r="9" fill="${acc2}"/><circle class="glow" cx="200" cy="108" r="30" fill="#ffe2a8" opacity="0"/>`}
 return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="interior"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb7ef"/><stop offset="1" stop-color="#d6ecff"/></linearGradient></defs><rect width="400" height="200" fill="${wall}"/><rect y="200" width="400" height="60" fill="${floor}"/>${[0,1,2,3,4,5,6].map(i=>`<line x1="${i*64}" y1="200" x2="${i*64-30}" y2="260" stroke="#000" stroke-opacity=".08"/>`).join('')}<g class="win"><rect x="${wx}" y="30" width="110" height="${variant===2?0:92}" fill="url(#${id})"/><rect class="nightsky" x="${wx}" y="30" width="110" height="${variant===2?0:92}" fill="#121a44" opacity="0"/>${variant===2?'':`<path d="M${wx} 100l30-24 25 16 30-22 25 18v34H${wx}z" fill="#6c8fb5" opacity=".7"/><rect x="${wx}" y="30" width="110" height="92" fill="none" stroke="#fff" stroke-width="6"/><line x1="${wx+55}" y1="30" x2="${wx+55}" y2="122" stroke="#fff" stroke-width="4"/>`}</g>${variant===0?`<rect x="${wx>150?60:270}" y="50" width="70" height="50" fill="${acc2}" stroke="#3b2f2a" stroke-width="4"/>`:''}${f}</svg>`;
}

window.SR={CITIES,CTRY,RATES,TYPES,AMEN,T,LISTINGS,interior,rng};
}

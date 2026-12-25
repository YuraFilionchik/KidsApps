// Space Detective: словарь, комнаты станции, дела и вещи для каюты.
// У слов есть формы для перевода улик: acc — «есть что?», gen — «нет чего?».
'use strict';

const SD_COLORS = [
  { id: 'red', hex: '#ef4444', ru: 'красный', ruF: 'красную', pl: 'czerwony', plN: 'czerwone' },
  { id: 'blue', hex: '#3b82f6', ru: 'синий', ruF: 'синюю', pl: 'niebieski', plN: 'niebieskie' },
  { id: 'green', hex: '#22c55e', ru: 'зелёный', ruF: 'зелёную', pl: 'zielony', plN: 'zielone' },
  { id: 'yellow', hex: '#facc15', ru: 'жёлтый', ruF: 'жёлтую', pl: 'żółty', plN: 'żółte' },
  { id: 'pink', hex: '#f472b6', ru: 'розовый', ruF: 'розовую', pl: 'różowy', plN: 'różowe' },
  { id: 'orange', hex: '#fb923c', ru: 'оранжевый', ruF: 'оранжевую', pl: 'pomarańczowy', plN: 'pomarańczowe' },
  { id: 'purple', hex: '#8b5cf6', ru: 'фиолетовый', ruF: 'фиолетовую', pl: 'fioletowy', plN: 'fioletowe' },
  { id: 'white', hex: '#f1f5f9', ru: 'белый', ruF: 'белую', pl: 'biały', plN: 'białe' }
];

const SD_HEADS = [
  { id: 'hat', a: 'a', ruAcc: 'шляпа', ruGen: 'шляпы', plAcc: 'kapelusz', plGen: 'kapelusza' },
  { id: 'cap', a: 'a', ruAcc: 'кепка', ruGen: 'кепки', plAcc: 'czapkę z daszkiem', plGen: 'czapki z daszkiem' },
  { id: 'crown', a: 'a', ruAcc: 'корона', ruGen: 'короны', plAcc: 'koronę', plGen: 'korony' },
  { id: 'bow', a: 'a', ruAcc: 'бантик', ruGen: 'бантика', plAcc: 'kokardę', plGen: 'kokardy' }
];

// Картинки предметов уже есть в Word Run (wordrun/img/words).
const SD_ITEMS = [
  { id: 'apple', a: 'an', many: 'apples', e: '🍎', ruAcc: 'яблоко', ruGen: 'яблока', ruObj: 'яблоко', plAcc: 'jabłko', plGen: 'jabłka', plMany: 'jabłka' },
  { id: 'banana', a: 'a', many: 'bananas', e: '🍌', ruAcc: 'банан', ruGen: 'банана', ruObj: 'банан', plAcc: 'banana', plGen: 'banana', plMany: 'banany' },
  { id: 'book', a: 'a', many: 'books', e: '📕', ruAcc: 'книга', ruGen: 'книги', ruObj: 'книгу', plAcc: 'książkę', plGen: 'książki', plMany: 'książki', fem: true },
  { id: 'carrot', a: 'a', many: 'carrots', e: '🥕', ruAcc: 'морковка', ruGen: 'морковки', ruObj: 'морковку', plAcc: 'marchewkę', plGen: 'marchewki', plMany: 'marchewki', fem: true },
  { id: 'cake', a: 'a', many: 'cakes', e: '🎂', ruAcc: 'торт', ruGen: 'торта', ruObj: 'торт', plAcc: 'tort', plGen: 'tortu', plMany: 'torty' },
  { id: 'egg', a: 'an', many: 'eggs', e: '🥚', ruAcc: 'яйцо', ruGen: 'яйца', ruObj: 'яйцо', plAcc: 'jajko', plGen: 'jajka', plMany: 'jajka' },
  { id: 'flower', a: 'a', many: 'flowers', e: '🌷', ruAcc: 'цветок', ruGen: 'цветка', ruObj: 'цветок', plAcc: 'kwiat', plGen: 'kwiatu', plMany: 'kwiaty' },
  { id: 'pencil', a: 'a', many: 'pencils', e: '✏️', ruAcc: 'карандаш', ruGen: 'карандаша', ruObj: 'карандаш', plAcc: 'ołówek', plGen: 'ołówka', plMany: 'ołówki' },
  { id: 'fish', a: 'a', many: 'fish', e: '🐟', ruAcc: 'рыбка', ruGen: 'рыбки', ruObj: 'рыбку', plAcc: 'rybę', plGen: 'ryby', plMany: 'ryby', fem: true },
  { id: 'bag', a: 'a', many: 'bags', e: '🎒', ruAcc: 'рюкзак', ruGen: 'рюкзака', ruObj: 'рюкзак', plAcc: 'plecak', plGen: 'plecaka', plMany: 'plecaki' }
];

const SD_ROOMS = [
  { id: 'kitchen', e: '🍳', ruLoc: 'на кухне', plLoc: 'w kuchni', bg: ['#fde68a', '#f59e0b'] },
  { id: 'bedroom', e: '🛏️', ruLoc: 'в спальне', plLoc: 'w sypialni', bg: ['#c7d2fe', '#6366f1'] },
  { id: 'bathroom', e: '🛁', ruLoc: 'в ванной', plLoc: 'w łazience', bg: ['#a5f3fc', '#06b6d4'] },
  { id: 'garden', e: '🌿', ruLoc: 'в саду', plLoc: 'w ogrodzie', bg: ['#bbf7d0', '#22c55e'] },
  { id: 'library', e: '📚', ruLoc: 'в библиотеке', plLoc: 'w bibliotece', bg: ['#fed7aa', '#c2410c'] },
  { id: 'gym', e: '🏀', ruLoc: 'в спортзале', plLoc: 'w sali gimnastycznej', bg: ['#fecdd3', '#e11d48'] }
];

const SD_MOODS = [
  { id: 'happy', ru: 'весёлый', pl: 'wesoły' },
  { id: 'sad', ru: 'грустный', pl: 'smutny' },
  { id: 'angry', ru: 'злой', pl: 'zły' },
  { id: 'sleepy', ru: 'сонный', pl: 'śpiący' }
];

const SD_NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

const SD_NAMES = {
  girl: ['Mia', 'Zoe', 'Lily', 'Emma', 'Ruby', 'Nina'],
  boy: ['Leo', 'Max', 'Tom', 'Sam', 'Ben', 'Oscar']
};

// Мебель для заданий «где искать»: spots — куда можно заглянуть.
const SD_FURNITURE = [
  { id: 'bed', ruGen: 'кровати', ruIns: 'кроватью', plGen: 'łóżka', plIns: 'łóżkiem', plLoc: 'łóżku', ruLoc: 'кровати', spots: ['on', 'under', 'next to', 'behind'] },
  { id: 'table', ruGen: 'стола', ruIns: 'столом', plGen: 'stołu', plIns: 'stołem', plLoc: 'stole', ruLoc: 'столе', spots: ['on', 'under', 'next to', 'behind'] },
  { id: 'chair', ruGen: 'стула', ruIns: 'стулом', plGen: 'krzesła', plIns: 'krzesłem', plLoc: 'krześle', ruLoc: 'стуле', spots: ['on', 'under', 'next to', 'behind'] },
  { id: 'box', ruGen: 'коробки', ruIns: 'коробкой', plGen: 'pudełka', plIns: 'pudełkiem', plLoc: 'pudełku', ruLoc: 'коробке', spots: ['on', 'in', 'next to', 'behind'] },
  { id: 'wardrobe', ruGen: 'шкафа', ruIns: 'шкафом', plGen: 'szafy', plIns: 'szafą', plLoc: 'szafie', ruLoc: 'шкафу', spots: ['on', 'in', 'next to', 'behind'] }
];

// Дела. thing — что пропало (картинка из Word Run), sorry — признание в конце.
const SD_CRIMES = [
  { en: 'Someone ate my cake!', ru: 'Кто-то съел мой торт!', pl: 'Ktoś zjadł mój tort!', img: 'cake', e: '🎂',
    sorry: { en: 'Sorry! I was very hungry.', ru: 'Прости! Мне очень хотелось есть.', pl: 'Przepraszam! Byłem bardzo głodny.', plF: 'Przepraszam! Byłam bardzo głodna.' } },
  { en: 'Someone took my book!', ru: 'Кто-то взял мою книгу!', pl: 'Ktoś zabrał moją książkę!', img: 'book', e: '📕',
    sorry: { en: 'Sorry! It is a very good book.', ru: 'Прости! Это очень хорошая книга.', pl: 'Przepraszam! To bardzo dobra książka.' } },
  { en: 'Someone took my hat!', ru: 'Кто-то взял мою шапку!', pl: 'Ktoś zabrał moją czapkę!', img: 'hat', e: '🧢',
    sorry: { en: 'Sorry! I was cold.', ru: 'Прости! Мне было холодно.', pl: 'Przepraszam! Było mi zimno.' } },
  { en: 'Someone drank my milk!', ru: 'Кто-то выпил моё молоко!', pl: 'Ktoś wypił moje mleko!', img: 'milk', e: '🥛',
    sorry: { en: 'Sorry! My cat was hungry.', ru: 'Прости! Мой кот был голодный.', pl: 'Przepraszam! Mój kot był głodny.' } },
  { en: 'Someone took my ball!', ru: 'Кто-то взял мой мяч!', pl: 'Ktoś zabrał moją piłkę!', img: 'football', e: '⚽',
    sorry: { en: 'Sorry! I wanted to play.', ru: 'Прости! Мне хотелось поиграть.', pl: 'Przepraszam! Chciałem się pobawić.', plF: 'Przepraszam! Chciałam się pobawić.' } },
  { en: 'Someone took my socks!', ru: 'Кто-то взял мои носки!', pl: 'Ktoś zabrał moje skarpetki!', img: 'socks', e: '🧦',
    sorry: { en: 'Sorry! They are so funny.', ru: 'Прости! Они такие смешные.', pl: 'Przepraszam! Są takie śmieszne.' } },
  { en: 'Someone ate all the bananas!', ru: 'Кто-то съел все бананы!', pl: 'Ktoś zjadł wszystkie banany!', img: 'banana', e: '🍌',
    sorry: { en: 'Sorry! I love bananas.', ru: 'Прости! Я обожаю бананы.', pl: 'Przepraszam! Uwielbiam banany.' } },
  { en: 'Someone took my pencil!', ru: 'Кто-то взял мой карандаш!', pl: 'Ktoś zabrał mój ołówek!', img: 'pencil', e: '✏️',
    sorry: { en: 'Sorry! I wanted to draw a cat.', ru: 'Прости! Мне хотелось нарисовать кота.', pl: 'Przepraszam! Chciałem narysować kota.', plF: 'Przepraszam! Chciałam narysować kota.' } },
  { en: 'Someone let the frog out!', ru: 'Кто-то выпустил лягушку!', pl: 'Ktoś wypuścił żabę!', img: 'frog', e: '🐸',
    sorry: { en: 'Sorry! The frog was sad.', ru: 'Прости! Лягушке было грустно.', pl: 'Przepraszam! Żaba była smutna.' } },
  { en: 'Someone took my shoes!', ru: 'Кто-то взял мои ботинки!', pl: 'Ktoś zabrał moje buty!', img: 'shoes', e: '👟',
    sorry: { en: 'Sorry! I wanted to run fast.', ru: 'Прости! Мне хотелось быстро бегать.', pl: 'Przepraszam! Chciałem szybko biegać.', plF: 'Przepraszam! Chciałam szybko biegać.' } }
];

// Главы: в каждой 5 дел, последнее — большое. kinds — какие признаки участвуют, fresh — новая тема главы.
const SD_CHAPTERS = [
  { part: 'engine', e: '🚀', kinds: ['color', 'head', 'gender'], fresh: ['color', 'head'], neg: 0, tasks: ['box', 'find'],
    title: { ru: 'Цвета и шапки', pl: 'Kolory i czapki' }, partName: { ru: 'двигатель', pl: 'silnik' } },
  { part: 'map', e: '🗺️', kinds: ['color', 'head', 'glasses', 'item'], fresh: ['glasses', 'item'], neg: 0.35, tasks: ['box', 'find', 'count', 'prep'],
    title: { ru: 'Вещи в руках', pl: 'Rzeczy w rękach' }, partName: { ru: 'звёздная карта', pl: 'mapa gwiazd' } },
  { part: 'antenna', e: '📡', kinds: ['color', 'head', 'item', 'room', 'gender'], fresh: ['room', 'gender'], neg: 0.35, tasks: ['find', 'count', 'prep', 'code'],
    title: { ru: 'Кто где?', pl: 'Kto gdzie jest?' }, partName: { ru: 'антенна', pl: 'antena' } },
  { part: 'battery', e: '🔋', kinds: ['color', 'head', 'glasses', 'room', 'mood'], fresh: ['mood'], neg: 0.4, listen: 0.4, tasks: ['box', 'prep', 'code', 'order'],
    title: { ru: 'Настроение', pl: 'Humory' }, partName: { ru: 'батарея', pl: 'bateria' } },
  { part: 'wheel', e: '🛞', kinds: ['head', 'item', 'room', 'mood', 'stars'], fresh: ['stars'], neg: 0.4, listen: 0.5, tasks: ['count', 'prep', 'code', 'order'],
    title: { ru: 'Считаем звёзды', pl: 'Liczymy gwiazdki' }, partName: { ru: 'штурвал', pl: 'ster' } },
  { part: 'key', e: '🗝️', kinds: ['color', 'head', 'glasses', 'item', 'room', 'mood', 'gender', 'stars'], fresh: ['stars', 'mood'], neg: 0.4, or: 0.4, listen: 0.5, tasks: ['box', 'find', 'count', 'prep', 'code', 'order'],
    title: { ru: 'Большая загадка', pl: 'Wielka zagadka' }, partName: { ru: 'золотой ключ', pl: 'złoty klucz' } }
];
const SD_CASES_PER_CHAPTER = 5;

// Каюта: place — floor (стоит на полу), wall (висит на стене), rug (лежит под всем). w — ширина в % каюты.
const SD_SHOP = [
  { id: 'bed', a: 'a', ru: 'кровать', pl: 'łóżko', e: '🛏️', price: 40, w: 34, place: 'floor' },
  { id: 'chair', a: 'a', ru: 'стул', pl: 'krzesło', e: '🪑', price: 20, w: 26, place: 'floor' },
  { id: 'table', a: 'a', ru: 'стол', pl: 'stół', e: '🟫', price: 30, w: 28, place: 'floor' },
  { id: 'lamp', a: 'a', ru: 'лампа', pl: 'lampa', e: '💡', price: 25, w: 13, place: 'floor' },
  { id: 'plant', a: 'a', ru: 'растение', pl: 'roślina', e: '🪴', price: 20, w: 15, place: 'floor' },
  { id: 'rug', a: 'a', ru: 'ковёр', pl: 'dywan', e: '🟣', price: 30, w: 46, place: 'rug' },
  { id: 'clock', a: 'a', ru: 'часы', pl: 'zegar', e: '🕒', price: 25, w: 13, place: 'wall' },
  { id: 'picture', a: 'a', ru: 'картина', pl: 'obraz', e: '🖼️', price: 25, w: 18, place: 'wall' },
  { id: 'window', a: 'a', ru: 'окно', pl: 'okno', e: '🪟', price: 40, w: 24, place: 'wall' },
  { id: 'mirror', a: 'a', ru: 'зеркало', pl: 'lustro', e: '🪞', price: 30, w: 15, place: 'wall' },
  { id: 'sofa', a: 'a', ru: 'диван', pl: 'kanapa', e: '🛋️', price: 60, w: 38, place: 'floor' },
  { id: 'wardrobe', a: 'a', ru: 'шкаф', pl: 'szafa', e: '🚪', price: 60, w: 34, place: 'floor' },
  { id: 'teddy bear', a: 'a', ru: 'плюшевый мишка', pl: 'miś', e: '🧸', price: 35, w: 13, place: 'floor' },
  { id: 'ball', a: 'a', ru: 'мяч', pl: 'piłka', e: '⚽', price: 20, w: 9, place: 'floor' },
  { id: 'cactus', a: 'a', ru: 'кактус', pl: 'kaktus', e: '🌵', price: 25, w: 11, place: 'floor' },
  { id: 'TV', a: 'a', ru: 'телевизор', pl: 'telewizor', e: '📺', price: 80, w: 22, place: 'floor' },
  { id: 'computer', a: 'a', ru: 'компьютер', pl: 'komputer', e: '🖥️', price: 90, w: 18, place: 'floor' },
  { id: 'guitar', a: 'a', ru: 'гитара', pl: 'gitara', e: '🎸', price: 70, w: 12, place: 'floor' },
  { id: 'drum', a: 'a', ru: 'барабан', pl: 'bęben', e: '🥁', price: 60, w: 17, place: 'floor' },
  { id: 'fish tank', a: 'a', ru: 'аквариум', pl: 'akwarium', e: '🐠', price: 100, w: 22, place: 'floor' },
  { id: 'telescope', a: 'a', ru: 'телескоп', pl: 'teleskop', e: '🔭', price: 110, w: 18, place: 'floor' },
  { id: 'cat', a: 'a', ru: 'кот', pl: 'kot', e: '🐈', price: 130, w: 15, place: 'floor' },
  { id: 'robot', a: 'a', ru: 'робот', pl: 'robot', e: '🤖', price: 150, w: 15, place: 'floor' },
  { id: 'rocket', a: 'a', ru: 'ракета', pl: 'rakieta', e: '🚀', price: 180, w: 16, place: 'floor' }
];

// Обои каюты: рисуются в CSS, картинка img/cabin/<id>.png — если есть.
const SD_THEMES = [
  { id: 'grey', en: 'grey', ru: 'серая', pl: 'szara', price: 0, wall: '#64748b', floor: '#334155' },
  { id: 'blue', en: 'blue', ru: 'синяя', pl: 'niebieska', price: 50, wall: '#3b82f6', floor: '#1e3a8a' },
  { id: 'pink', en: 'pink', ru: 'розовая', pl: 'różowa', price: 50, wall: '#f9a8d4', floor: '#be185d' },
  { id: 'green', en: 'green', ru: 'зелёная', pl: 'zielona', price: 50, wall: '#86efac', floor: '#15803d' },
  { id: 'gold', en: 'gold', ru: 'золотая', pl: 'złota', price: 150, wall: '#fde68a', floor: '#b45309' }
];

// Просьбы гостей в каюте: {x} — вещь с артиклем.
const SD_WISHES = [
  { en: 'I want to see {x} in your cabin.', ru: 'Хочу увидеть в твоей каюте вот что: {x}.', pl: 'Chcę zobaczyć w twojej kajucie: {x}.' },
  { en: 'Do you have {x}?', ru: 'У тебя есть вот это: {x}?', pl: 'Czy masz to: {x}?' },
  { en: 'I like your cabin! Can you show me {x}?', ru: 'Мне нравится твоя каюта! Покажешь мне вот что: {x}?', pl: 'Podoba mi się twoja kajuta! Pokażesz mi: {x}?' }
];

// Что кричит предатель, когда выскальзывает в погоне.
const SD_TAUNTS = [
  { en: 'Too slow!', ru: 'Слишком медленно!', pl: 'Za wolno!' },
  { en: "You can't catch me!", ru: 'Не поймаешь!', pl: 'Nie złapiesz mnie!' }
];

const SD_RANKS = [
  { min: 0, en: 'Cadet', ru: 'Кадет', pl: 'Kadet', e: '🎖️' },
  { min: 12, en: 'Detective', ru: 'Детектив', pl: 'Detektyw', e: '🔎' },
  { min: 35, en: 'Inspector', ru: 'Инспектор', pl: 'Inspektor', e: '🕵️' },
  { min: 65, en: 'Captain', ru: 'Капитан', pl: 'Kapitan', e: '🧑‍🚀' },
  { min: 90, en: 'Legend', ru: 'Легенда', pl: 'Legenda', e: '👑' }
];

// Перевод отдельных слов: ребёнок нажимает на слово в предложении. Формат: 'en: ru | pl'.
const SD_DICT = Object.fromEntries(`
the: (артикль, не переводится) | (rodzajnik, nie tłumaczymy)
a: (артикль, один) | (rodzajnik, jeden)
an: (артикль, один) | (rodzajnik, jeden)
impostor: предатель | oszust
has: имеет, у него есть | ma
have: иметь | mieć
is: есть, находится | jest
are: есть (много) | są
was: был | był
not: не | nie
doesn't: не (делает) | nie (robi)
don't: не (делай) | nie (rób)
or: или | albo
and: и | i
but: но | ale
in: в | w
on: на | na
under: под | pod
next: рядом | obok
to: к, с | do
behind: за, позади | za
suit: костюм, скафандр | skafander
red: красный | czerwony
blue: синий | niebieski
green: зелёный | zielony
yellow: жёлтый | żółty
pink: розовый | różowy
orange: оранжевый | pomarańczowy
purple: фиолетовый | fioletowy
white: белый | biały
hat: шляпа, шапка | kapelusz, czapka
cap: кепка | czapka z daszkiem
crown: корона | korona
bow: бантик | kokarda
glasses: очки | okulary
apple: яблоко | jabłko
apples: яблоки | jabłka
banana: банан | banan
bananas: бананы | banany
book: книга | książka
books: книги | książki
carrot: морковка | marchewka
carrots: морковки | marchewki
cake: торт | tort
cakes: торты | torty
egg: яйцо | jajko
eggs: яйца | jajka
flower: цветок | kwiat
flowers: цветы | kwiaty
pencil: карандаш | ołówek
pencils: карандаши | ołówki
fish: рыба, рыбы | ryba, ryby
bag: рюкзак, сумка | plecak, torba
bags: рюкзаки | plecaki
kitchen: кухня | kuchnia
bedroom: спальня | sypialnia
bathroom: ванная | łazienka
garden: сад | ogród
library: библиотека | biblioteka
gym: спортзал | sala gimnastyczna
happy: весёлый | wesoły
sad: грустный | smutny
angry: злой | zły
sleepy: сонный | śpiący
girl: девочка | dziewczynka
boy: мальчик | chłopiec
star: звезда | gwiazdka
stars: звёзды | gwiazdki
more: больше | więcej
than: чем | niż
zero: ноль, 0 | zero, 0
one: один, 1 | jeden, 1
two: два, 2 | dwa, 2
three: три, 3 | trzy, 3
four: четыре, 4 | cztery, 4
five: пять, 5 | pięć, 5
six: шесть, 6 | sześć, 6
seven: семь, 7 | siedem, 7
eight: восемь, 8 | osiem, 8
nine: девять, 9 | dziewięć, 9
open: открой | otwórz
look: посмотри, загляни | popatrz, zajrzyj
find: найди | znajdź
take: возьми | weź
code: код | kod
box: коробка | pudełko
bed: кровать | łóżko
table: стол | stół
chair: стул | krzesło
wardrobe: шкаф | szafa
someone: кто-то | ktoś
ate: съел | zjadł
took: взял | wziął
drank: выпил | wypił
let: выпустил (let out) | wypuścił (let out)
out: наружу | na zewnątrz
all: все | wszystkie
my: мой | mój
milk: молоко | mleko
ball: мяч | piłka
socks: носки | skarpetki
shoes: ботинки | buty
frog: лягушка | żaba
sorry: прости | przepraszam
i: я | ja
it: это, он | to, on
they: они | oni, one
very: очень | bardzo
so: такой | taki
hungry: голодный | głodny
good: хороший | dobry
cold: холодно, холодный | zimno, zimny
cat: кот | kot
wanted: хотел | chciałem
play: играть | bawić się, grać
funny: смешной | śmieszny
love: люблю | kocham
draw: рисовать | rysować
run: бегать | biegać
fast: быстро | szybko
want: хочу | chcę
see: увидеть | zobaczyć
your: твой | twój
cabin: каюта | kajuta
do: (вопрос, делать) | czy, robić
you: ты | ty
like: нравится, люблю | lubię
can: мочь, можешь | móc, możesz
show: показать | pokazać
me: мне | mi
lamp: лампа | lampa
plant: растение | roślina
rug: ковёр | dywan
clock: часы | zegar
picture: картина | obraz
window: окно | okno
mirror: зеркало | lustro
sofa: диван | kanapa
teddy: плюшевый (teddy bear — мишка) | pluszowy (teddy bear – miś)
bear: медведь | niedźwiedź, miś
cactus: кактус | kaktus
tv: телевизор | telewizor
computer: компьютер | komputer
guitar: гитара | gitara
drum: барабан | bęben
tank: бак (fish tank — аквариум) | zbiornik (fish tank – akwarium)
telescope: телескоп | teleskop
robot: робот | robot
rocket: ракета | rakieta
go: иди | idź
press: нажми | naciśnij
button: кнопка | przycisk
catch: поймай, поймать | złap, złapać
can't: не можешь | nie możesz
too: слишком | za, zbyt
slow: медленный | wolny
hi: привет | cześć
am: (я) есть | jestem
jump: прыгай | skacz
talk: поговори | porozmawiaj
give: отдай | oddaj
sit: сядь | usiądź
`.trim().split('\n').map(line => {
  const i = line.indexOf(':');
  const [ru, pl] = line.slice(i + 1).split(' | ');
  return [line.slice(0, i), { ru: ru.trim(), pl: pl.trim() }];
}));

// Словарик игрока: группы слов.
const SD_WORDBOOK = [
  { e: '🎨', ru: 'Цвета', pl: 'Kolory', words: SD_COLORS.map(c => c.id) },
  { e: '🎩', ru: 'Одежда', pl: 'Ubrania', words: ['suit', 'hat', 'cap', 'crown', 'bow', 'glasses'] },
  { e: '🍎', ru: 'Предметы', pl: 'Przedmioty', words: SD_ITEMS.map(i => i.id) },
  { e: '🚪', ru: 'Комнаты', pl: 'Pokoje', words: SD_ROOMS.map(r => r.id) },
  { e: '😀', ru: 'Настроение', pl: 'Humor', words: SD_MOODS.map(m => m.id) },
  { e: '🔢', ru: 'Числа', pl: 'Liczby', words: SD_NUMBERS },
  { e: '📍', ru: 'Где?', pl: 'Gdzie?', words: ['in', 'on', 'under', 'next to', 'behind'] },
  { e: '🛋️', ru: 'Мебель и вещи', pl: 'Meble i rzeczy', words: ['box', ...SD_SHOP.map(s => s.id)] }
];

// Тексты интерфейса.
const SD_UI = {
  games: { ru: '← Игры', pl: '← Gry' },
  tagline: { ru: 'Найди предателя на космической станции!', pl: 'Znajdź oszusta na stacji kosmicznej!' },
  play: { ru: 'Новое дело', pl: 'Nowa sprawa' },
  resume: { ru: 'Продолжить дело', pl: 'Kontynuuj sprawę' },
  cabin: { ru: 'Моя каюта', pl: 'Moja kajuta' },
  words: { ru: 'Словарик', pl: 'Słowniczek' },
  me: { ru: 'Мой герой', pl: 'Mój bohater' },
  case_: { ru: 'Дело', pl: 'Sprawa' },
  chapter: { ru: 'Глава', pl: 'Rozdział' },
  endless: { ru: 'Свободные расследования', pl: 'Śledztwa bez końca' },
  parts: { ru: 'Детали корабля', pl: 'Części statku' },
  goInvestigate: { ru: 'На поиски улик!', pl: 'Szukamy wskazówek!' },
  station: { ru: 'Станция', pl: 'Stacja' },
  crew: { ru: 'Команда', pl: 'Załoga' },
  clues: { ru: 'Улики', pl: 'Wskazówki' },
  mapHint: { ru: 'Зайди в комнаты, где мигает сигнал.', pl: 'Wejdź do pokoi, w których miga sygnał.' },
  allFound: { ru: 'Все улики собраны! Кто предатель?', pl: 'Masz wszystkie wskazówki! Kto jest oszustem?' },
  noClues: { ru: 'Пока пусто. Улики спрятаны в комнатах.', pl: 'Na razie pusto. Wskazówki są ukryte w pokojach.' },
  crossHint: { ru: 'Нажми на того, кто точно не предатель, и вычеркни его.', pl: 'Dotknij tego, kto na pewno nie jest oszustem, i skreśl go.' },
  meeting: { ru: 'Назвать предателя', pl: 'Wskaż oszusta' },
  whoIsIt: { ru: 'Кто предатель?', pl: 'Kto jest oszustem?' },
  accuse: { ru: 'Это {x}!', pl: 'To {x}!' },
  think: { ru: 'Ещё подумаю', pl: 'Jeszcze pomyślę' },
  notHim: { ru: 'Это не {x}. Вот почему:', pl: 'To nie {x}. Oto dlaczego:' },
  notEnough: { ru: 'Это не {x}. Поищи ещё улики!', pl: 'To nie {x}. Poszukaj jeszcze wskazówek!' },
  ok: { ru: 'Понятно', pl: 'Rozumiem' },
  taskTitle: { ru: 'Прочитай и сделай', pl: 'Przeczytaj i zrób' },
  listenTitle: { ru: 'Послушай и сделай', pl: 'Posłuchaj i zrób' },
  showText: { ru: 'Показать текст', pl: 'Pokaż tekst' },
  orderTitle: { ru: 'Сообщение сломалось. Собери предложение!', pl: 'Wiadomość się popsuła. Ułóż zdanie!' },
  orderReset: { ru: 'Сначала', pl: 'Od nowa' },
  tryAgain: { ru: 'Не то. Прочитай ещё раз, можно нажать на слово.', pl: 'To nie to. Przeczytaj jeszcze raz, możesz dotknąć słowa.' },
  wrongIs: { ru: 'Это {x}. А надо другое.', pl: 'To jest {x}. Szukamy czegoś innego.' },
  found: { ru: 'Улика найдена!', pl: 'Mamy wskazówkę!' },
  toMap: { ru: 'К карте станции', pl: 'Do mapy stacji' },
  toSuspects: { ru: 'К подозреваемым', pl: 'Do podejrzanych' },
  translate: { ru: 'Перевод', pl: 'Tłumaczenie' },
  tapWord: { ru: 'Нажми на слово, чтобы узнать перевод', pl: 'Dotknij słowa, żeby zobaczyć tłumaczenie' },
  solved: { ru: 'Дело раскрыто!', pl: 'Sprawa rozwiązana!' },
  s1: { ru: 'Предатель найден', pl: 'Oszust znaleziony' },
  s2: { ru: 'С первого раза', pl: 'Za pierwszym razem' },
  s3: { ru: 'Без перевода улик', pl: 'Bez tłumaczenia wskazówek' },
  reward: { ru: 'Награда', pl: 'Nagroda' },
  nextCase: { ru: 'Следующее дело', pl: 'Następna sprawa' },
  toCabin: { ru: 'В каюту', pl: 'Do kajuty' },
  home: { ru: 'Домой', pl: 'Do menu' },
  partFound: { ru: 'Найдена деталь корабля: {x}!', pl: 'Mamy część statku: {x}!' },
  shipReady: { ru: 'Корабль собран! Теперь можно расследовать сколько захочешь.', pl: 'Statek jest gotowy! Teraz możesz prowadzić śledztwa bez końca.' },
  shop: { ru: 'Магазин', pl: 'Sklep' },
  things: { ru: 'Вещи', pl: 'Rzeczy' },
  walls: { ru: 'Стены', pl: 'Ściany' },
  dragHint: { ru: 'Перетаскивай вещи пальцем.', pl: 'Przesuwaj rzeczy palcem.' },
  emptyCabin: { ru: 'Здесь пусто. Загляни в магазин!', pl: 'Tu jest pusto. Zajrzyj do sklepu!' },
  remove: { ru: 'Убрать', pl: 'Schowaj' },
  put: { ru: 'Поставить', pl: 'Postaw' },
  placed: { ru: 'В каюте', pl: 'W kajucie' },
  buy: { ru: 'Купить', pl: 'Kup' },
  need: { ru: 'Не хватает {x} 🪙', pl: 'Brakuje {x} 🪙' },
  use: { ru: 'Выбрать', pl: 'Wybierz' },
  used: { ru: 'Выбрано', pl: 'Wybrane' },
  guest: { ru: 'Гость', pl: 'Gość' },
  give: { ru: 'Готово!', pl: 'Gotowe!' },
  wishNo: { ru: 'Такой вещи в каюте пока нет.', pl: 'Tej rzeczy jeszcze nie ma w kajucie.' },
  wishYes: { ru: 'Гость доволен!', pl: 'Gość jest zadowolony!' },
  wordsHint: { ru: 'Слова открываются, когда встречаются в делах. Нажми, чтобы послушать.', pl: 'Słowa odkrywasz podczas spraw. Dotknij, żeby posłuchać.' },
  noVoice: { ru: 'Английский голос не найден, поэтому озвучки не будет. Попробуй Chrome или Safari.', pl: 'Nie znaleziono angielskiego głosu, więc lektor nie zadziała. Spróbuj Chrome lub Safari.' },
  sound: { ru: 'Звуки', pl: 'Dźwięki' },
  voice: { ru: 'Голос', pl: 'Lektor' },
  leaveSaved: { ru: 'Дело сохранено', pl: 'Sprawa zapisana' },
  colorOf: { ru: 'Цвет', pl: 'Kolor' },
  headOf: { ru: 'На голове', pl: 'Na głowie' },
  nothing: { ru: 'ничего', pl: 'nic' },
  loading: { ru: 'Летим на станцию…', pl: 'Lecimy na stację…' },
  chooseRoom: { ru: 'Нажми на комнату — герой пойдёт туда сам.', pl: 'Dotknij pokoju, a bohater sam tam pójdzie.' },
  mapTitle: { ru: 'Карта', pl: 'Mapa' },
  controls: { ru: 'Веди пальцем по экрану, чтобы идти. Или нажми на место.', pl: 'Przesuwaj palcem po ekranie, żeby iść. Albo dotknij miejsca.' },
  controlsPc: { ru: 'Ходи стрелками или WASD, E — действие, пробел — прыжок.', pl: 'Chodź strzałkami lub WASD, E – akcja, spacja – skok.' },
  countHint: { ru: 'Собери нужные вещи и встань на круг.', pl: 'Zbierz rzeczy i zanieś je na okrąg.' },
  codeHint: { ru: 'Наступай на цифры и нажимай.', pl: 'Stań na cyfrze i naciśnij.' },
  orderHint: { ru: 'Собирай слова по порядку.', pl: 'Zbieraj słowa po kolei.' },
  bagEmpty: { ru: 'Рюкзак пустой. Сначала собери вещи.', pl: 'Plecak jest pusty. Najpierw zbierz rzeczy.' },
  tapCrew: { ru: 'Нажми на того, кто предатель.', pl: 'Dotknij tego, kto jest oszustem.' },
  runAway: { ru: 'Предатель убегает! Догони его!', pl: 'Oszust ucieka! Dogoń go!' },
  caught: { ru: 'Попался!', pl: 'Mam cię!' },
  goOn: { ru: 'Дальше', pl: 'Dalej' },
  crossOut: { ru: 'Вычеркнуть', pl: 'Skreśl' },
  uncross: { ru: 'Вернуть', pl: 'Przywróć' },
  jump: { ru: 'Прыжок', pl: 'Skok' },
  toMenu: { ru: 'Меню', pl: 'Menu' },
  back: { ru: 'Назад', pl: 'Wstecz' }
};

if (typeof module !== 'undefined') {
  module.exports = {
    SD_COLORS, SD_HEADS, SD_ITEMS, SD_ROOMS, SD_MOODS, SD_NUMBERS, SD_NAMES, SD_FURNITURE, SD_CRIMES, SD_CHAPTERS,
    SD_CASES_PER_CHAPTER, SD_SHOP, SD_THEMES, SD_WISHES, SD_RANKS, SD_TAUNTS, SD_DICT, SD_WORDBOOK, SD_UI
  };
}

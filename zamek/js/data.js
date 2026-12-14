// Zamek Wiedzy: bank zadań do sprawdzianu półrocznego, klasa 3 (język polski i przyroda).
// Treści na podstawie materiałów: „Sprawdzian zintegrowany 15 grudnia”, „Zeszyt nauki na 2 dni”,
// „Powtórka do sprawdzianu półrocznego”. Z danych zadania buduje engine.js.
'use strict';

// ---------- Teksty do czytania ----------
// Pytania: choice (q, opts, ans), order (q, items w dobrej kolejności), tf (s — zdanie, ans: P/F albo T/N).
const ZW_STORIES = [
  {
    id: 'komnata', title: 'Tajemnica zamkowej komnaty',
    text: [
      'W sobotę rano Ola, jej brat Kuba i dziadek wybrali się do starego zamku. Przy wejściu przewodniczka wręczyła dzieciom mapę. Najpierw obejrzeli dziedziniec, a potem weszli po krętych schodach do komnaty. Na ścianach wisiały portrety, a przy oknie stała drewniana skrzynia. Nie wolno było jej otwierać bez zgody przewodniczki.',
      'Kuba zauważył pod ławką mały klucz. Chciał sprawdzić, czy pasuje do skrzyni, lecz Ola przypomniała mu o zasadach zwiedzania. Oddali klucz przewodniczce. Okazało się, że należał do szafki z materiałami dla gości, a nie do skrzyni. W nagrodę za uczciwość dzieci dostały pocztówki z zamkiem. Przed powrotem do domu dziadek opowiedział im, że dawniej zamki chroniły mieszkańców przed wrogami.'
    ],
    questions: [
      { type: 'choice', q: 'Kiedy i z kim Ola wybrała się do zamku?', opts: ['W sobotę rano, z bratem Kubą i dziadkiem.', 'W niedzielę, z mamą i tatą.', 'W piątek, z całą klasą.'], ans: 'W sobotę rano, z bratem Kubą i dziadkiem.' },
      { type: 'choice', q: 'Co przewodniczka dała dzieciom przy wejściu?', opts: ['mapę', 'klucz', 'pocztówki'], ans: 'mapę' },
      { type: 'choice', q: 'Gdzie Kuba znalazł klucz?', opts: ['pod ławką', 'w skrzyni', 'przy oknie'], ans: 'pod ławką' },
      { type: 'choice', q: 'Do czego naprawdę służył znaleziony klucz?', opts: ['do szafki z materiałami dla gości', 'do drewnianej skrzyni', 'do bramy zamku'], ans: 'do szafki z materiałami dla gości' },
      { type: 'order', q: 'Ułóż wydarzenia w kolejności.', items: ['Wejście do komnaty.', 'Oddanie klucza.', 'Otrzymanie pocztówek.'] },
      { type: 'order', q: 'Co działo się po kolei?', items: ['Przewodniczka dała dzieciom mapę.', 'Dzieci obejrzały dziedziniec.', 'Kuba zauważył klucz pod ławką.', 'Dziadek opowiedział o dawnych zamkach.'] },
      { type: 'tf', s: 'Dzieci najpierw obejrzały komnatę, a potem dziedziniec.', ans: 'F', why: 'Najpierw obejrzeli dziedziniec, a potem weszli do komnaty.' },
      { type: 'tf', s: 'Skrzynia stała przy oknie.', ans: 'P' },
      { type: 'tf', s: 'Kuba otworzył skrzynię znalezionym kluczem.', ans: 'F', why: 'Dzieci oddały klucz przewodniczce – nie otwierały skrzyni.' },
      { type: 'tf', s: 'Dziadek opowiedział dzieciom o dawnym przeznaczeniu zamków.', ans: 'P' },
      { type: 'choice', q: 'Dlaczego Ola powstrzymała Kubę?', opts: ['Przypomniała mu o zasadach zwiedzania – skrzyni nie wolno było otwierać bez zgody.', 'Bała się, że w skrzyni jest smok.', 'Chciała sama otworzyć skrzynię.'], ans: 'Przypomniała mu o zasadach zwiedzania – skrzyni nie wolno było otwierać bez zgody.' },
      { type: 'choice', q: 'Za jakie zachowanie dzieci dostały pocztówki?', opts: ['za uczciwość – oddały znaleziony klucz', 'za szybkie bieganie po schodach', 'za narysowanie mapy'], ans: 'za uczciwość – oddały znaleziony klucz' },
      { type: 'choice', q: 'Co mogłoby się stać, gdyby Kuba próbował sam otworzyć skrzynię?', opts: ['Mógłby coś zepsuć i złamać zasady zwiedzania.', 'Dostałby za to pocztówki.', 'Przewodniczka dałaby mu mapę.'], ans: 'Mógłby coś zepsuć i złamać zasady zwiedzania.' },
      { type: 'choice', q: 'Główna myśl tekstu to:', opts: ['Jak zbudować zamek.', 'Uczciwość i przestrzeganie zasad.', 'Jak zrobić pocztówkę.'], ans: 'Uczciwość i przestrzeganie zasad.' },
      { type: 'choice', q: 'Ola zachowała się:', opts: ['rozsądnie', 'nieuczciwie', 'niegrzecznie'], ans: 'rozsądnie' },
      { type: 'choice', q: 'Słowo „lecz” w opowiadaniu oznacza:', opts: ['dlatego', 'ponieważ', 'ale'], ans: 'ale' },
      { type: 'tf', mode: 'TN', s: 'Dzieci dostały pocztówki.', ans: 'T' },
      { type: 'tf', mode: 'TN', s: 'Drewniana skrzynia była pełna złota.', ans: 'N', why: 'Tekst nie mówi, co było w skrzyni – to tylko domysł.' }
    ]
  },
  {
    id: 'ogrod', title: 'Niespodzianka w ogrodzie',
    text: [
      'W sobotę rano Antek wyszedł z dziadkiem do ogrodu. Po nocnym deszczu ziemia była wilgotna, a na liściach błyszczały krople wody. Chłopiec miał pomóc dziadkowi posadzić młode drzewko jabłoni. Najpierw wykopali dołek, a potem ostrożnie umieścili w nim sadzonkę. Dziadek przyniósł konewkę i podlał ziemię.',
      'Gdy skończyli pracę, Antek zauważył pod krzakiem małego jeża. Nie dotykał go, tylko zawołał dziadka. Dziadek wyjaśnił, że jeżowi najlepiej pozwolić spokojnie odejść. Antek obiecał, że będzie uważnie patrzył pod nogi podczas zabawy w ogrodzie.'
    ],
    questions: [
      { type: 'choice', q: 'Z kim Antek poszedł do ogrodu?', opts: ['z dziadkiem', 'z mamą', 'z kolegą'], ans: 'z dziadkiem' },
      { type: 'choice', q: 'Co chłopiec miał zrobić?', opts: ['pomóc posadzić drzewko jabłoni', 'zebrać jabłka', 'zbudować budkę dla ptaków'], ans: 'pomóc posadzić drzewko jabłoni' },
      { type: 'choice', q: 'Jaka była ziemia po nocnym deszczu?', opts: ['wilgotna', 'sucha', 'zamarznięta'], ans: 'wilgotna' },
      { type: 'choice', q: 'Jakie zwierzę zauważył Antek?', opts: ['jeża', 'kota', 'wiewiórkę'], ans: 'jeża' },
      { type: 'choice', q: 'Gdzie siedział jeż?', opts: ['pod krzakiem', 'na drzewie', 'w konewce'], ans: 'pod krzakiem' },
      { type: 'choice', q: 'Dlaczego Antek nie dotykał jeża?', opts: ['Dzikim zwierzętom najlepiej pozwolić spokojnie odejść.', 'Jeż był za duży.', 'Dziadek kazał mu iść do domu.'], ans: 'Dzikim zwierzętom najlepiej pozwolić spokojnie odejść.' },
      { type: 'choice', q: 'Jaką obietnicę złożył chłopiec?', opts: ['Będzie uważnie patrzył pod nogi w ogrodzie.', 'Codziennie będzie karmił jeża.', 'Posadzi jeszcze dziesięć drzew.'], ans: 'Będzie uważnie patrzył pod nogi w ogrodzie.' },
      { type: 'order', q: 'Ułóż czynności w kolejności.', items: ['Wykopali dołek.', 'Umieścili w nim sadzonkę.', 'Dziadek podlał ziemię.', 'Antek zauważył jeża.'] },
      { type: 'choice', q: 'Który tytuł też pasuje do tekstu?', opts: ['Jeż pod krzakiem', 'Wycieczka do zamku', 'Zimowy bałwan'], ans: 'Jeż pod krzakiem' },
      { type: 'choice', q: 'Czego uczy nas zachowanie Antka?', opts: ['Trzeba szanować zwierzęta i nie dotykać dzikich zwierząt.', 'Jeże trzeba zabierać do domu.', 'W ogrodzie nie wolno się bawić.'], ans: 'Trzeba szanować zwierzęta i nie dotykać dzikich zwierząt.' },
      { type: 'tf', s: 'Na liściach błyszczały krople wody.', ans: 'P' },
      { type: 'tf', s: 'Antek wziął jeża na ręce.', ans: 'F', why: 'Antek nie dotykał jeża, tylko zawołał dziadka.' },
      { type: 'tf', mode: 'TN', s: 'Jeż był głodny.', ans: 'N', why: 'Tekst tego nie mówi – to domysł.' }
    ]
  },
  {
    id: 'pierscien', title: 'Tajemnica starego zamku',
    text: [
      'W sobotni poranek Zosia wraz z dziadkiem wybrała się na wycieczkę do starego zamku. Budowla stała na wysokim wzgórzu, a wokół niej rosły potężne dęby. W zamku znajdowało się wiele komnat, a na ścianach wisiały obrazy dawnych władców.',
      'Najbardziej zainteresowała Zosię niewielka skrzynia stojąca w jednej z komnat. Dziewczynka zapytała dziadka, co może się w niej znajdować. Dziadek uśmiechnął się i opowiedział jej legendę o rycerzu, który ukrył w zamku cenny pierścień.',
      'Zosia postanowiła, że kiedyś jeszcze wróci do tego tajemniczego miejsca.'
    ],
    questions: [
      { type: 'choice', q: 'Z kim Zosia wybrała się na wycieczkę?', opts: ['z dziadkiem', 'z babcią', 'z koleżanką'], ans: 'z dziadkiem' },
      { type: 'choice', q: 'Gdzie znajdował się zamek?', opts: ['na wysokim wzgórzu', 'nad morzem', 'w środku miasta'], ans: 'na wysokim wzgórzu' },
      { type: 'choice', q: 'Jakie drzewa rosły wokół zamku?', opts: ['dęby', 'brzozy', 'jabłonie'], ans: 'dęby' },
      { type: 'choice', q: 'Co wisiało na ścianach zamkowych komnat?', opts: ['obrazy dawnych władców', 'mapy zamku', 'zbroje rycerzy'], ans: 'obrazy dawnych władców' },
      { type: 'choice', q: 'Co najbardziej zainteresowało dziewczynkę?', opts: ['niewielka skrzynia', 'wysoka wieża', 'stary portret'], ans: 'niewielka skrzynia' },
      { type: 'choice', q: 'O czym opowiedział dziadek?', opts: ['o rycerzu, który ukrył w zamku cenny pierścień', 'o smoku, który mieszkał w wieży', 'o królu, który zgubił koronę'], ans: 'o rycerzu, który ukrył w zamku cenny pierścień' },
      { type: 'choice', q: 'Który tytuł też pasuje do tekstu?', opts: ['Tajemnicza skrzynia', 'Wesoły jeż', 'Mecz na boisku'], ans: 'Tajemnicza skrzynia' },
      { type: 'choice', q: 'Dlaczego Zosia chciała wrócić do zamku?', opts: ['Była ciekawa tajemnicy zamku.', 'Zgubiła tam czapkę.', 'Musiała oddać klucz.'], ans: 'Była ciekawa tajemnicy zamku.' },
      { type: 'tf', s: 'W zamku była tylko jedna komnata.', ans: 'F', why: 'W zamku znajdowało się wiele komnat.' },
      { type: 'tf', mode: 'TN', s: 'Dziadek opowiedział legendę.', ans: 'T' },
      { type: 'tf', mode: 'TN', s: 'W skrzyni leżał pierścień.', ans: 'N', why: 'Tekst nie mówi, co było w skrzyni. Pierścień był tylko w legendzie.' }
    ]
  },
  {
    id: 'zima', title: 'Zimowa wyprawa',
    text: [
      'W grudniu cała klasa pojechała z panią Ewą do lasu. Śnieg skrzypiał pod butami, a na gałęziach świerków leżały białe czapy. Dzieci szły cicho, żeby nie płoszyć zwierząt.',
      'Nagle Marek zauważył na śniegu ślady. Pani Ewa wyjaśniła, że zostawiła je sarna, która szukała pożywienia. Uczniowie wsypali do paśnika siano, które przywieźli ze szkoły. W drodze powrotnej widzieli jeszcze rudą wiewiórkę. Wieczorem każde dziecko narysowało to, co najbardziej mu się podobało.'
    ],
    questions: [
      { type: 'choice', q: 'Kiedy klasa pojechała do lasu?', opts: ['w grudniu', 'w maju', 'w czasie wakacji'], ans: 'w grudniu' },
      { type: 'choice', q: 'Dlaczego dzieci szły cicho?', opts: ['żeby nie płoszyć zwierząt', 'bo bolało je gardło', 'bo pani Ewa spała'], ans: 'żeby nie płoszyć zwierząt' },
      { type: 'choice', q: 'Kto zostawił ślady na śniegu?', opts: ['sarna', 'wilk', 'zając'], ans: 'sarna' },
      { type: 'choice', q: 'Co uczniowie wsypali do paśnika?', opts: ['siano', 'cukierki', 'chleb'], ans: 'siano' },
      { type: 'order', q: 'Ułóż wydarzenia w kolejności.', items: ['Klasa pojechała do lasu.', 'Marek zauważył ślady.', 'Uczniowie wsypali siano do paśnika.', 'Dzieci narysowały to, co im się podobało.'] },
      { type: 'tf', s: 'Na gałęziach świerków leżał śnieg.', ans: 'P' },
      { type: 'tf', s: 'Dzieci widziały w lesie niedźwiedzia.', ans: 'F', why: 'Dzieci widziały ślady sarny i rudą wiewiórkę.' },
      { type: 'tf', mode: 'TN', s: 'Sarna była bardzo głodna.', ans: 'N', why: 'Tekst mówi tylko, że szukała pożywienia – czy była bardzo głodna, nie wiemy.' },
      { type: 'choice', q: 'Sarna to zwierzę:', opts: ['roślinożerne', 'mięsożerne', 'wszystkożerne'], ans: 'roślinożerne' }
    ]
  }
];

// ---------- Rzeczownik i czasownik ----------
// Wyrazy: |n — rzeczownik, |v — czasownik, [kilka wyrazów]|v — razem.
const ZW_SENTENCES = [
  'Mały pies|n gonił|v rudą wiewiórkę|n po parku|n.',
  'Babcia|n piecze|v ciasto|n, a dzieci|n nakrywają|v stół|n.',
  'Po lekcjach|n uczniowie|n czytali|v książki|n w bibliotece|n.',
  'Wesołe dzieci|n [bawiły się]|v na szkolnym boisku|n.',
  'Mama|n przygotowała|v pyszny obiad|n w kuchni|n.',
  'Kolorowe motyle|n latały|v nad kwiatami|n.',
  'Wczoraj mały chłopiec|n znalazł|v kolorowy kamień|n.',
  'Kot|n śpi|v na miękkiej kanapie|n.',
  'Ola|n czyta|v ciekawą książkę|n w pokoju|n.',
  'Dziadek|n podlał|v drzewko|n w ogrodzie|n.',
  'Rycerz|n mieszkał|v w zamku|n.',
  'Ptaki|n śpiewają|v na drzewie|n.',
  'Przewodniczka|n wręczyła|v dzieciom|n mapę|n.',
  'Zosia|n zapytała|v dziadka|n o skrzynię|n.'
];

const ZW_WORDCLASS = [
  { w: 'biega', c: 'czasownik' }, { w: 'ogród', c: 'rzeczownik' }, { w: 'tulipan', c: 'rzeczownik' },
  { w: 'śpi', c: 'czasownik' }, { w: 'plecak', c: 'rzeczownik' }, { w: 'rośnie', c: 'czasownik' },
  { w: 'szkoła', c: 'rzeczownik' }, { w: 'pada', c: 'czasownik' }, { w: 'chłopiec', c: 'rzeczownik' },
  { w: 'czyta', c: 'czasownik' }, { w: 'zamek', c: 'rzeczownik' }, { w: 'rysuje', c: 'czasownik' },
  { w: 'komnata', c: 'rzeczownik' }, { w: 'skacze', c: 'czasownik' }, { w: 'wiewiórka', c: 'rzeczownik' },
  { w: 'gotuje', c: 'czasownik' }
];

// ---------- Zamek, komnata, dziedziniec ----------
const ZW_CASTLE = [
  { type: 'choice', q: 'Co to jest zamek (budowla)?', opts: ['Dawna, okazała budowla obronna, w której mieszkali władcy lub rycerze.', 'Mały pokój w szkole.', 'Urządzenie do zamykania drzwi na klucz.'], ans: 'Dawna, okazała budowla obronna, w której mieszkali władcy lub rycerze.' },
  { type: 'choice', q: 'Co to jest komnata?', opts: ['Pokój w zamku lub pałacu.', 'Wieża zamku.', 'Ogród przy zamku.'], ans: 'Pokój w zamku lub pałacu.' },
  { type: 'choice', q: 'Co to jest dziedziniec?', opts: ['Otwarta przestrzeń wewnątrz lub między zabudowaniami zamku.', 'Pomieszczenie mieszkalne w zamku.', 'Most nad fosą.'], ans: 'Otwarta przestrzeń wewnątrz lub między zabudowaniami zamku.' },
  { type: 'choice', q: 'Otwarta przestrzeń wewnątrz lub między zabudowaniami zamku to…', opts: ['dziedziniec', 'komnata', 'zamek'], ans: 'dziedziniec' },
  { type: 'choice', q: 'Pomieszczenie mieszkalne, np. w dawnym zamku, to…', opts: ['komnata', 'dziedziniec', 'zamek'], ans: 'komnata' },
  { type: 'choice', q: 'Dawna budowla obronna, często otoczona murami, to…', opts: ['zamek', 'komnata', 'dziedziniec'], ans: 'zamek' },
  { type: 'choice', q: 'Kto mógł dawniej mieszkać w zamku?', opts: ['władcy i rycerze', 'tylko zwierzęta', 'uczniowie'], ans: 'władcy i rycerze' },
  { type: 'choice', q: 'Po co zamki miały grube mury i wieże?', opts: ['Żeby chronić mieszkańców przed wrogami.', 'Żeby było w nich ciepło latem.', 'Żeby ładnie wyglądały na zdjęciach.'], ans: 'Żeby chronić mieszkańców przed wrogami.' },
  { type: 'choice', q: 'Uzupełnij: Rycerz mieszkał w …, a odpoczywał w …', opts: ['zamku, komnacie', 'komnacie, zamku', 'dziedzińcu, wieży'], ans: 'zamku, komnacie', why: 'Komnata to pokój w zamku – zamek jest duży, komnata jest jego częścią.' },
  { type: 'choice', q: 'Czym różni się zamek od komnaty?', opts: ['Zamek to cała budowla, a komnata to pokój w zamku.', 'Komnata jest większa od zamku.', 'To dwa słowa na to samo.'], ans: 'Zamek to cała budowla, a komnata to pokój w zamku.' },
  { type: 'choice', q: '„Tata naprawił zamek w drzwiach.” Co tu znaczy słowo „zamek”?', opts: ['urządzenie do zamykania drzwi', 'budowla obronna', 'pokój w pałacu'], ans: 'urządzenie do zamykania drzwi', why: 'Słowo „zamek” ma kilka znaczeń. Na sprawdzianie chodzi o budowlę!' },
  { type: 'choice', q: '„Król mieszkał w zamku na wzgórzu.” Co tu znaczy słowo „zamek”?', opts: ['budowla obronna', 'urządzenie do zamykania drzwi', 'suwak w kurtce'], ans: 'budowla obronna' }
];

// ---------- Rozwijanie zdań ----------
// build: base — zdanie; slots — pytania pomocnicze z wariantami; template — jak złożyć zdanie.
const ZW_BUILD = [
  { base: 'Pies biegnie.', template: '{0} pies biegnie {1}, {2}.', slots: [
    { ask: 'Jaki pies?', opts: ['Wesoły', 'Wczoraj', 'Do parku'], ans: 'Wesoły' },
    { ask: 'Dokąd biegnie?', opts: ['do parku', 'mały', 'rano'], ans: 'do parku' },
    { ask: 'Dlaczego biegnie?', opts: ['bo zobaczył kota', 'brązowy', 'na łące'], ans: 'bo zobaczył kota' }] },
  { base: 'Król rozmawiał.', template: 'Król rozmawiał {0} {1} {2}.', slots: [
    { ask: 'Z kim rozmawiał?', opts: ['z rycerzem', 'wczoraj', 'mądry'], ans: 'z rycerzem' },
    { ask: 'Gdzie rozmawiał?', opts: ['w komnacie', 'o smoku', 'z królową'], ans: 'w komnacie' },
    { ask: 'O czym rozmawiał?', opts: ['o obronie zamku', 'w wieży', 'rano'], ans: 'o obronie zamku' }] },
  { base: 'Ola czyta.', template: 'Ola czyta {0} {1} {2}.', slots: [
    { ask: 'Co czyta?', opts: ['ciekawą książkę', 'w pokoju', 'wieczorem'], ans: 'ciekawą książkę' },
    { ask: 'Gdzie czyta?', opts: ['w swoim pokoju', 'bajkę', 'cicho'], ans: 'w swoim pokoju' },
    { ask: 'Kiedy czyta?', opts: ['wieczorem', 'w bibliotece', 'z mamą'], ans: 'wieczorem' }] },
  { base: 'Dzieci oglądały.', template: 'Dzieci oglądały {0} {1} {2}.', slots: [
    { ask: 'Co oglądały?', opts: ['portrety', 'w komnacie', 'z dziadkiem'], ans: 'portrety' },
    { ask: 'Gdzie?', opts: ['w komnacie', 'portrety', 'wczoraj'], ans: 'w komnacie' },
    { ask: 'Z kim?', opts: ['z dziadkiem', 'w zamku', 'uważnie'], ans: 'z dziadkiem' }] },
  { base: 'Kot śpi.', template: '{0} kot śpi {1} {2}.', slots: [
    { ask: 'Jaki kot?', opts: ['Mały, rudy', 'Na kanapie', 'Spokojnie'], ans: 'Mały, rudy' },
    { ask: 'Jak śpi?', opts: ['spokojnie', 'puszysty', 'w nocy'], ans: 'spokojnie' },
    { ask: 'Gdzie śpi?', opts: ['na miękkiej kanapie', 'cicho', 'czarny'], ans: 'na miękkiej kanapie' }] },
  { base: 'Chłopcy grają.', template: '{0} chłopcy grają {1} {2} {3}.', slots: [
    { ask: 'Jacy chłopcy?', opts: ['Weseli', 'Po lekcjach', 'W piłkę'], ans: 'Weseli' },
    { ask: 'W co grają?', opts: ['w piłkę', 'na boisku', 'głośno'], ans: 'w piłkę' },
    { ask: 'Gdzie grają?', opts: ['na boisku', 'w piłkę', 'szybcy'], ans: 'na boisku' },
    { ask: 'Kiedy grają?', opts: ['po lekcjach', 'na boisku', 'zmęczeni'], ans: 'po lekcjach' }] },
  { base: 'Ptak śpiewa.', template: '{0} ptak {1} śpiewa {2}.', slots: [
    { ask: 'Jaki ptak?', opts: ['Mały', 'Rano', 'Na gałęzi'], ans: 'Mały' },
    { ask: 'Jak śpiewa?', opts: ['wesoło', 'kolorowy', 'w lesie'], ans: 'wesoło' },
    { ask: 'Gdzie śpiewa?', opts: ['na gałęzi', 'głośno', 'mały'], ans: 'na gałęzi' }] },
  { base: 'Pies szczeka.', template: '{0} pies głośno szczeka {1} {2}.', slots: [
    { ask: 'Jaki pies?', opts: ['Mały', 'Wieczorem', 'Na podwórku'], ans: 'Mały' },
    { ask: 'Gdzie szczeka?', opts: ['na podwórku', 'czarny', 'głośno'], ans: 'na podwórku' },
    { ask: 'Kiedy szczeka?', opts: ['wieczorem', 'na kota', 'wesoły'], ans: 'wieczorem' }] }
];

// Na jakie pytanie odpowiada podany wyraz?
const ZW_HELPERS = [
  { w: 'w ogrodzie', a: 'gdzie?' }, { w: 'wieczorem', a: 'kiedy?' }, { w: 'wesoły', a: 'jaki?' },
  { w: 'z dziadkiem', a: 'z kim?' }, { w: 'szybko', a: 'jak?' }, { w: 'w sobotę', a: 'kiedy?' },
  { w: 'na łące', a: 'gdzie?' }, { w: 'cicho', a: 'jak?' }, { w: 'kolorowy', a: 'jaki?' },
  { w: 'z kolegą', a: 'z kim?' }, { w: 'rano', a: 'kiedy?' }, { w: 'pod stołem', a: 'gdzie?' }
];

const ZW_BEST_SENTENCE = [
  { q: 'Które zdanie jest najlepiej rozwinięte?', opts: ['Wesoły, brązowy pies szybko biegnie po łące ze swoim panem.', 'Pies biegnie.', 'Pies biegnie, pies biegnie, pies biegnie.'], ans: 'Wesoły, brązowy pies szybko biegnie po łące ze swoim panem.' },
  { q: 'Które zdanie odpowiada na pytania: co czyta? gdzie? kiedy?', opts: ['Ola czyta bajkę w swoim pokoju wieczorem.', 'Ola czyta.', 'Ola czyta bajkę.'], ans: 'Ola czyta bajkę w swoim pokoju wieczorem.' },
  { q: 'Które zdanie ma informację o miejscu?', opts: ['Dziewczynka rysuje w szkole.', 'Dziewczynka rysuje wieczorem.', 'Dziewczynka rysuje kredkami.'], ans: 'Dziewczynka rysuje w szkole.' },
  { q: 'Które zdanie ma informację o czasie?', opts: ['Tata wrócił wieczorem.', 'Tata wrócił do domu.', 'Tata wrócił z bratem.'], ans: 'Tata wrócił wieczorem.' }
];

// ---------- Ortografia ----------
// gap — wyraz z luką „_”, ans — brakująca litera, rule — reguła (klucz ZW_RULES).
const ZW_ORTHO = [
  // ó wymienne
  { word: 'stół', gap: 'st_ł', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'stoły' },
  { word: 'wóz', gap: 'w_z', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'wozy' },
  { word: 'ogród', gap: 'ogr_d', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'ogrody' },
  { word: 'pióro', gap: 'pi_ro', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'pierze' },
  { word: 'wrócić', gap: 'wr_cić', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'wracać' },
  { word: 'róg', gap: 'r_g', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'rogi' },
  { word: 'lód', gap: 'l_d', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'lody' },
  { word: 'mróz', gap: 'mr_z', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'mrozy' },
  { word: 'pokój', gap: 'pok_j', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'pokoje' },
  { word: 'skrót', gap: 'skr_t', ans: 'ó', alt: 'u', rule: 'o_wym', proof: 'skracać' },
  // ó niewymienne
  { word: 'król', gap: 'kr_l', ans: 'ó', alt: 'u', rule: 'o_niewym' },
  { word: 'góra', gap: 'g_ra', ans: 'ó', alt: 'u', rule: 'o_niewym' },
  { word: 'córka', gap: 'c_rka', ans: 'ó', alt: 'u', rule: 'o_niewym' },
  { word: 'ogórek', gap: 'og_rek', ans: 'ó', alt: 'u', rule: 'o_niewym' },
  { word: 'wróbel', gap: 'wr_bel', ans: 'ó', alt: 'u', rule: 'o_niewym' },
  // u
  { word: 'but', gap: 'b_t', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'cukier', gap: 'c_kier', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'kura', gap: 'k_ra', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'mucha', gap: 'm_cha', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'kubek', gap: 'k_bek', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'kurtka', gap: 'k_rtka', ans: 'u', alt: 'ó', rule: 'u_pam' },
  { word: 'maluje', gap: 'mal_je', ans: 'u', alt: 'ó', rule: 'u_uje' },
  { word: 'rysuje', gap: 'rys_je', ans: 'u', alt: 'ó', rule: 'u_uje' },
  { word: 'buduje', gap: 'bud_je', ans: 'u', alt: 'ó', rule: 'u_uje' },
  { word: 'pracuje', gap: 'prac_je', ans: 'u', alt: 'ó', rule: 'u_uje' },
  { word: 'ujeżdża', gap: '_jeżdża', ans: 'u', alt: 'ó', rule: 'u_start' },
  { word: 'ucho', gap: '_cho', ans: 'u', alt: 'ó', rule: 'u_start' },
  { word: 'ulica', gap: '_lica', ans: 'u', alt: 'ó', rule: 'u_start' },
  { word: 'rysunek', gap: 'rys_nek', ans: 'u', alt: 'ó', rule: 'u_unek' },
  // rz
  { word: 'morze', gap: 'mo_e', ans: 'rz', alt: 'ż', rule: 'rz_wym', proof: 'morski' },
  { word: 'wierzyć', gap: 'wie_yć', ans: 'rz', alt: 'ż', rule: 'rz_wym', proof: 'wiara' },
  { word: 'dworzec', gap: 'dwo_ec', ans: 'rz', alt: 'ż', rule: 'rz_wym', proof: 'dworca' },
  { word: 'górze', gap: 'gó_e', ans: 'rz', alt: 'ż', rule: 'rz_wym', proof: 'góra' },
  { word: 'drzewo', gap: 'd_ewo', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'krzak', gap: 'k_ak', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'brzeg', gap: 'b_eg', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'brzoza', gap: 'b_oza', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'grzyb', gap: 'g_yb', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'przyroda', gap: 'p_yroda', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'przygoda', gap: 'p_ygoda', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'przyjaciel', gap: 'p_yjaciel', ans: 'rz', alt: 'sz', rule: 'rz_po' },
  { word: 'krzesło', gap: 'k_esło', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'trzy', gap: 't_y', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'wrzesień', gap: 'w_esień', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'chrzan', gap: 'ch_an', ans: 'rz', alt: 'ż', rule: 'rz_po' },
  { word: 'rzeka', gap: '_eka', ans: 'rz', alt: 'ż', rule: 'rz_niewym' },
  { word: 'rzecz', gap: '_ecz', ans: 'rz', alt: 'ż', rule: 'rz_niewym' },
  { word: 'rzodkiewka', gap: '_odkiewka', ans: 'rz', alt: 'ż', rule: 'rz_niewym' },
  { word: 'marzec', gap: 'ma_ec', ans: 'rz', alt: 'sz', rule: 'rz_niewym' },
  { word: 'lekarz', gap: 'leka_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  { word: 'piekarz', gap: 'pieka_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  { word: 'malarz', gap: 'mala_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  { word: 'talerz', gap: 'tale_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  { word: 'rycerz', gap: 'ryce_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  { word: 'kołnierz', gap: 'kołnie_', ans: 'rz', alt: 'ż', rule: 'rz_arz' },
  // ż
  { word: 'książka', gap: 'ksią_ka', ans: 'ż', alt: 'rz', rule: 'z_wym', proof: 'księga' },
  { word: 'nóż', gap: 'nó_', ans: 'ż', alt: 'rz', rule: 'z_wym', proof: 'noże' },
  { word: 'pieniążek', gap: 'pienią_ek', ans: 'ż', alt: 'rz', rule: 'z_wym', proof: 'pieniądze' },
  { word: 'odważny', gap: 'odwa_ny', ans: 'ż', alt: 'rz', rule: 'z_wym', proof: 'odwaga' },
  { word: 'żaba', gap: '_aba', ans: 'ż', alt: 'rz', rule: 'z_niewym' },
  { word: 'żółw', gap: '_ółw', ans: 'ż', alt: 'rz', rule: 'z_niewym' },
  { word: 'żyrafa', gap: '_yrafa', ans: 'ż', alt: 'rz', rule: 'z_niewym' },
  { word: 'żuk', gap: '_uk', ans: 'ż', alt: 'rz', rule: 'z_niewym' },
  { word: 'warzywa', gap: 'wa_ywa', ans: 'rz', alt: 'ż', rule: 'rz_niewym' },
  // sz
  { word: 'szafa', gap: '_afa', ans: 'sz', alt: 'ż', rule: 'sz' },
  { word: 'pszczoła', gap: 'p_czoła', ans: 'sz', alt: 'rz', rule: 'sz' }
];

const ZW_RULES = {
  o_wym: 'ó wymienia się na o, e lub a',
  o_niewym: 'ó niewymienne – pisownia do zapamiętania',
  u_pam: 'u – pisownia do zapamiętania',
  u_uje: 'u w zakończeniu -uje',
  u_start: 'u na początku wyrazu',
  u_unek: 'u w zakończeniu -unek',
  rz_wym: 'rz wymienia się na r',
  rz_po: 'rz po spółgłosce (b, p, d, t, g, k, ch, j, w)',
  rz_niewym: 'rz niewymienne – pisownia do zapamiętania',
  rz_arz: 'rz w zakończeniu -arz, -erz',
  z_wym: 'ż wymienia się na g, z, dz lub s',
  z_niewym: 'ż niewymienne – pisownia do zapamiętania',
  sz: 'sz – pisownia do zapamiętania'
};

// Znajdź błędy: wyrazy z |x są źle napisane, po „=” poprawna forma.
const ZW_ERRORS = [
  'Kruł|x=Król pływał po może|x=morzu, a obok bżegu|x=brzegu stał lekaż|x=lekarz.',
  'Żaba siedziała na bżegu|x=brzegu żeki|x=rzeki.',
  'Mój pszyjaciel|x=przyjaciel ma nowy rower.',
  'W ogrudzie|x=ogrodzie rosło wysokie dżewo|x=drzewo.',
  'Kura i kugut|x=kogut chodzą po podwurku|x=podwórku.',
  'Stuł|x=Stół stoi w kuchni, a na nim leży nuż|x=nóż.',
  'Ola malóje|x=maluje obrazek i rysóje|x=rysuje kota.',
  'W lesie rosły bżozy|x=brzozy i gżyby|x=grzyby.',
  'Piekaż|x=Piekarz upiekł chleb, a malaż|x=malarz pomalował płot.'
];

// ---------- Rodzina wyrazów i zdrobnienia ----------
const ZW_FAMILIES = [
  { root: 'dom', family: ['domek', 'domowy', 'domownik', 'domostwo'], odd: ['dym', 'dach', 'dama'] },
  { root: 'las', family: ['lasek', 'leśny', 'leśnik', 'leśniczy'], odd: ['lalka', 'liść', 'lato'] },
  { root: 'ryba', family: ['rybka', 'rybak', 'rybny'], odd: ['rabarbar', 'robak', 'rama'] },
  { root: 'kwiat', family: ['kwiatek', 'kwiatowy', 'kwiaciarnia'], odd: ['kwadrat', 'kwas', 'kwota'] },
  { root: 'szkoła', family: ['szkolny', 'szkolnictwo', 'szkółka'], odd: ['szklanka', 'szkic', 'szkoda'] },
  { root: 'góra', family: ['górski', 'góral', 'pagórek', 'górka'], odd: ['ogórek', 'gorąco', 'gruszka'] },
  { root: 'książka', family: ['książeczka', 'księgarnia', 'księgarz'], odd: ['księżyc', 'kaczka', 'klucz'] },
  { root: 'kot', family: ['kotek', 'koci', 'kocica'], odd: ['kotlet', 'kotara', 'kocioł'] },
  { root: 'pies', family: ['piesek', 'psiak', 'psi'], odd: ['piasek', 'pieśń', 'piec'] }
];

const ZW_DIMINUTIVES = [
  { w: 'zamek', d: ['zameczek'] }, { w: 'kot', d: ['kotek', 'koteczek'] }, { w: 'książka', d: ['książeczka'] },
  { w: 'ręka', d: ['rączka'] }, { w: 'kwiat', d: ['kwiatek', 'kwiatuszek'] }, { w: 'drzewo', d: ['drzewko'] },
  { w: 'pies', d: ['piesek', 'pieseczek'] }, { w: 'lampa', d: ['lampka'] }, { w: 'koń', d: ['konik', 'koniczek'] },
  { w: 'ryba', d: ['rybka'] }, { w: 'but', d: ['bucik'] }, { w: 'siostra', d: ['siostrzyczka'] },
  { w: 'dom', d: ['domek', 'domeczek'] }, { w: 'stół', d: ['stolik', 'stoliczek'] }, { w: 'noga', d: ['nóżka'] },
  { w: 'góra', d: ['górka'] }, { w: 'mysz', d: ['myszka'] }, { w: 'krowa', d: ['krówka'] },
  { w: 'ptak', d: ['ptaszek'] }, { w: 'okno', d: ['okienko'] }, { w: 'jabłko', d: ['jabłuszko'] }
];

// Fałszywe zdrobnienia do zadań wyboru.
const ZW_DIM_TRAPS = {
  zamek: ['zamkowy', 'zamki'], kot: ['koty', 'koci'], książka: ['książki', 'księga'], ręka: ['ręce', 'ręczny'],
  kwiat: ['kwiaty', 'kwiaciarnia'], drzewo: ['drzewa', 'drewniany'], pies: ['psy', 'psi'], lampa: ['lampy', 'lampion'],
  koń: ['konie', 'koński'], ryba: ['ryby', 'rybak'], but: ['buty', 'butelka'], siostra: ['siostry', 'siostrzeniec'],
  dom: ['domy', 'domowy'], stół: ['stoły', 'stołówka'], noga: ['nogi', 'nogawka'], góra: ['góry', 'góral'],
  mysz: ['myszy', 'mysi'], krowa: ['krowy', 'krowi'], ptak: ['ptaki', 'ptasi'], okno: ['okna', 'okiennica'], jabłko: ['jabłka', 'jabłoń']
};

// ---------- Czasy czasownika ----------
const ZW_TENSE_WORDS = [
  ['zatańczy', 'przyszły'], ['czytali', 'przeszły'], ['piszę', 'teraźniejszy'], ['będzie sprzątać', 'przyszły'],
  ['spała', 'przeszły'], ['pobiegną', 'przyszły'], ['będziemy zwiedzać', 'przyszły'], ['pisze', 'teraźniejszy'],
  ['gotowała', 'przeszły'], ['zagram', 'przyszły'], ['śpiewają', 'teraźniejszy'], ['rysowała', 'przeszły'],
  ['będziemy grać', 'przyszły'], ['zjadł', 'przeszły'], ['rysują', 'teraźniejszy'], ['będzie czytać', 'przyszły'],
  ['maluje', 'teraźniejszy'], ['biegł', 'przeszły'], ['czytam', 'teraźniejszy'], ['narysuje', 'przyszły'],
  ['zwiedzały', 'przeszły'], ['opowiada', 'teraźniejszy'], ['napisze', 'przyszły'], ['bawią się', 'teraźniejszy']
];

const ZW_TENSE_SENTENCES = [
  { s: 'Wczoraj dzieci __zwiedzały__ zamek.', a: 'przeszły' },
  { s: 'Teraz dziadek __opowiada__ historię.', a: 'teraźniejszy' },
  { s: 'Jutro Ola __napisze__ opowiadanie.', a: 'przyszły' },
  { s: 'W sobotę __pojedziemy__ do babci.', a: 'przyszły' },
  { s: 'Kot __śpi__ na kanapie.', a: 'teraźniejszy' },
  { s: 'Rano mama __upiekła__ ciasto.', a: 'przeszły' }
];

// change: zdanie → wymagany czas → poprawna odpowiedź + pułapki.
const ZW_TENSE_CHANGE = [
  { s: 'Kuba sprząta pokój.', to: 'przeszły', ans: 'Kuba sprzątał pokój.', traps: ['Kuba będzie sprzątał pokój.', 'Kuba sprzątała pokój.', 'Kuba sprząta pokój.'] },
  { s: 'Ola oglądała obraz.', to: 'przyszły', ans: 'Ola będzie oglądać obraz.', traps: ['Ola ogląda obraz.', 'Ola oglądała obraz.', 'Ola oglądał obraz.'] },
  { s: 'Dzieci będą czytać książkę.', to: 'teraźniejszy', ans: 'Dzieci czytają książkę.', traps: ['Dzieci czytały książkę.', 'Dzieci będą czytać książkę.', 'Dzieci czyta książkę.'] },
  { s: 'Mama gotuje obiad.', to: 'przeszły', ans: 'Mama gotowała obiad.', traps: ['Mama będzie gotować obiad.', 'Mama gotował obiad.', 'Mama ugotuje obiad.'] },
  { s: 'Dzieci zbudowały zamek z klocków.', to: 'teraźniejszy', ans: 'Dzieci budują zamek z klocków.', traps: ['Dzieci zbudują zamek z klocków.', 'Dzieci budowały zamek z klocków.', 'Dzieci buduje zamek z klocków.'] },
  { s: 'Tomek czytał książkę.', to: 'przyszły', ans: 'Tomek będzie czytać książkę.', traps: ['Tomek czyta książkę.', 'Tomek czytał książkę.', 'Tomek czytała książkę.'] },
  { s: 'Ola maluje obraz.', to: 'przeszły', ans: 'Ola malowała obraz.', traps: ['Ola malował obraz.', 'Ola będzie malować obraz.', 'Ola maluje obraz.'] },
  { s: 'Chłopcy grali w piłkę.', to: 'teraźniejszy', ans: 'Chłopcy grają w piłkę.', traps: ['Chłopcy będą grać w piłkę.', 'Chłopcy grali w piłkę.', 'Chłopcy gra w piłkę.'] },
  { s: 'Tata naprawił rower.', to: 'przyszły', ans: 'Tata naprawi rower.', traps: ['Tata naprawia rower.', 'Tata naprawił rower.', 'Tata naprawiła rower.'] },
  { s: 'Kuba rysuje.', to: 'przeszły', ans: 'Kuba rysował.', traps: ['Kuba rysowała.', 'Kuba będzie rysował.', 'Kuba rysuje.'] },
  { s: 'Ola czytała.', to: 'teraźniejszy', ans: 'Ola czyta.', traps: ['Ola będzie czytać.', 'Ola czytał.', 'Ola czytała.'] },
  { s: 'Ola czytała.', to: 'przyszły', ans: 'Ola będzie czytać.', traps: ['Ola czyta.', 'Ola czytał.', 'Ola czytała.'] }
];

// ---------- Zwierzęta ----------
// Lis celowo pominięty – w różnych podręcznikach bywa mięsożerny albo wszystkożerny.
const ZW_ANIMALS = [
  { a: 'sarna', e: '🦌', g: 'roślinożerne' }, { a: 'krowa', e: '🐄', g: 'roślinożerne' }, { a: 'koń', e: '🐴', g: 'roślinożerne' },
  { a: 'królik', e: '🐇', g: 'roślinożerne' }, { a: 'żyrafa', e: '🦒', g: 'roślinożerne' }, { a: 'zając', e: '🐰', g: 'roślinożerne' },
  { a: 'owca', e: '🐑', g: 'roślinożerne' }, { a: 'bóbr', e: '🦫', g: 'roślinożerne' },
  { a: 'wilk', e: '🐺', g: 'mięsożerne' }, { a: 'ryś', e: '🐈', g: 'mięsożerne' }, { a: 'lew', e: '🦁', g: 'mięsożerne' },
  { a: 'orzeł', e: '🦅', g: 'mięsożerne' }, { a: 'tygrys', e: '🐯', g: 'mięsożerne' }, { a: 'sowa', e: '🦉', g: 'mięsożerne' },
  { a: 'dzik', e: '🐗', g: 'wszystkożerne' }, { a: 'niedźwiedź', e: '🐻', g: 'wszystkożerne' }, { a: 'świnia', e: '🐷', g: 'wszystkożerne' },
  { a: 'kura', e: '🐔', g: 'wszystkożerne' }
];

const ZW_ANIMAL_GROUPS = {
  'roślinożerne': 'jedzą rośliny: trawę, liście, pędy, siano',
  'mięsożerne': 'polują na inne zwierzęta i jedzą ich mięso',
  'wszystkożerne': 'jedzą pokarm roślinny i zwierzęcy'
};

const ZW_ANIMAL_DESC = [
  { d: 'Zwierzę zjada głównie trawę, liście i pędy.', g: 'roślinożerne' },
  { d: 'Zwierzę poluje na inne zwierzęta i zjada ich mięso.', g: 'mięsożerne' },
  { d: 'Zwierzę zjada żołędzie, owoce, owady i drobne zwierzęta.', g: 'wszystkożerne' },
  { d: 'Zwierzę je siano, zboże i trawę na łące.', g: 'roślinożerne' },
  { d: 'Zwierzę je jagody, miód, ryby i korzonki.', g: 'wszystkożerne' }
];

// ---------- Alfabet ----------
const ZW_ALPHA_SETS = [
  ['zamek', 'komnata', 'rycerz', 'dziedziniec'], ['wilk', 'sarna', 'dzik', 'krowa'], ['żaba', 'kura', 'ryś', 'bóbr'],
  ['kotek', 'koszyk', 'komnata', 'korona'], ['przygoda', 'praca', 'prezent', 'próba'], ['zamek', 'zabawa', 'zagadka', 'zasada'],
  ['las', 'ananas', 'domek', 'aparat', 'kot', 'balon'], ['żaba', 'zegar', 'zamek', 'żyrafa', 'zebra', 'zeszyt'],
  ['mak', 'mapa', 'mama', 'malina', 'mata'], ['kot', 'arbuz', 'dom', 'balon', 'zegar'],
  ['żaba', 'dom', 'cebula', 'drzewo', 'arbuz', 'chmura', 'zegar', 'but'], ['balon', 'banan', 'baran', 'basen'],
  ['sowa', 'śnieg', 'sanki', 'ślimak'], ['łyżka', 'lampa', 'lody', 'łódka']
];

// ---------- Pytania do podkreślonego wyrazu ----------
// __…__ — podkreślone.
const ZW_QUESTIONS = [
  { s: 'Ola znalazła __klucz__.', a: 'Co znalazła Ola?' },
  { s: '__Dziadek__ opowiedział historię.', a: 'Kto opowiedział historię?' },
  { s: 'Dzieci weszły __do komnaty__.', a: 'Dokąd weszły dzieci?' },
  { s: 'Kuba czytał __wieczorem__.', a: 'Kiedy czytał Kuba?' },
  { s: 'Przewodniczka mówiła __cicho__.', a: 'Jak mówiła przewodniczka?' },
  { s: 'Na dziedzińcu stały __trzy__ ławki.', a: 'Ile ławek stało na dziedzińcu?' },
  { s: 'Mama kupiła __chleb__.', a: 'Co kupiła mama?' },
  { s: 'Dzieci bawią się __na placu zabaw__.', a: 'Gdzie bawią się dzieci?' },
  { s: '__Wczoraj__ padał deszcz.', a: 'Kiedy padał deszcz?' },
  { s: '__Piotr__ napisał list.', a: 'Kto napisał list?' },
  { s: 'Dziewczynka mówi __cicho__.', a: 'Jak mówi dziewczynka?' },
  { s: 'Babcia upiekła __ciasto__.', a: 'Co upiekła babcia?' },
  { s: 'Dzieci bawiły się __w ogrodzie__.', a: 'Gdzie bawiły się dzieci?' },
  { s: '__Kasia__ narysowała piękny obraz.', a: 'Kto narysował piękny obraz?' },
  { s: 'Chłopiec biegnie __szybko__.', a: 'Jak biegnie chłopiec?' },
  { s: '__Rano__ pojechaliśmy do szkoły.', a: 'Kiedy pojechaliśmy do szkoły?' },
  { s: 'Pies leży __pod stołem__.', a: 'Gdzie leży pies?' },
  { s: 'Ola poszła do kina __z bratem__.', a: 'Z kim Ola poszła do kina?' }
];

// Pytania „pułapki” do mieszania wariantów: ten sam początek, inne słowo pytające.
const ZW_QWORDS = ['Kto', 'Co', 'Gdzie', 'Kiedy', 'Jak', 'Dokąd', 'Ile', 'Z kim'];

// ---------- Komnaty zamku (tematy) ----------
const ZW_ROOMS = [
  { id: 'czytanie', title: 'Biblioteka', sub: 'Czytanie ze zrozumieniem', icon: '📜', color: '#7c3aed' },
  { id: 'czesci', title: 'Sala Nazw', sub: 'Rzeczownik i czasownik', icon: '🏷️', color: '#2563eb' },
  { id: 'zamek', title: 'Komnata Rycerska', sub: 'Zamek, komnata, dziedziniec', icon: '🏰', color: '#b45309' },
  { id: 'zdania', title: 'Pracownia Zdań', sub: 'Rozwijanie zdań', icon: '🧩', color: '#0d9488' },
  { id: 'orto', title: 'Wieża Ortografii', sub: 'ó, u, rz, ż – i dlaczego', icon: '✒️', color: '#dc2626' },
  { id: 'dyktando', title: 'Echo Dyktanda', sub: 'Pisz ze słuchu', icon: '👂', color: '#db2777' },
  { id: 'rodzina', title: 'Ogród Rodzin', sub: 'Rodzina wyrazów i zdrobnienia', icon: '🌳', color: '#16a34a' },
  { id: 'czasy', title: 'Zegar Czasów', sub: 'Czas przeszły, teraźniejszy, przyszły', icon: '⏳', color: '#ea580c' },
  { id: 'zwierzeta', title: 'Leśna Komnata', sub: 'Co jedzą zwierzęta?', icon: '🦊', color: '#65a30d' },
  { id: 'alfabet', title: 'Galeria Alfabetu', sub: 'Kolejność alfabetyczna', icon: '🔤', color: '#0284c7' },
  { id: 'pytania', title: 'Sala Pytań', sub: 'Pytania do podkreślonego wyrazu', icon: '❓', color: '#9333ea' }
];

// Nauka: krótkie wyjaśnienia z przykładami (HTML). <q> — przeczyta na głos.
const ZW_LEARN = {
  czytanie: `
    <h3>Jak czytać ze zrozumieniem?</h3>
    <p>1. Przeczytaj <b>cały tekst</b>, nie zatrzymuj się przy każdym trudnym słowie.</p>
    <p>2. Przeczytaj <b>pytanie</b> i <b>wróć do tekstu</b> – znajdź fragment z odpowiedzią.</p>
    <p>3. <b>Nie zgaduj!</b> Prawda/fałsz sprawdzaj w tekście, słowo po słowie.</p>
    <h3>Informacja czy domysł?</h3>
    <p><b>T</b> – tekst to mówi. <b>N</b> – tekst tego nie mówi (to tylko domysł).</p>
    <p class="ex">„Skrzynia była pełna złota” – tekst tego nie mówi, więc <b>N</b>.</p>`,
  czesci: `
    <h3>Rzeczownik</h3>
    <p>Nazywa <b>osoby, zwierzęta, rośliny, rzeczy i miejsca</b>. Pytamy: <b>kto? co?</b></p>
    <p class="ex"><q>chłopiec, kot, tulipan, plecak, szkoła</q></p>
    <h3>Czasownik</h3>
    <p>Mówi, <b>co ktoś robi</b> albo <b>co się z nim dzieje</b>. Pytamy: <b>co robi? co się z nim dzieje?</b></p>
    <p class="ex"><q>biegnie, śpi, rośnie, pada</q></p>
    <h3>Sprawdź!</h3>
    <p>„biega” – <i>co robi?</i> biega → czasownik. „ogród” – <i>co?</i> ogród → rzeczownik.</p>`,
  zamek: `
    <h3>Zamek</h3>
    <p>Duża, okazała <b>budowla</b>, w której dawniej mieszkali <b>władcy lub rycerze</b>. Miał grube mury i wieże, bo <b>chronił przed wrogami</b>.</p>
    <h3>Komnata</h3>
    <p><b>Pokój w zamku lub pałacu</b> – zwykle duży i dawny.</p>
    <h3>Dziedziniec</h3>
    <p><b>Otwarta przestrzeń</b> wewnątrz lub między zabudowaniami zamku.</p>
    <p class="ex">Uwaga: „zamek w drzwiach” to coś innego – urządzenie do zamykania!</p>`,
  zdania: `
    <h3>Rozwijamy zdanie</h3>
    <p>Dodajemy informacje, odpowiadając na pytania: <b>jaki? gdzie? kiedy? jak? z kim? dokąd? dlaczego?</b></p>
    <p class="ex"><q>Pies biegnie.</q> → <q>Wesoły, brązowy pies szybko biegnie po łące ze swoim panem.</q></p>
    <p>Nie dopisuj przypadkowych słów – każde ma coś mówić o zdarzeniu.</p>
    <h3>Ściągawka</h3>
    <p>gdzie? → <i>w ogrodzie, na łące</i> · kiedy? → <i>rano, w sobotę</i> · jaki? → <i>wesoły</i> · jak? → <i>szybko, cicho</i> · z kim? → <i>z dziadkiem</i></p>`,
  orto: `
    <h3>Ó</h3>
    <p><b>ó wymienne</b> – wymienia się na o, e, a: <q>stół – stoły</q>, <q>wóz – wozy</q>, <q>pióro – pierze</q>, <q>wrócić – wracać</q>.</p>
    <p><b>ó niewymienne</b> – do zapamiętania: <q>król, góra, córka, ogórek</q>.</p>
    <h3>U</h3>
    <p>na początku wyrazu: <q>ul, ucho, ujeżdża</q> · w zakończeniu <b>-uje</b>: <q>maluje, rysuje</q> · w <b>-unek</b>: <q>rysunek</q> · do zapamiętania: <q>kubek, mucha, but</q>.</p>
    <h3>RZ</h3>
    <p>1. <b>wymienne na r</b>: <q>morze – morski</q>, <q>wierzyć – wiara</q>, <q>dworzec – dworca</q>.</p>
    <p>2. <b>po spółgłoskach b, p, d, t, g, k, ch, j, w</b>: <q>brzeg, przyroda, drzewo, trzy, grzyb, krzak, chrzan</q>.</p>
    <p>3. <b>niewymienne</b>: <q>rzeka, rzecz, rzodkiewka</q>.</p>
    <p>4. w zakończeniach <b>-arz, -erz</b>: <q>lekarz, piekarz, malarz, talerz, rycerz</q>.</p>
    <h3>Ż</h3>
    <p><b>wymienne</b>: <q>książka – księga</q>, <q>nóż – noże</q>, <q>pieniążek – pieniądze</q>.</p>
    <p><b>niewymienne</b>: <q>żaba, żółw, żyrafa</q>.</p>
    <p class="ex">Wyjątek: <q>pszczoła</q> – po p, a jednak sz!</p>`,
  dyktando: `
    <h3>Jak pisać dyktando?</h3>
    <p>1. Posłuchaj wyrazu (możesz kilka razy 🔊, także wolno 🐢).</p>
    <p>2. Zanim napiszesz, pomyśl: <b>czy jest reguła?</b> (wymiana, po spółgłosce, -arz, -uje…)</p>
    <p>3. Polskie litery są na przyciskach pod polem: ą ć ę ł ń ó ś ź ż.</p>
    <h3>Przypomnienie RZ</h3>
    <p>po spółgłosce: <q>brzozy, grzyby, krzaki, drzewo, Krzyś</q> · wymienne: <q>dworzec – dworca</q> · -arz: <q>malarz</q></p>`,
  rodzina: `
    <h3>Rodzina wyrazów</h3>
    <p>Wyrazy <b>związane znaczeniem</b> i mające <b>wspólną część</b>: <q>dom, domek, domowy, domownik</q>.</p>
    <p>Nie muszą wyglądać identycznie: <q>las – leśny</q>, <q>książka – księgarnia</q>.</p>
    <p class="ex">Pułapka: <b>dom – dach</b> to NIE rodzina (inne znaczenie). <b>góra – ogórek</b> też nie!</p>
    <p>Zmiana końcówki to nie nowy wyraz: <i>dom, domu</i> – to ten sam wyraz.</p>
    <h3>Zdrobnienia</h3>
    <p>Nazywają coś <b>małego</b> albo wyrażają <b>czułość</b>: <q>kot – kotek</q>, <q>pies – piesek</q>, <q>książka – książeczka</q>, <q>ręka – rączka</q>, <q>zamek – zameczek</q>.</p>`,
  czasy: `
    <h3>Kiedy to się dzieje?</h3>
    <p><b>TERAZ</b> → czas teraźniejszy: <q>czytam, biegnie, śpiewają</q></p>
    <p><b>WCZEŚNIEJ</b> → czas przeszły: <q>czytałam, biegł, śpiewali</q></p>
    <p><b>PÓŹNIEJ</b> → czas przyszły: <q>będę czytać, pobiegnie, zaśpiewają</q></p>
    <h3>Podpowiedzi w zdaniu</h3>
    <p><i>wczoraj</i> → przeszły · <i>teraz, dzisiaj</i> → teraźniejszy · <i>jutro</i> → przyszły</p>
    <p class="ex">Ania <b>rysuje</b> · Ania <b>rysowała</b> · Ania <b>będzie rysować</b> / <b>narysuje</b></p>
    <p>Zmieniając czas, zachowaj osobę: <i>Ola czytała</i> (dziewczynka) → <i>Ola czyta</i>, a nie „czytał”.</p>`,
  zwierzeta: `
    <h3>Roślinożerne 🌿</h3>
    <p>Jedzą rośliny: <b>krowa, koń, sarna, królik, zając</b>.</p>
    <h3>Mięsożerne 🥩</h3>
    <p>Polują na inne zwierzęta: <b>wilk, ryś, lew, orzeł, sowa</b>.</p>
    <h3>Wszystkożerne 🍎🐛</h3>
    <p>Jedzą i rośliny, i zwierzęta: <b>dzik, niedźwiedź, świnia, kura</b>.</p>
    <p class="ex">Dzik zjada żołędzie, owoce, ale też owady i drobne zwierzęta – dlatego jest wszystkożerny.</p>`,
  alfabet: `
    <h3>Kolejność alfabetyczna</h3>
    <p class="abc">a ą b c ć d e ę f g h i j k l ł m n ń o ó p r s ś t u w y z ź ż</p>
    <p>1. Porównaj <b>pierwszą literę</b>. 2. Jeśli taka sama – <b>drugą</b>, potem <b>trzecią</b>…</p>
    <p class="ex"><b>ba</b>lon, <b>ba</b>nan, <b>ba</b>ran, <b>ba</b>sen → patrzymy na trzecią literę: l, n, r, s.</p>
    <p>Pamiętaj: <b>z</b> jest przed <b>ż</b>, a <b>l</b> przed <b>ł</b>. „ch” to c + h: <i>cebula</i> przed <i>chmurą</i>.</p>`,
  pytania: `
    <h3>Pytanie do podkreślonego wyrazu</h3>
    <p>Sprawdź, <b>jaką informację</b> podaje podkreślony wyraz, i dobierz pytanie:</p>
    <p><b>Kto?</b> – osoba · <b>Co?</b> – rzecz · <b>Gdzie?</b> – miejsce · <b>Dokąd?</b> – kierunek · <b>Kiedy?</b> – czas · <b>Jak?</b> – sposób · <b>Z kim?</b> · <b>Ile?</b></p>
    <p class="ex">„Tata wrócił <u>wieczorem</u>.” → <q>Kiedy tata wrócił?</q></p>
    <p>Odpowiedzią na pytanie ma być <b>dokładnie</b> podkreślony wyraz.</p>`
};

if (typeof module !== 'undefined') {
  module.exports = {
    ZW_STORIES, ZW_SENTENCES, ZW_WORDCLASS, ZW_CASTLE, ZW_BUILD, ZW_HELPERS, ZW_BEST_SENTENCE, ZW_ORTHO, ZW_RULES,
    ZW_ERRORS, ZW_FAMILIES, ZW_DIMINUTIVES, ZW_DIM_TRAPS, ZW_TENSE_WORDS, ZW_TENSE_SENTENCES, ZW_TENSE_CHANGE,
    ZW_ANIMALS, ZW_ANIMAL_GROUPS, ZW_ANIMAL_DESC, ZW_ALPHA_SETS, ZW_QUESTIONS, ZW_QWORDS, ZW_ROOMS, ZW_LEARN
  };
}

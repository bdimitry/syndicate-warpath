import {baseBufferLoadout} from './baseBuffer';
import {vanyaLoadouts} from './vanyaBuilds';
import {mergedArtilleryCopy} from './mergedArtillery';
import {bomberCopy} from './bombers';

export const noSkillsCopy={ru:'Нет навыков для обучения в этой сборке.',fr:"Aucune compétence à former pour cette version.", de:"Für diesen Build müssen keine Fähigkeiten trainiert werden.",en:'No skills to train for this build.',
  pl: "Brak umiejętności do wytrenowania dla tej wersji.",
  pt: "Nenhuma habilidade para treinar para esta construção.",vi:'Không có kỹ năng cần huấn luyện trong đội hình này.',"fa":"هیچ مهارتی برای آموزش برای این ساخت وجود ندارد.",
  ar:'لا توجد مهارات للتدريب في هذا التجهيز.'};

export const cardCopy = {
  ru:{requirements:'Комплектация',leader:'Командир',aide:'Помощник',officer:'Офицер',skills:'Обучаемые навыки',gear:'Снаряжение',pending:'Навыки и снаряжение пока не указаны.',rolesNote:'Роли командира и помощника для этой пары ещё не назначены.',reference:'Образец SyndiCate',referenceNote:'Комплектация по образцу SyndiCate. Уровень 40 показан на скриншоте; подпись допускает любой уровень снаряжения.',example:'Иллюстрация',exampleLevel:'На примере: 40',types:{infantry:'Пехота',light:'Лёгкий танк',mbt:'Основной боевой танк',superheavy:'Сверхтяжёлый танк',helicopter:'Вертолёт',howitzer:'Гаубица',rocket:'Ракетная установка',antitank:'Противотанковое орудие'},modes:{attack:'Атакующая',tank:'Танкующая',field:'Поле',b2b:'B2B · штурм',garrison:'Гарнизон'}},
  fr:{requirements:"Chargement",leader:"Chef",aide:"Aide",officer:"Officier",skills:"Compétences formées",gear:"Équipement",pending:"Les compétences et l'équipement n'ont pas encore été précisés.",rolesNote:"Les rôles de leader et d’assistant n’ont pas été attribués à cette paire.",reference:"Référence du syndicat",referenceNote:"Chargement à partir de la référence SyndiCate. Le niveau 40 apparaît dans la capture d'écran ; sa légende autorise n’importe quel niveau de vitesse.",example:"Illustration",exampleLevel:"Exemple : Niv 40",types:{infantry:"Infanterie",light:"Char léger",mbt:"Char de combat principal",superheavy:"Char super lourd",helicopter:"Hélicoptère",howitzer:"Obusier",rocket:"Lance-roquettes",antitank:"Canon antichar"},modes:{attack:"Attaquer",tank:"Tanking",field:"Champ",b2b:"B2B · agression",garrison:"Garnison"}}, de:{requirements:"Ausstattung",leader:"Anführer",aide:"Adjutant",officer:"Offizier",skills:"Geschulte Fähigkeiten",gear:"Ausrüstung",pending:"Fähigkeiten und Ausrüstung wurden noch nicht festgelegt.",rolesNote:"Für dieses Paar wurden keine Führungs- und Helferrollen zugewiesen.",reference:"SyndiCate-Referenz",referenceNote:"Loadout aus der SyndiCate-Referenz. Level 40 erscheint im Screenshot; Die Beschriftung erlaubt jede Ausrüstungsstufe.",example:"Abbildung",exampleLevel:"Beispiel: Lv 40",types:{infantry:"Infanterie",light:"Leichter Panzer",mbt:"Hauptkampfpanzer",superheavy:"Superschwerer Panzer",helicopter:"Hubschrauber",howitzer:"Haubitze",rocket:"Raketenwerfer",antitank:"Panzerabwehrkanone"},modes:{attack:"Greift an",tank:"Tanken",field:"Feld",b2b:"B2B · Angriff",garrison:"Garnison"}},en:{requirements:'Loadout',leader:'Leader',aide:'Aide',officer:'Officer',skills:'Trained skills',gear:'Gear',pending:'Skills and gear have not been specified yet.',rolesNote:'Leader and aide roles have not been assigned for this pair.',reference:'SyndiCate reference',referenceNote:'Loadout from the SyndiCate reference. Level 40 appears in the screenshot; its caption allows any gear level.',example:'Illustration',exampleLevel:'Example: Lv 40',types:{infantry:'Infantry',light:'Light Tank',mbt:'Main Battle Tank',superheavy:'Super Heavy Tank',helicopter:'Helicopter',howitzer:'Howitzer',rocket:'Rocket Launcher',antitank:'Anti-Tank Gun'},modes:{attack:'Attacking',tank:'Tanking',field:'Field',b2b:'B2B · assault',garrison:'Garrison'}},
  pl: {requirements:"Konfiguracja",leader:"Dowódca",aide:"Asystent",officer:"Oficer",skills:"Wyuczone umiejętności",gear:"Wyposażenie",pending:"Umiejętności i sprzęt nie zostały jeszcze określone.",rolesNote:"Role lidera i pomocnika nie zostały przypisane tej parze.",reference:"Odniesienie do SyndiCate",referenceNote:"Ładunek z odniesienia SyndiCate. Na zrzucie ekranu widać poziom 40; jego podpis pozwala na dowolny poziom biegu.",example:"Ilustracja",exampleLevel:"Przykład: Lv 40",types:{infantry:"Piechota",light:"Lekki czołg",mbt:"Główny czołg bojowy",superheavy:"Superciężki czołg",helicopter:"Helikopter",howitzer:"Haubica",rocket:"Wyrzutnia rakiet",antitank:"Działo przeciwpancerne"},modes:{attack:"Atakowanie",tank:"Tankowanie",field:"Pole",b2b:"B2B · atak",garrison:"Garnizon"}},
  pt: {requirements:"Configuração",leader:"Comandante",aide:"Assistente",officer:"Oficial",skills:"Habilidades treinadas",gear:"Equipamento",pending:"Habilidades e equipamentos ainda não foram especificados.",rolesNote:"As funções de líder e assessor não foram atribuídas a este par.",reference:"Referência SyndiCate",referenceNote:"Carregamento da referência SyndiCate. O nível 40 aparece na captura de tela; sua legenda permite qualquer nível de equipamento.",example:"Ilustração",exampleLevel:"Exemplo: Lv 40",types:{infantry:"Infantaria",light:"Tanque leve",mbt:"Tanque de Batalha Principal",superheavy:"Tanque superpesado",helicopter:"Helicóptero",howitzer:"Obus",rocket:"Lançador de foguetes",antitank:"Arma Antitanque"},modes:{attack:"Atacando",tank:"Tanque",field:"Campo",b2b:"B2B · assalto",garrison:"Guarnição"}},
  vi:{requirements:'Trang bị đội hình',leader:'Chỉ huy',aide:'Trợ lý',officer:'Sĩ quan',skills:'Kỹ năng huấn luyện',gear:'Trang bị',pending:'Chưa chỉ định kỹ năng và trang bị.',rolesNote:'Chưa phân vai chỉ huy và trợ lý cho cặp này.',reference:'Mẫu SyndiCate',referenceNote:'Trang bị theo mẫu SyndiCate. Ảnh hiển thị cấp 40; chú thích cho phép trang bị ở bất kỳ cấp nào.',example:'Minh họa',exampleLevel:'Ví dụ: cấp 40',types:{infantry:'Bộ binh',light:'Tăng nhẹ',mbt:'Tăng chiến đấu chủ lực',superheavy:'Tăng siêu nặng',helicopter:'Trực thăng',howitzer:'Lựu pháo',rocket:'Bệ phóng tên lửa',antitank:'Pháo chống tăng'},modes:{attack:'Tấn công',tank:'Chống chịu',field:'Ngoài đồng',b2b:'B2B · công thành',garrison:'Đồn trú'}},
  "fa":{"requirements":"بارگیری","leader":"رهبر","aide":"دستیار","officer":"افسر","skills":"مهارت های آموزش دیده","gear":"دنده","pending":"مهارت و تجهیزات هنوز مشخص نشده است.","rolesNote":"نقش های رهبر و کمکی برای این جفت تعیین نشده است.","reference":"مرجع SyndiCate","referenceNote":"بارگیری از مرجع SyndiCate. سطح 40 در تصویر ظاهر می شود. شرح آن اجازه می دهد تا هر سطح دنده.","example":"تصویرسازی","exampleLevel":"مثال: Lv 40","types":{"infantry":"پیاده نظام","light":"تانک سبک","mbt":"تانک اصلی نبرد","superheavy":"تانک فوق سنگین","helicopter":"هلیکوپتر","howitzer":"هویتزر","rocket":"موشک انداز","antitank":"تفنگ ضد تانک"},"modes":{"attack":"حمله کردن","tank":"تانك زدن","field":"میدان","b2b":"B2B · حمله","garrison":"پادگان"}},
  ar:{requirements:'التجهيز',leader:'القائد',aide:'المساعد',officer:'الضابط',skills:'المهارات المدرّبة',gear:'المعدات',pending:'لم تُحدّد المهارات والمعدات بعد.',rolesNote:'لم يُحدّد دور القائد والمساعد لهذا الزوج بعد.',reference:'نموذج SyndiCate',referenceNote:'التجهيز من نموذج SyndiCate. يظهر المستوى 40 في الصورة؛ ويسمح التعليق بأي مستوى للمعدات.',example:'صورة توضيحية',exampleLevel:'مثال: مستوى 40',types:{infantry:'المشاة',light:'الدبابة الخفيفة',mbt:'دبابة القتال الرئيسية',superheavy:'الدبابة فائقة الثقل',helicopter:'المروحية',howitzer:'الهاوتزر',rocket:'راجمة الصواريخ',antitank:'مدفع مضاد للدبابات'},modes:{attack:'هجومية',tank:'تحمّل الضرر',field:'الميدان',b2b:'B2B · هجوم',garrison:'الحامية'}},
};

export const unitExamples={infantry:'SR-556',light:'M6 Linebacker',mbt:'Leopard 2',superheavy:'P.1500 Monster',helicopter:'AH-64E Apache',howitzer:'M777',rocket:'TOS-2 Tosochka',antitank:'PzH-2000','bomber-liberty':'B-2 Spirit','bomber-precision':'Tu-160'};
unitExamples.artillery='M777 / TOS-2';
for(const lang of Object.keys(cardCopy))cardCopy[lang].types.artillery=mergedArtilleryCopy[lang].type;

export function cardContext(groupId='') {
  const type=['bomber-liberty','bomber-precision','light','mbt','superheavy','helicopter','howitzer','rocket','antitank','artillery','fighter','armored','submarine','missile','carrier','antiair','antisub'].find(type=>groupId.startsWith(type))||'infantry';
  const mode=['garrison','b2b','field','attack','defense','tank'].find(mode=>groupId.split('-').includes(mode));
  return {type,mode};
}

// Coordinates reference the unchanged user JPEGs, never generated replacements.
const icon=(name,atlas,x,y,size)=>({name,atlas,x,y,size});
export const referenceLoadouts={
  ...vanyaLoadouts,
  'helicopter-garrison:gridlock-architect+uncle-ivankov':baseBufferLoadout,
  'superheavy-b2b-f2p:iron-cavalier+dawn-anthem':{
    source:'superheavy',
    officers:[
      {skills:[icon('Ruthless Outlaw','superheavy',118,732,70),icon('Sweetheart of the Troops','superheavy',118,821,70)],gear:icon('Bulwark Shield','superheavy',118,972,70)},
      {skills:[icon('Absolute Justice','superheavy',554,732,70),icon('Custom Warhead','superheavy',554,821,70)],gear:icon('Omni Keycard','superheavy',554,972,70)},
    ],
  },
  'mbt-field-f2p:lady-shadow+madame-havoc':{
    source:'skill',
    officers:[
      {skills:[icon('Adrenalin','skill',112,751,64),icon("Highlander’s Grit",'skill',112,841,64)],gear:icon('Sheriff Shotgun','skill',112,978,64)},
      {skills:[icon('Invictus','skill',534,751,64),icon('Dual Dominance','skill',534,841,64)],gear:icon('Sand Table Kit','skill',534,978,64)},
    ],
  },
};

export const referenceAtlases={superheavy:{file:'superheavy-reference.jpg',width:1026,height:1280},skill:{file:'skill-reference.jpg',width:974,height:1280}};

const airNavalTypes={
ru:['Истребитель','Бронированный корабль','Подводная лодка','Ракетный корабль','Авианосец','Эсминец ПВО','Противолодочный корабль','Защитный'],
fr:["Combattant","Navire blindé","Sous-marin","Navire lance-missiles","Porte-avions","Destroyer anti-aérien","Frégate anti-sous-marine","Défensif"], de:["Kämpfer","Gepanzertes Schiff","U-​Boot","Raketenschiff","Flugzeugträger","Luftabwehrzerstörer","U-Boot-Abwehrfregatte","Defensiv"],en:['Fighter','Armored ship','Submarine','Missile ship','Aircraft carrier','Anti-air destroyer','Anti-submarine frigate','Defensive'],
  pl: ["Wojownik","Opancerzony statek","Łódź podwodna","Statek rakietowy","Lotniskowiec","Niszczyciel przeciwlotniczy","Fregata przeciw okrętom podwodnym","Defensywny"],
  pt: ["Lutador","Navio blindado","Submarino","Navio de mísseis","Porta-aviões","Destruidor antiaéreo","Fragata anti-submarina","Defensivo"],
vi:['Tiêm kích','Tàu bọc thép','Tàu ngầm','Tàu tên lửa','Tàu sân bay','Tàu khu trục phòng không','Tàu chống ngầm','Phòng thủ'],
"fa":["جنگنده","کشتی زرهی","زیردریایی","کشتی موشکی","ناو هواپیمابر","ناوشکن ضد هوا","ناوچه ضد زیردریایی","دفاعی"],
  ar:['مقاتلة','سفينة مدرعة','غواصة','سفينة صاروخية','حاملة طائرات','مدمرة دفاع جوي','فرقاطة مضادة للغواصات','دفاعية']};
for(const lang of Object.keys(cardCopy)){
 ['bomber-liberty','bomber-precision'].forEach((type,i)=>cardCopy[lang].types[type]=bomberCopy[lang].types[i]);
 ['fighter','armored','submarine','missile','carrier','antiair','antisub'].forEach((type,i)=>cardCopy[lang].types[type]=airNavalTypes[lang][i]);
 cardCopy[lang].modes.defense=airNavalTypes[lang][7];
}
Object.assign(unitExamples,{fighter:'F-22 Raptor',armored:'Project 1155 Fregat',submarine:'Project 971M',missile:'Arleigh Burke Flight III',carrier:'Type II Modified Nimitz',antiair:'Modified Horizon',antisub:'Al Riyadh'});

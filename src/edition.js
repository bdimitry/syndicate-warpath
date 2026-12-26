const copy = {
  ru:'Развитие|Офицеры|Сборки|Инструменты|Альянс|Поиск|Руководства|Исследования|Строительство|Развитие войск|Оснащение|Календарь событий|Читать|Сборки офицеров|Руководства по Warpath от альянса SyndiCate|Об альянсе|К руководствам',
  en:'Progression|Officers|Builds|Tools|Alliance|Search|Guides|Research|Construction|Unit development|Equipment|Event calendar|Read|Officer builds|Warpath guides by the SyndiCate alliance|About the alliance|Browse guides',
  de:'Entwicklung|Offiziere|Builds|Werkzeuge|Allianz|Suche|Leitfäden|Forschung|Bau|Truppenentwicklung|Ausrüstung|Eventkalender|Lesen|Offiziersbuilds|Warpath-Leitfäden der Allianz SyndiCate|Über die Allianz|Zu den Leitfäden',
  fr:'Progression|Officiers|Compositions|Outils|Alliance|Recherche|Guides|Recherche|Construction|Développement des troupes|Équipement|Calendrier des événements|Lire|Compositions d’officiers|Guides Warpath de l’alliance SyndiCate|Notre alliance|Voir les guides',
  pt:'Evolução|Oficiais|Formações|Ferramentas|Aliança|Buscar|Guias|Pesquisa|Construção|Evolução das tropas|Equipamento|Calendário de eventos|Ler|Formações de oficiais|Guias de Warpath da aliança SyndiCate|Sobre a aliança|Ver guias',
  pl:'Rozwój|Oficerowie|Zestawy|Narzędzia|Sojusz|Szukaj|Poradniki|Badania|Budowa|Rozwój wojsk|Sprzęt|Kalendarz wydarzeń|Czytaj|Zestawy oficerów|Poradniki Warpath sojuszu SyndiCate|O sojuszu|Zobacz poradniki',
  vi:'Phát triển|Sĩ quan|Đội hình|Công cụ|Liên minh|Tìm kiếm|Hướng dẫn|Nghiên cứu|Xây dựng|Phát triển quân|Trang bị|Lịch sự kiện|Đọc|Đội hình sĩ quan|Hướng dẫn Warpath từ liên minh SyndiCate|Về liên minh|Xem hướng dẫn',
  ar:'التطوير|الضباط|التشكيلات|الأدوات|التحالف|بحث|الأدلة|الأبحاث|البناء|تطوير القوات|المعدات|تقويم الفعاليات|اقرأ|تشكيلات الضباط|أدلة Warpath من تحالف SyndiCate|عن التحالف|تصفح الأدلة',
  fa:'پیشرفت|افسران|ترکیب‌ها|ابزارها|اتحاد|جستجو|راهنماها|پژوهش|ساخت‌وساز|ارتقای نیروها|تجهیزات|تقویم رویدادها|بخوانید|ترکیب افسران|راهنمای Warpath از اتحاد SyndiCate|درباره اتحاد|مشاهده راهنماها'
};
export function edition(lang) {
  const [development,officers,builds,tools,alliance,search,guides,research,construction,units,parts,events,read,pairs,intro,about,browse] = copy[lang].split('|');
  return {development,officers,builds,tools,alliance,search,guides,research,construction,units,parts,events,read,pairs,intro,about,browse};
}

const captions = {
  ru:'С чего начать и как выбрать следующую ветку.|Порядок улучшений базы и расчёт ресурсов.|Выбор основного состава и сборка юнитов.|От разбора бронзы до подбора комплекта.|Что копить и в какой день тратить.',
  en:'Where to start and which branch to choose next.|Base upgrade order and resource costs.|Choosing a lineup and assembling units.|From dismantling bronze parts to choosing a set.|What to save and when to spend it.',
  de:'Einstieg und Wahl des nächsten Zweigs.|Ausbaureihenfolge und Ressourcenbedarf.|Truppenauswahl und Zusammenbau der Einheiten.|Von Bronzeteilen zum passenden Set.|Was du sparen und wann du es einsetzen solltest.',
  fr:'Par où commencer et quelle branche choisir.|Ordre des améliorations et ressources nécessaires.|Choix des troupes et assemblage des unités.|Du démontage du bronze au choix des pièces.|Quoi économiser et quand le dépenser.',
  pt:'Por onde começar e qual ramo escolher.|Ordem de melhorias e custo em recursos.|Escolha da formação e montagem das unidades.|Da desmontagem do bronze à escolha do conjunto.|O que guardar e quando gastar.',
  pl:'Od czego zacząć i którą gałąź wybrać.|Kolejność rozbudowy i koszt ulepszeń.|Wybór składu i montaż jednostek.|Od demontażu brązu do wyboru zestawu.|Co gromadzić i kiedy wydawać.',
  vi:'Bắt đầu từ đâu và chọn nhánh tiếp theo.|Thứ tự nâng cấp và chi phí tài nguyên.|Chọn đội hình và lắp ráp đơn vị.|Từ tháo linh kiện đồng đến chọn bộ trang bị.|Nên tích trữ gì và sử dụng khi nào.',
  ar:'من أين تبدأ وكيف تختار الفرع التالي.|ترتيب تطوير القاعدة وحساب الموارد.|اختيار التشكيلة وتجميع الوحدات.|من تفكيك البرونز إلى اختيار المجموعة.|ما الذي تدخره ومتى تنفقه.',
  fa:'از کجا شروع کنید و کدام شاخه را برگزینید.|ترتیب ارتقای پایگاه و محاسبه منابع.|انتخاب ترکیب و مونتاژ واحدها.|از جداسازی قطعات برنزی تا انتخاب مجموعه.|چه چیزی ذخیره کنید و چه زمانی خرج کنید.'
};
export const chapterCaptions = lang => captions[lang].split('|');

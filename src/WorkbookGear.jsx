import React from 'react';
import {workbookGearCopy} from './workbookGear';
import {groundGearNames} from './groundWorkbook';
import {airGearNames} from './airWorkbook';
import {navalGearNames} from './navalGear';
import {loadoutName} from './loadoutNames';

export const singleRowCopy = {
 ru: ['Снаряжение на выбор', 'Сравни бонусы предметов с задачей сборки и выбери доступный вариант. В таблице для этой пары одна строка снаряжения.'],
 fr:['Équipement au choix', 'Comparez les bonus des objets au rôle de ce duo et choisissez parmi les objets disponibles. Le tableau indique une seule ligne d’équipement pour ce duo.'],
 de:['Ausrüstungsoptionen', 'Vergleichen Sie die Boni der verfügbaren Gegenstände mit der Aufgabe des Duos. Für dieses Paar enthält die Tabelle eine Zeile mit Ausrüstungsoptionen.'],
 en: ['Gear options', 'Compare item bonuses against the build’s role and choose an available option. The workbook gives this pair one gear row.'],
 vi: ['Lựa chọn trang bị', 'So sánh chỉ số trang bị với vai trò đội hình và chọn món hiện có. Bảng có một hàng trang bị cho cặp này.'],
 "fa":["گزینه های دنده","پاداش های آیتم را با نقش ساخت مقایسه کنید و یک گزینه موجود را انتخاب کنید. کتاب کار به این جفت یک ردیف دنده می دهد."],
  ar: ['خيارات المعدات', 'قارن مزايا المعدات بدور التشكيلة واختر خياراً متاحاً. يخصص الجدول صف معدات واحداً لهذا الثنائي.'],
 pl: ['Opcje wyposażenia', 'Porównaj premie przedmiotów z rolą zestawu i wybierz dostępną opcję. Skoroszyt podaje jeden wiersz wyposażenia dla tej pary.'],
 pt: ['Opções de equipamento', 'Compare os bônus dos itens com a função da formação e escolha uma opção disponível. A planilha traz uma linha de equipamento para esta dupla.'],
};

const airGearNote = {
 ru:'Каждый ряд повторяет вариант из таблицы. Сравни бонусы с задачей сборки и доступным снаряжением. Таблица не назначает предметы конкретным офицерам.',
 fr:'Chaque ligne présente une option du tableau. Comparez les bonus au rôle du duo et à votre équipement. Le tableau ne précise pas quel officier reçoit chaque objet.',
 de:'Jede Zeile zeigt eine Variante aus der Tabelle. Vergleichen Sie die Boni mit der Aufgabe des Duos und Ihrer verfügbaren Ausrüstung. Die Tabelle legt nicht fest, welcher Offizier welchen Gegenstand erhält.',
 en:'Each row shows an option from the workbook. Compare the bonuses with the build’s role and the gear you have. The workbook leaves individual gear assignments open.',
 vi:'Mỗi hàng là một phương án trong bảng. So sánh hiệu ứng với vai trò đội hình và trang bị đang có. Bảng chưa chỉ định món đồ cho từng sĩ quan.',
 "fa":"هر ردیف یک گزینه از کتاب کار را نشان می دهد. پاداش ها را با نقش ساخت و تجهیزاتی که دارید مقایسه کنید. کتاب کار تکالیف چرخ دنده های فردی را باز می گذارد.",
  ar:'يعرض كل صف خياراً من الجدول. قارن المزايا بدور التشكيلة والمعدات المتوفرة لديك. يترك الجدول توزيع المعدات على الضباط مفتوحاً.',
 pl:'Każdy wiersz przedstawia wariant ze skoroszytu. Porównaj premie z rolą zestawu i dostępnym wyposażeniem. Skoroszyt pozostawia przydział przedmiotów oficerom otwarty.',
 pt:'Cada linha mostra uma opção da planilha. Compare os bônus com a função da formação e os itens disponíveis. A planilha deixa em aberto a distribuição dos itens entre os oficiais.',
};

const navalCopy = {
 ru:['Снаряжение по классу корабля','Используй эти предметы как ориентир при сборке данного класса корабля. Сверяй их бонусы со своей задачей в бою.','Если одного из предметов нет, временно используй любое фиолетовое снаряжение. Так можно продолжать пользоваться сборкой до получения нужного предмета.'],
 fr:['Équipement par classe de navire','Utilisez ces objets comme repères pour équiper cette classe de navire. Comparez leurs bonus avec votre rôle au combat.','S’il vous manque un objet, remplacez-le provisoirement par un équipement violet de votre choix. Vous pourrez continuer à utiliser cette configuration en attendant de trouver l’objet prévu.'],
 de:['Ausrüstung nach Schiffsklasse','Orientieren Sie sich bei dieser Schiffsklasse an den gezeigten Gegenständen. Vergleichen Sie deren Boni mit Ihrer Aufgabe im Kampf.','Falls ein Gegenstand fehlt, nehmen Sie vorübergehend einen beliebigen violetten Ausrüstungsgegenstand. So können Sie den Build nutzen, bis Sie den vorgesehenen Gegenstand erhalten.'],
 en:['Gear by ship class','Use these items as the gear plan for this ship class. Compare their bonuses with your role in battle.','If an item is missing, temporarily use any purple gear. This lets you keep using the build while obtaining the intended item.'],
 vi:['Trang bị theo loại tàu','Dùng các món này làm định hướng trang bị cho loại tàu này. So sánh hiệu ứng với nhiệm vụ trong trận.','Nếu thiếu một món, tạm dùng bất kỳ trang bị tím nào. Bạn có thể tiếp tục dùng đội hình trong lúc tìm món cần thiết.'],
 "fa":["کلاس دنده با کشتی","از این موارد به عنوان طرح دنده برای این کلاس کشتی استفاده کنید. پاداش های آنها را با نقش خود در نبرد مقایسه کنید.","اگر موردی گم شده است، به طور موقت از هر دنده بنفش استفاده کنید. این به شما امکان می دهد در حین بدست آوردن آیتم مورد نظر، از بیلد استفاده کنید."],
  ar:['المعدات حسب فئة السفينة','استخدم هذه العناصر كخطة معدات لهذه الفئة من السفن. قارن مزاياها بدورك في المعركة.','إذا كان أحد العناصر غير متوفر، استخدم مؤقتاً أي معدات بنفسجية. يتيح ذلك مواصلة استخدام التشكيلة حتى الحصول على العنصر المطلوب.'],
 pl:['Wyposażenie według klasy okrętu','Traktuj te przedmioty jako plan wyposażenia tej klasy okrętu. Porównaj ich premie ze swoją rolą w bitwie.','Jeśli brakuje przedmiotu, tymczasowo użyj dowolnego fioletowego wyposażenia. Pozwala to korzystać z zestawu podczas zdobywania docelowego przedmiotu.'],
 pt:['Equipamento por classe de navio','Use estes itens como plano de equipamento para esta classe de navio. Compare os bônus com sua função na batalha.','Se faltar um item, use temporariamente qualquer equipamento roxo. Assim você pode continuar usando a formação enquanto obtém o item desejado.'],
};

function GearItems({items,lang}) {
 return <ul>{items.map(item=>{
  const name=navalGearNames[item] ?? airGearNames[item] ?? groundGearNames[item];
  return <li key={item}>
   <img src={`${import.meta.env.BASE_URL}guides/officers/gear/workbook/${item}.png`} alt="" width="64" height="64" loading="lazy"/>
   <span><bdi>{name?loadoutName(name,lang):workbookGearCopy[lang].items[item]}</bdi></span>
  </li>;
 })}</ul>;
}

export default function WorkbookGear({gear,lang}){
 const t=workbookGearCopy[lang];
 const [optionsLabel,optionsNote]=singleRowCopy[lang];
 if (gear.naval) {
  const [heading,note,fallback]=navalCopy[lang];
  return <section className="workbook-gear" aria-label={heading}>
   <h4>{heading}</h4>
   <div className="workbook-gear-stages"><div className="workbook-gear-stage"><GearItems items={gear.rows[0]} lang={lang}/></div></div>
   <p>{note}</p>{gear.purpleFallback&&<p>{fallback}</p>}<small>{t.credit}</small>
  </section>;
 }
 if (gear.rows) return <section className="workbook-gear" aria-label={optionsLabel}>
  <h4>{optionsLabel}</h4>
  <div className="workbook-gear-stages">{gear.rows.map(items=><div className="workbook-gear-stage" key={items.join('+')}>
   <GearItems items={items} lang={lang}/>
  </div>)}</div>
  <p>{airGearNote[lang]}</p><small>{t.credit}</small>
 </section>;
 const stages=gear.options?.length ? ['options'] : ['purple','target','alternatives'];
 return <section className="workbook-gear" aria-label={t.heading}>
  <h4>{gear.options?.length?optionsLabel:t.heading}</h4>
  <div className="workbook-gear-stages">{stages.filter(stage=>gear[stage].length).map(stage=><div className={`workbook-gear-stage workbook-gear-${stage}`} key={stage}>
   {stage!=='options'&&<h5>{t[stage]}</h5>}
   <GearItems items={gear[stage]} lang={lang}/>
  </div>)}</div>
  <p>{gear.options?.length?optionsNote:t.note}</p><p>{t.choice}</p><small>{t.credit}</small>
 </section>;
}

// Zanonimizowany fragment prawdziwej strony Instalacje (fabryka robotów 15→16 w budowie, 55.327): bez nazw gracza/planet i ID konta.
// Gra sama podaje w szczegółach poziom po budowie (data-value=17, tekst „Poziom 15”); kafelek ma data-status="active" i .targetlevel=16.
export const RES = '<span id="resources_metal" data-raw="20840000"></span><span id="resources_crystal" data-raw="550000"></span><span id="resources_deuterium" data-raw="620000"></span>';
const li = (k, v) => '<li class="resource ' + k + ' icon insufficient" data-value="' + v + '"> ' + v + ' </li>';
export const tile = (building) => '<ul id="producers"><li class="technology roboticsFactory hasDetails" data-technology="14" data-status="' + (building ? 'active' : 'on') + '"' + (building ? ' data-progress="0" data-total="74"' : '') + '><span class="icon sprite sprite_medium medium roboticsFactory">'
  + (building ? '<span class="targetlevel" data-value="16"> 16 </span><time class="countdown buildingCountdown" datetime="PT1M14S">1min. 14sek.</time>' : '') + '<span class="level" data-value="15"><span class="stockAmount">15</span></span></span></li></ul>';
export const queue = '<div id="productionboxbuildingcomponent"><table class="construction active"><tbody><tr><th>Fabryka robotów</th></tr><tr class="data"><td class="desc ausbau">Ulepsz do <span class="level">Poziom 16</span></td></tr></tbody></table></div>';
// building=true: szczegóły z grą po zleceniu 16 (do poziomu 17); false: bez budowy (do poziomu 16, koszty o połowę mniejsze)
export const page = (building) => RES + (building ? queue : '') + tile(building)
  + '<div id="technologydetails_wrapper" style="position:relative;width:420px;height:300px;overflow:hidden"><div id="technologydetails" data-technology-id="14"><div class="sprite sprite_large building roboticsFactory" style="float:left;width:180px;height:140px;background:#1a2433"></div><div class="information"><span class="level" data-value="' + (building ? 17 : 16) + '"> Poziom 15 </span>'
  + '<ul class="narrow"><li class="build_duration"><strong>Długość produkcji:</strong> <time class="value tooltip" datetime="PT2M29S">2min. 29sek. </time></li></ul>'
  + '<div class="costs"><ul>' + (building ? li('metal', 26214400) + li('crystal', 7864320) + li('deuterium', 13107200) : li('metal', 13107200) + li('crystal', 3932160) + li('deuterium', 6553600)) + '</ul></div></div></div></div>';

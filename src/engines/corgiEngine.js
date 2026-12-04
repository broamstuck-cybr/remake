/* ============================================================
   TEENSCHOOLS — linh vật pixel
   Corgi 32×28 vẽ từ lưới ký tự, port từ chú chó pixel trong
   locketgold-vn.vercel.app (cùng bộ khung: đi, chạy, ngồi, ngửi,
   hắt hơi, gãi tai, vươn vai, cúi chào, ngủ, lăn, nhảy).
   Không thư viện, không ảnh, chạy trên một canvas phủ toàn trang.
   ============================================================ */


  var PAL = {
  O: '#2b150c', D: '#632b15', R: '#a44c1b', C: '#d67425', G: '#f4a23a',
  H: '#fcd268', S: '#e2d2ad', W: '#fff8e3', E: '#170e19', L: '#ffffff',
  P: '#f48fb1', B: '#1d4ed8', N: '#3b82f6', Y: '#fde047', K: '#be123c',
  M: '#f43f5e', Q: '#fda4af', T: '#38bdf8', U: '#bae6fd', A: '#fb923c',
  F: '#fbbf24', I: '#fef08a'
};

  var FRAMES = {
  trot0: ["................................", "................................", "................OO.....OO.......", "...............OHGO...OHGO......", "...............OGWGO.OGPGO......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "..............OGGGPEEEGGEEOO....", "....OOO.......OCGGGWWWWWWEEO....", "...OWWHO......OCGWWWWWWWWWWOO...", "..OWWWGHO......OCWWWWWWWWWWO....", "..OWGHGGRO.....OOBBNNNNYYBBO....", "...ORGGGHOOOOOOHHHHHBNYYNBBBO...", "....ORGGGGGGGGGGGGGGGBNNWWWWWO..", ".....ORGGGGGGGGGGGGGGWWWWWWWWWO.", "......ORCCCCCCCCGGGGGGWWWWWWWWO.", "......ORCCCCCCCCCCGGGGWWWWWWWSO.", ".......ORRRRRCCCCCCCSSWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", ".......ORCO.ODDO..ODDO.OGGO.....", "......OCCO..ODDO..ODDO..OGCO....", ".....OWWWO..OSSO..OSSO..OWWWO...", ".....OOOO...OOOO..OOOO...OOOO...", "................................", "................................", "................................"],
  trot1: ["................................", "................OO.....OO.......", "...............OHGO...OHGO......", "...............OGWGO.OGPGO......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "..............OGGGPEEEGGEEOO....", "...OOO........OCGGGWWWWWWEEO....", "..OWWHO.......OCGWWWWWWWWWWOO...", "..OWWWHO.......OCWWWWWWWWWWO....", "..OWGHGRO......OOBBNNNNYYBBO....", "...ORGGGHOOOOOOHHHHBNYYNNBBBO...", "....ORGGGGGGGGGGGGGBNYNWWWWWO...", ".....ORGGGGGGGGGGGGGGWWWWWWWWWO.", "......ORCCCCCCCCGGGGGGWWWWWWWWO.", "......ORCCCCCCCCCCGGGGWWWWWWWSO.", ".......ORRRRRCCCCCCCSSWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", "........ORCO.ODDO..ODDO.OGGO....", "........OCCO.OSSO..OSSO.OGCO....", "........OWWO.OOOO..OOOO.OWWO....", "........OOOO............OOOO....", "................................", "................................", "................................", "................................"],
  trot2: ["................................", "................................", "...............OO.....OO........", "..............OHGO...OHGO.......", "..............OGWGO.OGPGO.......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "..............OGGGPEEEGGEEOO....", ".....OOO......OCGGGWWWWWWEEO....", "....OWWHO.....OCGWWWWWWWWWWOO...", "...OWWWGHO.....OCWWWWWWWWWWO....", "...OWGHGGRO....OOBBNNNNYYBBO....", "....ORGGHOOOOOOHHHHHBNYYNBBBO...", "....ORGGGGGGGGGGGGGGGBNNWWWWWO..", ".....ORGGGGGGGGGGGGGGWWWWWWWWWO.", "......ORCCCCCCCCGGGGGGWWWWWWWWO.", "......ORCCCCCCCCCCGGGGWWWWWWWSO.", ".......ORRRRRCCCCCCCSSWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", ".......ODDO.ORCO..OGGO.ODDO.....", "......ODDO..OCCO..OGCO..ODDO....", "......OSSO..OWWWO.OWWWO..OSSO...", "......OOOO..OOOO..OOOO...OOOO...", "................................", "................................", "................................"],
  trot3: ["................................", "................OO.....OO.......", "...............OHGO...OHGO......", "...............OGWGO.OGPGO......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "..............OGGGPEEEGGEEOO....", "....OOO.......OCGGGWWWWWWEEO....", "...OWWHO......OCGWWWWWWWWWWOO...", "..OWWWGHO......OCWWWWWWWWWWO....", "..OWGHGGRO.....OOBBNNNNYYBBO....", "...ORGGGHOOOOOOHHHHHBNYYNBBBO...", "....ORGGGGGGGGGGGGGGGBNNWWWWWO..", ".....ORGGGGGGGGGGGGGGWWWWWWWWWO.", "......ORCCCCCCCCGGGGGGWWWWWWWWO.", "......ORCCCCCCCCCCGGGGWWWWWWWSO.", ".......ORRRRRCCCCCCCSSWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", ".........ODDO.ORCOOGGO.ODDO.....", ".........OSSO.OCCOOGCO.OSSO.....", ".........OOOO.OWWOOWWO.OOOO.....", "..............OOOOOOOO..........", "................................", "................................", "................................", "................................"],
  run0: ["................................", ".................OO.....OO......", "................OHGO...OHGO.....", "...............OGWGO..OGPGO.....", "...............OGPWOOOOHGGO.....", "...............OHHHHHHHHHGGO....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "..OOOO........OGGGPEEEGGEEOO....", ".OWWWHO.......OCGGGWWWWWWEEO....", ".OWWWGHO......OCGWWWWWWWWWWOO...", "..OWGHGRO......OCWWWWWWWWWWO....", "...ORGGGHOOOOOOBBNNNNYYBBBO.....", "....ORHHHHHHHHHHBNYYNNWWWWWO....", ".....ORGGGGGGGGGGGBNNWWWWWWWO...", "......ORCCCCCCCCGGGGGWWWWWWWWO..", ".......ORRRRRCCCCCCCSWWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", ".....ORCCO.ODDO.......OGGCO.OSSO", "....OWWWO.OSSO.........OWWWOOWWO", "....OOOO..OOOO..........OOOOOOOO", "................................", "................................", "................................", "................................", "................................", "................................", "................................"],
  run1: ["................................", "................................", "................OO.....OO.......", "...............OHGO...OHGO......", "...............OGWGO.OGPGO......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "...OOOO.......OGGGPEEEGGEEOO....", "..OWWWHO......OCGGGWWWWWWEEO....", "..OWGHGRO.....OCGWWWWWWWWWWOO...", "...ORGGGHO.....OCWWWWWWWWWWO....", "....ORGGGHOOOOOBBNNNNYYBBBO.....", ".....ORHHHHHHHHHHBNYYNWWWWWO....", ".....ORGGGGGGGGGGGGBNWWWWWWWO...", "......ORCCCCCCCCGGGGGWWWWWWWWO..", ".......ORRRRRCCCCCCCSWWWWWWWSSO.", "........OORRRDDDDDDDDSSSSSSSOO..", "..........ODDOORCO..OGGOODDO....", ".........OSSO.OCCO..OGCO.OSSO...", ".........OOOO.OWWO..OWWO.OOOO...", "..............OOOO..OOOO........", "................................", "................................", "................................", "................................", "................................"],
  sit0: ["................................", "...............OO.....OO........", "..............OHGO...OHGO.......", "..............OGWGO.OGPGO.......", "..............OGPWOOOHGGO.......", "..............OHHHHHHHHGGO......", ".............OHGGGGWGGGWGO......", ".............OGGGGLEEGGLEGO.....", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".............OCGWWWWWWWWWWOO....", "..............OCWWWWWWWWWWO.....", "..............OOBBNNNNYYBBO.....", "............OOOHHHBNYYNNBBBO....", "...........OHGGGGGGGBNNWWWWWO...", "....OOO...OHGGGGGGGGWWWWWWWWWO..", "...OWWHO.OHGGGGGGGGGWWWWWWWWWO..", "..OWWWGHOOGGGGGGGGGWWWWWWWWWWSO.", "..OWGHGGROCCCCCCCCGWWWWWWWWWWSSO", "...ORGGGGCCCCCCCCCCSWWWWWWWWWSSO", "....ORRRRRCCCCCCCCCSSSWWWWWWSSOO", ".....OORRRRRRDDDDDDSSSOOWWWOSSO.", ".......OORRRRRRDDDDSSOOOWWWOO...", "........OWWWOOOOOOOOO..OOOOO....", "........OOOOO...................", "................................", "................................", "................................"],
  sit1: ["................................", "...............OO.....OO........", "..............OHGO...OHGO.......", "..............OGWGO.OGPGO.......", "..............OGPWOOOHGGO.......", "..............OHHHHHHHHGGO......", ".............OHGGGGWGGGWGO......", ".............OGGGGLEEGGLEGO.....", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".............OCGWWWWWWWWWWOO....", "..............OCWWWWWWWWWWO.....", "..............OOBBNNNNYYBBO.....", "............OOOHHHBNYYNNBBBO....", "...OOO.....OHGGGGGGGBNNWWWWWO...", "..OWWHO...OHGGGGGGGGWWWWWWWWWO..", ".OWWWGHO.OHGGGGGGGGGWWWWWWWWWO..", "..OWGHGROOGGGGGGGGGWWWWWWWWWWSO.", "...ORGGGGOCCCCCCCCGWWWWWWWWWWSSO", "....ORGGGCCCCCCCCCCSWWWWWWWWWSSO", ".....ORRRRCCCCCCCCCSSSWWWWWWSSOO", ".....OORRRRRRDDDDDDSSSOOWWWOSSO.", ".......OORRRRRRDDDDSSOOOWWWOO...", "........OWWWOOOOOOOOO..OOOOO....", "........OOOOO...................", "................................", "................................", "................................"],
  sitBlink: ["................................", "...............OO.....OO........", "..............OHGO...OHGO.......", "..............OGWGO.OGPGO.......", "..............OGPWOOOHGGO.......", "..............OHHHHHHHHGGO......", ".............OHGGGGWGGGWGO......", ".............OGGGGGGGGGGGGO.....", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".............OCGWWWWWWWWWWOO....", "..............OCWWWWWWWWWWO.....", "..............OOBBNNNNYYBBO.....", "............OOOHHHBNYYNNBBBO....", "...........OHGGGGGGGBNNWWWWWO...", "....OOO...OHGGGGGGGGWWWWWWWWWO..", "...OWWHO.OHGGGGGGGGGWWWWWWWWWO..", "..OWWWGHOOGGGGGGGGGWWWWWWWWWWSO.", "..OWGHGGROCCCCCCCCGWWWWWWWWWWSSO", "...ORGGGGCCCCCCCCCCSWWWWWWWWWSSO", "....ORRRRRCCCCCCCCCSSSWWWWWWSSOO", ".....OORRRRRRDDDDDDSSSOOWWWOSSO.", ".......OORRRRRRDDDDSSOOOWWWOO...", "........OWWWOOOOOOOOO..OOOOO....", "........OOOOO...................", "................................", "................................", "................................"],
  sitTilt: ["..............OO................", ".............OHGO......OO.......", ".............OGWGO....OHGO......", ".............OGPWOO..OGPGO......", "..............OHHHHOOOHGGO......", ".............OHHHHHHHHGGO.......", ".............OHGGGWGGGGWGO......", ".............OGGGLEEGGLGGO......", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".............OCGWWWWWWWWWWOO....", "..............OCWWWWWWWWWWO.....", "..............OOBBNNNNYYBBO.....", "............OOOHHHBNYYNNBBBO....", "...OOO.....OHGGGGGGGBNNWWWWWO...", "..OWWHO...OHGGGGGGGGWWWWWWWWWO..", ".OWWWGHO.OHGGGGGGGGGWWWWWWWWWO..", "..OWGHGROOGGGGGGGGGWWWWWWWWWWSO.", "...ORGGGGOCCCCCCCCGWWWWWWWWWWSSO", "....ORGGGCCCCCCCCCCSWWWWWWWWWSSO", ".....ORRRRCCCCCCCCCSSSWWWWWWSSOO", ".....OORRRRRRDDDDDDSSSOOWWWOSSO.", ".......OORRRRRRDDDDSSOOOWWWOO...", "........OWWWOOOOOOOOO..OOOOO....", "........OOOOO...................", "................................", "................................", "................................"],
  sitEar: ["...............OO......OO.......", "..............OHGO....OHGO......", "..............OGWGO...OGPGO.....", "..............OGPWOOOOHGGO......", "..............OHHHHHHHHHGGO.....", ".............OHGGGGWGGGWGO......", ".............OGGGGLEEGGLEGO.....", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".............OCGWWWWWWWWWWOO....", "..............OCWWWWWWWWWWO.....", "..............OOBBNNNNYYBBO.....", "............OOOHHHBNYYNNBBBO....", "...........OHGGGGGGGBNNWWWWWO...", "...OOO....OHGGGGGGGGWWWWWWWWWO..", "..OWWHO..OHGGGGGGGGGWWWWWWWWWO..", "..OWWWHO.OGGGGGGGGGWWWWWWWWWWSO.", "..OWGHGROOCCCCCCCCGWWWWWWWWWWSSO", "...ORGGGGCCCCCCCCCCSWWWWWWWWWSSO", "....ORRRRRCCCCCCCCCSSSWWWWWWSSOO", ".....OORRRRRRDDDDDDSSSOOWWWOSSO.", ".......OORRRRRRDDDDSSOOOWWWOO...", "........OWWWOOOOOOOOO..OOOOO....", "........OOOOO...................", "................................", "................................", "................................", "................................"],
  sniff0: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "....OOO.........................", "...OWWHO...........OO.....OO....", "..OWWWGHO.........OHGO...OHGO...", "..OWGHGGRO........OGWGO.OGPGO...", "...ORGGGHOOOOOOOO.OGPWOOOHGGO...", "....ORHHHHHHHHHHHOOHHHHHHHGGO...", ".....ORGGGGGGGGGGOBGGGGWGGGWGO..", "......ORGGGGGGGGGBNGGGLEEGGLEGO.", "......ORCCCCCCCCGBNYGGPEEEGGEEOO", "......ORCCCCCCCCCBNNYGWWWWWWEEOO", ".......ORRRRRCCCCBBNWWWWWWWWWWOO", "........OORRRDDDDDDWWWWWWWWWWOO.", "........ORCO.ODDO..OOOWWWWWOO...", ".......OCCO..ODDO..OGGOOOOO.....", ".......OCCO..ODDO..OGCO.OSSO....", ".......OWWWO.OSSO..OWWWOOWWO....", ".......OOOO..OOOO..OOOOOOOO.....", "................................", "................................", "................................", "................................"],
  sniff1: ["................................", "................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO.........................", "..OWWWHO...........OO.....OO....", "..OWGHGRO.........OHGO...OHGO...", "...ORGGGHO........OGWGO.OGPGO...", "....ORGGHOOOOOOOO.OGPWOOOHGGO...", ".....ORHHHHHHHHHHOOHHHHHHHGGO...", ".....ORGGGGGGGGGGOBGGGGWGGGWGO..", "......ORGGGGGGGGGBNGGGLEEGGLEGO.", "......ORCCCCCCCCGBNYGGPEEEGGEEOO", "......ORCCCCCCCCCBNNYGWWWWWWEEO.", ".......ORRRRRCCCCBBNWWWWWWWWWWOO", "........OORRRDDDDDDWWWWWWWWWWOO.", "........ORCO.ODDO..OOOWWWWWOO...", ".......OCCO..ODDO..OGGOOOOO.....", ".......OCCO..ODDO..OGCO.OSSO....", ".......OWWWO.OSSO..OWWWOOWWO....", ".......OOOO..OOOO..OOOOOOOO.....", "................................", "................................", "................................", "................................"],
  sneeze0: ["................................", "................................", "..............OO.....OO.........", ".............OHGO...OHGO........", ".............OGWGO.OGPGO........", "..............OGPWOOOHGGO.......", "..............OHHHHHHHHGGO......", ".............OHGGGGWGGGWGO......", ".............OGGGGOOGGGOOGO.....", "....OOO......OGGGPOGGGGGGEEO....", "...OWWHO.....OCGGGWWWWWWPPWO....", "..OWWWGHO....OCGWWWWWWWWWWOO....", "..OWGHGGRO....OCWWWWWWWWWWO.....", "...ORGGGHOOOOOOBBNNNNYYBBO......", "....ORHHHHHHHHHHBNYYNNBBBO......", ".....ORGGGGGGGGGGBNNWWWWWO......", ".....ORGGGGGGGGGGGWWWWWWWWWO....", "......ORCCCCCCCCGGGWWWWWWWWO....", "......ORCCCCCCCCCCGGWWWWWWWSO...", ".......ORRRRRCCCCCCCSWWWWWWSSO..", "........OORRRDDDDDDDDSSSSSSSOO..", ".......ORCO.ODDO..ODDO.OGGO.....", "......OCCO..ODDO..ODDO..OGCO....", ".....OWWWO..OSSO..OSSO..OWWWO...", ".....OOOO...OOOO..OOOO...OOOO...", "................................", "................................", "................................"],
  sneeze1: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO..........OOO....OOO.....", ".OWWWGHO........OHGGO..OHGGO....", "..OWGHGRO.......OGPWGOOGPWGO....", "...ORGGGHO......OHHHHHHHHHGGO...", "....ORGGGHOOOOOOOHGGGGWGGGWGO...", "....ORHHHHHHHHHHOGGGGOOGGGOOGO..", ".....ORGGGGGGGGGGOGGGPEEEGGEEOO.", "......ORCCCCCCCCGBNNGWWWWWWPPWOO", "......ORCCCCCCCCBNNYGWWWWWWWWOO.", ".......ORRRRRCCCCBBNWWWWWWWWWWO.", "........OORRRDDDDDDDWWWWWWWWWSO.", "........ORCO.ODDO..OSSSSSSSSOO..", ".......OCCO..ODDO..OGGO..ODDO...", ".......OCCO..ODDO..OGCO..ODDO...", "......OWWWO..OSSO..OWWWO.OSSO...", "......OWWWO..OSSO..OWWWO.OSSO...", "......OOOO...OOOO..OOOO..OOOO...", "................................", "................................", "................................"],
  stalk0: ["................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO.........................", ".OWWWGHO..........OO.....OO.....", "..OWGHGRO........OHGO...OHGO....", "...ORGGGHO.......OGWGO.OGPGO....", "....ORHHHHHOOOOO.OGPWOOOHGGO....", ".....ORHHHHHHHHHOOHHHHHHHHGGO...", "......ORGGGGGGGGGOBGGGGWGGGWGO..", "......ORCCCCCCCCGBNGGGLEEGGLEGO.", ".......ORCCCCCCCCBNYGGPEEEGGEEOO", ".......ORRRRRCCCCBNNYGWWWWWWEEO.", "........OORRRDDDDBBNWWWWWWWWWWOO", "........ORCO.ODDO..OCWWWWWWWWWO.", ".......OCCO..ODDO..OOBBNNYYWWWO.", ".......OCCO..ODDO...OOOGGGGWWOO.", "......OCCO...ODDO....OGGGGGGGWWO", "......OWWWO..OSSO....OCCCCWWWWWO", "......OWWWO..OSSO.....OOOOWWWWWO", "......OOOO...OOOO........OWWWWWO", ".........................OOOOOOO", "................................", "................................", "................................"],
  stalk1: ["................................", "................................", "................................", "................................", "..OOO...........................", ".OWWHO..........................", ".OWWWGHO..........OO.....OO.....", "..OWGHGRO........OHGO...OHGO....", "...ORGGGHO.......OGWGO.OGPGO....", "....ORGGGGHOOOOO.OGPWOOOHGGO....", ".....ORHHHHHHHHHOOHHHHHHHHGGO...", "......ORGGGGGGGGGOBGGGGWGGGWGO..", "......ORCCCCCCCCGBNGGGLEEGGLEGO.", ".......ORCCCCCCCCBNYGGPEEEGGEEOO", ".......ORRRRRCCCCBNNYGWWWWWWEEO.", "........OORRRDDDDBBNWWWWWWWWWWOO", "........ORCO.ODDO..OCWWWWWWWWWO.", ".......OCCO..ODDO..OOBBNNYYWWWO.", ".......OCCO..ODDO...OOOGGGGWWOO.", "......OCCO...ODDO....OGGGGGGGWWO", "......OWWWO..OSSO....OCCCCWWWWWO", "......OWWWO..OSSO.....OOOOWWWWWO", "......OOOO...OOOO........OWWWWWO", ".........................OOOOOOO", "................................", "................................", "................................", "................................"],
  pounce0: ["................................", ".................OO.....OO......", "................OHGO...OHGO.....", "................OGWGO.OGPGO.....", "................OGPWOOOHGGO.....", "................OHHHHHHHHGGO....", "...............OHGGGGWGGGWGO....", "...............OGGGGLEEGGLEGO...", "...............OGGGPEEEGGEEOO...", "...............OCGGGWWWWWWEEO...", "....OOO........OCGWWWWWWPPWWOO..", "...OWWHO........OCWWWWWWWWWWO...", "..OWWWGHO.......OOBBNNNNYYBBO...", "..OWGHGGRO....OOOHHHBNYYNNBBBO..", "...ORGGGHO..OOHGGGGGGGBNNWWWWWO.", "....ORGGGGHOHGGGGGGGGWWWWWWWWWWO", ".....ORGGGGGGGGGGGGGWWWWWWOOOWWO", "......ORCCCCCCCCGGGGWWWWWO..OOOO", "......ORCCCCCCCCCCGWWWWWWO......", ".......ORRRRRCCCCCCSSWWWWO......", ".......OORRRRRDDDDDDSSSSOO......", "......ORCCO.OODDDDDDSSOO........", ".....OCCO....ODDO.OSSO..........", "....OWWWO....OSSO.OWWWO.........", "....OOOO.....OOOO.OOOO..........", "................................", "................................", "................................"],
  pounce1: [".................OO.....OO......", "................OHGO...OHGO.....", "................OGWGO.OGPGO.....", "................OGPWOOOHGGO.....", "................OHHHHHHHHGGO....", "...............OHGGGGWGGGWGO....", "...............OGGGGLEEGGLEGO...", "...............OGGGPEEEGGEEOO...", "...............OCGGGWWWWWWEEO...", "...OOO.........OCGWWWWWWPPWWOO..", "..OWWHO.........OCWWWWWWWWWWO...", ".OWWWGHO........OOBBNNNNYYBBO...", "..OWGHGRO.....OOOHHHBNYYNNBBBO..", "...ORGGGHO..OOHGGGGGGGBNNWWWWWO.", "....ORGGGGHOHGGGGGGGGWWWWWWWWWWO", ".....ORGGGGGGGGGGGGGWWWWWWOOOWWO", "......ORCCCCCCCCGGGGWWWWWO..OOOO", "......ORCCCCCCCCCCGWWWWWWO......", ".......ORRRRRCCCCCCSSWWWWO......", ".......OORRRRRDDDDDDSSSSOO......", "......ORCCO.OODDDDDDSSOO........", ".....OCCO....ODDO.OSSO..........", "....OWWWO....OSSO.OWWWO.........", "....OOOO.....OOOO.OOOO..........", "................................", "................................", "................................", "................................"],
  bellyRoll0: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "........OOOO......OOOO..........", ".......OWWWO.....OWWWO..........", ".......OSSOO.OOOO.OSSOO..OOOO...", "........ODDOOWWWWOODDO..OWWWPO..", "...OOO..OSSSSSSSSSSSSO.OWWWWWEEO", "..OWWHOOWWWWWWWWWWWWWOBNWWWWWWOO", "..OWWWGOWWWWWWWWWWWWWBNYGGGGGOO.", "...ORGGOWWWWWWWWWWWWBBNGGOOGGO..", "....ORGCCCCCCCCCCCCCGGGGGGGGGO..", ".....ORRRRRCCCCCCCCCCGGGGHGGO...", "......OORRRRRRRRDDDDDDHHHHGGO...", "........OOOOOOOORRRRRROOHGGO....", "................OOOOOOOOOOO.....", "................................", "................................", "................................", "................................"],
  bellyRoll1: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", ".........OOOO....OOOO...........", "........OWWWO...OWWWO...........", ".......OOSSOO..OOSSOO....OOOO...", "....OOO.ODDOOOOODDOOO...OWWWPO..", "...OWWHOOSSSSSSSSSSSSO.OWWWWWEEO", "..OWWWGOWWWWWWWWWWWWWOBNWWWWWWOO", "...ORGGOWWWWWWWWWWWWWBNYGGGGGOO.", "....ORGOWWWWWWWWWWWWBBNGGOOGGO..", ".....ORCCCCCCCCCCCCCGGGGGGGGGO..", "......ORRRRRRCCCCCCCCGGGGHGGO...", ".......OORRRRRRRRDDDDDHHHHGGO...", ".........OOOOOOOORRRRROOHGGO....", ".................OOOOOOOOOO.....", "................................", "................................", "................................"],
  bellyRoll2: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "...........OOOO......OOOO.......", "..........OWWWO.....OWWWO.......", "......OOOO.OSSOO...OOSSO.OOOO...", ".....OWWWOODDOOOOOOODDO.OWWWPO..", "..OOO.OSSSSSSSSSSSSSSOOOWWWWWEEO", ".OWWHOOWWWWWWWWWWWWWWOBNWWWWWWOO", ".OWGHROWWWWWWWWWWWWWWBNYGGGGGOO.", "..ORGGOWWWWWWWWWWWWWBBNGGOOGGO..", "...ORGGCCCCCCCCCCCCCGGGGGGGGGO..", "....ORRRRRRCCCCCCCCCCGGGGHGGO...", ".....OORRRRRRRRRDDDDDDHHHHGGO...", ".......OOOOOOOOORRRRRROOHGGO....", "................OOOOOOOOOOO.....", "................................", "................................", "................................", "................................"],
  scratchEar0: ["................................", "..............OO................", ".............OHGO.......OO......", ".............OGWGO.....OHGO.....", ".............OGPWOO...OGPGO.....", "..............OHHHHOOOOHGGO.....", ".............OHHHHHHHHHGGO......", ".............OHGGGWGGGGWGO......", ".............OGGGLEEGGOOGO......", "..........OOOOGGGPEEEGGEEOO.....", ".........OWWWOCGGGWWWWWWEEO.....", ".........OSSWOCGWWWWWWWWWWOO....", "..........OODDOCWWWWWWWWWWO.....", "...........OOOBBNNNNYYBBBBO.....", "...OOO.....OHHHHBNYYNNWWWWWO....", "..OWWHO...OHGGGGGGGBNNWWWWWWO...", "..OWWWGHOOHGGGGGGGGWWWWWWWWWWO..", "..OWGHGGROGGGGGGGGGWWWWWWWWWWSO.", "...ORGGGGCCCCCCCCCGWWWWWWWWWWSSO", "....ORRRRRCCCCCCCCCSWWWWWWWWWSSO", ".....OORRRRRDDDDDDDSSSWWWWWSSOO.", ".......OORRRRRDDDDSSSOOWWWOSSO..", ".........OOOOOOOOOO..OOWWWOO....", "......................OOOOO.....", "................................", "................................", "................................", "................................"],
  scratchEar1: ["................................", "..............OO................", ".............OHGO.......OO......", ".............OGWGO.....OHGO.....", ".............OGPWOO...OGPGO.....", "..............OHHHHOOOOHGGO.....", ".............OHHHHHHHHHGGO......", ".............OHGGGWGGGGWGO......", ".............OGGGLEEGGOOGO......", ".............OGGGPEEEGGEEOO.....", ".............OCGGGWWWWWWEEO.....", ".........OOOOOCGWWWWWWWWWWOO....", "........OWWWWOOCWWWWWWWWWWO.....", "........OSSO.OOBBNNNNYYBBBO.....", "...OOO...ODDOHHHBNYYNNWWWWWO....", "..OWWHO..OOHGGGGGGGBNNWWWWWWO...", "..OWWWGHOOHGGGGGGGGWWWWWWWWWWO..", "..OWGHGGROGGGGGGGGGWWWWWWWWWWSO.", "...ORGGGGCCCCCCCCCGWWWWWWWWWWSSO", "....ORRRRRCCCCCCCCCSWWWWWWWWWSSO", ".....OORRRRRDDDDDDDSSSWWWWWSSOO.", ".......OORRRRRDDDDSSSOOWWWOSSO..", ".........OOOOOOOOOO..OOWWWOO....", "......................OOOOO.....", "................................", "................................", "................................", "................................"],
  yawnStretch0: ["................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO.........................", ".OWWWGHO.........OO.....OO......", "..OWGHGRO.......OHGO...OHGO.....", "...ORGGGHO......OGWGO.OGPGO.....", "....ORHHHHHOOOO.OGPWOOOHGGO.....", ".....ORHHHHHHHHHOHHHHHHHHGGO....", "......ORGGGGGGGGGOBGGGGWGGGWGO..", "......ORCCCCCCCCGBNGGGOOGGGOOGO.", ".......ORCCCCCCCCBNYGGPGGGGGGEEO", ".......ORRRRRCCCCBNNYGWWWWPMMPOO", "........OORRRDDDDBBNWWWWWWPMMWO.", "........ORCO.ODDO..OCWWWWWWWWWOO", ".......OCCO..ODDO..OOBBNNYYWWOO.", ".......OCCO..ODDO...OOOGGGGWWOO.", "......OCCO...ODDO....OGGGGGGGWWO", "......OWWWO..OSSO....OCCCCWWWWWO", "......OWWWO..OSSO.....OOOOWWWWWO", "......OOOO...OOOO........OWWWWWO", ".........................OOOOOOO", "................................", "................................", "................................"],
  yawnStretch1: ["................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO.........................", ".OWWWGHO.........OO.....OO......", "..OWGHGRO.......OHGO...OHGO.....", "...ORGGGHO......OGWGO.OGPGO.....", "....ORHHHHHOOOO.OGPWOOOHGGO.....", ".....ORHHHHHHHHHOHHHHHHHHGGO....", "......ORGGGGGGGGGOBGGGGWGGGWGO..", "......ORCCCCCCCCGBNGGGLEEGGLEGO.", ".......ORCCCCCCCCBNYGGPEEEGGEEOO", ".......ORRRRRCCCCBNNYGWWWWWPPEO.", "........OORRRDDDDBBNWWWWWWWWWWOO", "........ORCO.ODDO..OCWWWWWWWWWO.", ".......OCCO..ODDO..OOBBNNYYWWWO.", ".......OCCO..ODDO...OOOGGGGWWOO.", "......OCCO...ODDO....OGGGGGGGWWO", "......OWWWO..OSSO....OCCCCWWWWWO", "......OWWWO..OSSO.....OOOOWWWWWO", "......OOOO...OOOO........OWWWWWO", ".........................OOOOOOO", "................................", "................................", "................................"],
  bow: ["................................", "................................", "................................", "................................", "................................", "...OOO..........................", "..OWWHO.........................", ".OWWWGHO.........OO.....OO......", "..OWGHGRO.......OHGO...OHGO.....", "...ORGGGHO......OGWGO.OGPGO.....", "....ORHHHHHOOOO.OGPWOOOHGGO.....", ".....ORHHHHHHHHHOHHHHHHHHGGO....", "......ORGGGGGGGGGOBGGGGWGGGWGO..", "......ORCCCCCCCCGBNGGGEEGGGEEGO.", ".......ORCCCCCCCCBNYGGPGGGGGGGOO", ".......ORRRRRCCCCBNNYGWWWWWWEEO.", "........OORRRDDDDBBNWWWWWWWWWWOO", "........ORCO.ODDO..OCWWWWWWWWWO.", ".......OCCO..ODDO..OOBBNNYYWWWO.", ".......OCCO..ODDO...OOOGGGGWWOO.", "......OWWWO..OSSO....OGGGGGGGWWO", "......OOOO...OOOO....OCCCCWWWWWO", "......................OOOOWWWWWO", ".........................OWWWWWO", ".........................OOOOOOO", "................................", "................................", "................................"],
  hop: ["................OO.....OO.......", "...............OHGO...OHGO......", "...............OGWGO.OGPGO......", "...............OGPWOOOHGGO......", "...............OHHHHHHHHGGO.....", "..............OHGGGGWGGGWGO.....", "..............OGGGGLEEGGLEGO....", "...OOO........OGGGPEEEGGEEOO....", "..OWWHO.......OCGGGWWWWWWEEO....", ".OWWWGHO......OCGWWWWWWWWWWOO...", "..OWGHGRO......OCWWWWWWWWWWO....", "...ORGGGHOOOOOOOBBNNNNYYBBO.....", "....ORHHHHHHHHHHHBNYYNNBBBO.....", ".....ORGGGGGGGGGGGGBNNWWWWWO....", "......ORGGGGGGGGGGGGWWWWWWWWWO..", "......ORCCCCCCCCGGGGWWWWWWWWWO..", ".......ORRRRRCCCCCCSWWWWWWWSSO..", "........OORRRDDDDDDSSSSSSSSOO...", "......ORCCO.ODDO....OGGCO.OSSO..", ".....OWWWO..OSSO.....OWWWOOWWO..", ".....OOOO...OOOO......OOOOOOOO..", "................................", "................................", "................................", "................................", "................................", "................................", "................................"],
  nap0: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", ".................OO....OO.......", "................OHGO..OHGO......", "........OOOOOOOOOGWGOOGPGO......", "......OOHHHHHHHHOOHHHHHGGO......", ".....OHGGGGGGGGGGOBGGGGGGGO.....", "....OHGGGGGGGGGGGBNGGGEEGGEEO...", "...OHGGGGCCCCCCCCBNYGGPWWWWEEO..", "...OGGGGCCCCCCCCCCBNNWWWWWWWWWO.", "...ORRRRCCCCCCCCCCWWWWWWWWWWWWO.", "...OORRRRRRDDDDDOOWWWWOOWWWWWWO.", "....OOOWWWWWWOOOOOWWWOOOOOWWWOO.", "......OOOOOOOO...OOOOO...OOOOO..", "................................", "................................", "................................", "................................"],
  nap1: ["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", ".................OO....OO.......", "................OHGO..OHGO......", "........OOOOOOOOOGWGOOGPGO......", "......OOHHHHHHHHOOHHHHHGGO......", ".....OHGGGGGGGGGGOBGGGGGGGO.....", "....OHGGGGGGGGGGGBNGGGEEGGEEO...", "...OHGGGGCCCCCCCCBNYGGPWWWWEEO..", "...OGGGGCCCCCCCCCCBNNWWWWWWWWWO.", "...OGGGGCCCCCCCCCCWWWWWWWWWWWWO.", "...ORRRRCCCCCCCCCCWWWWWWWWWWWWO.", "...OORRRRRRDDDDDOOWWWWOOWWWWWWO.", "....OOOWWWWWWOOOOOWWWOOOOOWWWOO.", "......OOOOOOOO...OOOOO...OOOOO..", "................................", "................................", "................................", "................................"],
};

  var EMOTES = {
  heart: ["...........", "..OO...OO..", ".OLLM.OMMO.", "OLMMQOOMMMO", "OMMMMMMMMMO", "OMMMMMMMKKO", ".OMMMMMKKO.", "..OMMMKKO..", "...OMMKO...", "....OKO....", ".....O....."],
  zzz: ["......OOOOO", "......OYYLO", ".......OYYO", "..OOOO.OOYO", "..OTULO.OOO", "...OTUO....", "...OOTO....", "OOOO.OO....", "OYYO.......", "OYOO.......", "OOOO......."],
  note: ["....OOOOOO.", "....OYYYYO.", "....OYOOOO.", "....OYO..OO", "....OYO..OY", "..OOOYO.OOY", ".OYYLYOOYYO", ".OYYYYO.OOO", "..OOOO.....", "...........", "..........."],
  sparkle: [".....O.....", "....OYO....", "....OYO..O.", "...OYYYO.Y.", ".OOYYLYYOO.", "OYYYYLYYYYO", ".OOYYLYYOO.", "...OYYYO...", "....OYO....", ".Y..OYO....", ".....O....."],
  curious: ["...OOOOO...", "..OYYYYYO..", "..OYYOOYYO.", "..OOO.OYYO.", ".....OYYO..", "....OYYO...", "....OOOO...", "...........", "....OOOO...", "....OYYO...", "....OOOO..."],
  alert: ["....OOOO...", "....OYYO...", "....OYLO...", "....OYYO...", "....OYYO...", "....OYYO...", "....OOOO...", "...........", "....OOOO...", "....OYYO...", "....OOOO..."],
};

  var W = 32, H = 28, EW = 11, EH = 11;
  var SCALE = 2.15;
  var DOG_W = Math.round(W * SCALE);
  var DOG_H = Math.round(H * SCALE);
  var EMOTE = Math.round(EW * SCALE);

  var TIPS = [
    ['28 mô phỏng Vật lý, kéo tham số được.', 'Mở phòng', '#/phong-mo-phong'],
    ['197 câu trắc nghiệm, chấm ngay.', 'Làm thử', '#/phong-thi'],
    ['Python chạy được ngay trong trang.', 'Mở lab', '#/khoa-hoc/python'],
    ['RIASEC 60 câu để xem nhóm ngành hợp.', 'Khảo sát', '#/edufit']
  ];

  function sprite(rows, flip) {
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');
    if (!g) return c;
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y];
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '.') continue;
        var col = PAL[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(flip ? W - 1 - x : x, y, 1, 1);
      }
    }
    return c;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function frameFor(mood, t) {
    var n = Math.floor;
    switch (mood) {
      case 'trot': var f = ['trot0', 'trot1', 'trot2', 'trot3']; return f[n(8.5 * t) % f.length];
      case 'run': return n(11 * t) % 2 === 0 ? 'run0' : 'run1';
      case 'sit': return t % 3.6 > 3.25 ? 'sitBlink' : (n(2.4 * t) % 2 === 0 ? 'sit0' : 'sit1');
      case 'sitTilt': return 'sitTilt';
      case 'sitEar': return n(3.5 * t) % 2 === 0 ? 'sitEar' : 'sit0';
      case 'sniff': return n(5.2 * t) % 2 === 0 ? 'sniff0' : 'sniff1';
      case 'sneeze': return n(6 * t) % 2 === 0 ? 'sneeze0' : 'sneeze1';
      case 'stalk': return n(4.5 * t) % 2 === 0 ? 'stalk0' : 'stalk1';
      case 'pounce': return n(6.5 * t) % 2 === 0 ? 'pounce0' : 'pounce1';
      case 'bellyRoll': var b = ['bellyRoll0', 'bellyRoll1', 'bellyRoll2', 'bellyRoll1']; return b[n(5.2 * t) % b.length];
      case 'scratchEar': return n(7.2 * t) % 2 === 0 ? 'scratchEar0' : 'scratchEar1';
      case 'yawnStretch': return t % 2 < 1.1 ? 'yawnStretch0' : 'yawnStretch1';
      case 'bow': return 'bow';
      case 'hop': return n(7.5 * t) % 2 === 0 ? 'hop' : 'trot1';
      case 'nap': return n(1.4 * t) % 2 === 0 ? 'nap0' : 'nap1';
    }
    return 'sit0';
  }

  export function mountCorgi() {
    var box = document.getElementById('mascot');
    var canvas = document.getElementById('mascotField');
    var hit = document.getElementById('mascotHit');
    var say = document.getElementById('mascotSay');
    if (!box || !canvas || !hit) return;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var right = {}, left = {}, emo = {};
    Object.keys(FRAMES).forEach(function (k) {
      right[k] = sprite(FRAMES[k], false);
      left[k] = sprite(FRAMES[k], true);
    });
    Object.keys(EMOTES).forEach(function (k) { emo[k] = sprite(EMOTES[k], false); });

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var vw = window.innerWidth, vh = window.innerHeight;
    var tip = 0, sayTimer = 0, raf = 0, last = performance.now();

    var s = {
      x: vw < 768 ? vw - 56 : vw - 84, y: vw < 768 ? vh - 112 : vh - 86, tx: vw < 768 ? vw - 56 : vw - 84, ty: vw < 768 ? vh - 112 : vh - 86,
      facingRight: true, mood: 'sit', moodElapsed: 0, moodDuration: 2.8,
      emote: null, emoteUntil: 0, lastActivityAt: performance.now(), lastPoi: ''
    };

    function accent() {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      return v || '#e2a94b';
    }
    function rgba(hex, a) {
      var h = hex.replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + a + ')';
    }

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = vw + 'px';
      canvas.style.height = vh + 'px';
      s.x = clamp(s.x, 48, Math.max(48, vw - 48));
      s.y = clamp(s.y, 88, Math.max(88, vh - (vw < 768 ? 104 : 78)));
    }
    size();

    function place() {
      hit.style.width = DOG_W + 'px';
      hit.style.height = DOG_H + 'px';
      hit.style.transform = 'translate3d(' + (s.x - DOG_W / 2).toFixed(1) + 'px, ' + (s.y - DOG_H + 8).toFixed(1) + 'px, 0)';
      box.style.setProperty('--dog-x', (s.x - DOG_W / 2).toFixed(0) + 'px');
      box.style.setProperty('--dog-y', (s.y - DOG_H - 6).toFixed(0) + 'px');
    }

    function poiTarget() {
      if (vw < 560) return null;
      var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-dog-poi]'));
      var spots = [];
      nodes.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width < 32 || r.height < 24 || r.bottom < 96 || r.top > vh - 48) return;
        spots.push({
          id: el.getAttribute('data-dog-poi') || '',
          x: clamp(r.left + r.width * (0.25 + 0.5 * Math.random()), 56, vw - 56),
          y: (r.top - 10 > 92 && r.top - 10 < vh - 56) ? r.top - 10 : clamp(r.bottom + 20, 96, vh - 42)
        });
      });
      if (!spots.length) return null;
      var fresh = spots.filter(function (p) { return p.id !== s.lastPoi; });
      var pool = fresh.length ? fresh : spots;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function decide(now) {
      if (s.lastActivityAt > 0 && now - s.lastActivityAt > 18000 && s.mood !== 'nap') {
        s.mood = 'nap'; s.moodElapsed = 0; s.moodDuration = 8.5;
        s.emote = 'zzz'; s.emoteUntil = now + 8000;
        return;
      }
      if (Math.random() < 0.56) {
        var spot = poiTarget();
        if (spot) { s.tx = spot.x; s.ty = spot.y; s.lastPoi = spot.id; }
        else {
          var floor = Math.max(96, vh * (vw < 560 ? 0.62 : 0.42));
          s.tx = clamp(72 + Math.random() * (vw - 144), 56, vw - 56);
          s.ty = clamp(floor + Math.random() * Math.max(40, vh - floor - 110), floor, vh - (vw < 768 ? 108 : 82));
        }
        var dist = Math.hypot(s.tx - s.x, s.ty - s.y);
        s.mood = dist > 340 ? 'run' : 'trot';
        s.moodElapsed = 0;
        s.moodDuration = clamp(dist / (s.mood === 'run' ? 190 : 115) + 0.6, 1.4, 5.2);
        if (Math.random() < 0.35) { s.emote = 'note'; s.emoteUntil = now + 1500; }
        return;
      }
      var table = [
        { mood: 'sniff', dur: 2.3, emote: 'curious' },
        { mood: 'sit', dur: 3.1 },
        { mood: 'sitTilt', dur: 2.2, emote: 'curious' },
        { mood: 'sitEar', dur: 2.4 },
        { mood: 'scratchEar', dur: 1.9 },
        { mood: 'yawnStretch', dur: 2.1 },
        { mood: 'bow', dur: 1.6, emote: 'sparkle' },
        { mood: 'sneeze', dur: 1.2, emote: 'alert' },
        { mood: 'nap', dur: 5.5, emote: 'zzz' }
      ];
      var pick = table[Math.floor(Math.random() * table.length)];
      s.mood = pick.mood; s.moodElapsed = 0; s.moodDuration = pick.dur;
      if (pick.emote) { s.emote = pick.emote; s.emoteUntil = now + Math.min(4800, 1000 * pick.dur); }
    }

    function step(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.moodElapsed += dt;

      if (s.mood === 'trot' || s.mood === 'run' || s.mood === 'stalk') {
        var dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy);
        var speed = s.mood === 'run' ? 215 : (s.mood === 'stalk' ? 65 : 112);
        if (Math.abs(dx) > 2) s.facingRight = dx >= 0;
        if (dist > 8) {
          var move = Math.min(dist, speed * dt);
          s.x = clamp(s.x + (dx / dist) * move, 44, vw - 44);
          s.y = clamp(s.y + (dy / dist) * move, vw < 560 ? vh * 0.55 : 88, vh - 34);
        } else {
          var arr = ['sniff', 'sitTilt', 'bow', 'sit'];
          s.mood = arr[Math.floor(Math.random() * arr.length)];
          s.moodElapsed = 0; s.moodDuration = 2.4;
          if (s.mood === 'sniff') { s.emote = 'curious'; s.emoteUntil = now + 1800; }
          else if (s.mood === 'bow') { s.emote = 'sparkle'; s.emoteUntil = now + 1600; }
        }
      }

      if (s.moodElapsed >= s.moodDuration) decide(now);

      place();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      var glow = ctx.createRadialGradient(s.x, s.y + 1, 2, s.x, s.y + 1, 34);
      glow.addColorStop(0, rgba(accent(), 0.24));
      glow.addColorStop(0.55, rgba(accent(), 0.07));
      glow.addColorStop(1, rgba(accent(), 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 1, 32, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 1, 20, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      var name = frameFor(s.mood, s.moodElapsed);
      var img = (s.facingRight ? right : left)[name] || right.sit0;
      var hop = (s.mood === 'hop' || s.mood === 'pounce')
        ? 10 * Math.abs(Math.sin(s.moodElapsed * Math.PI * 3.2)) : 0;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(s.x - DOG_W / 2), Math.round(s.y - DOG_H + 8 - hop), DOG_W, DOG_H);

      if (s.emote && now < s.emoteUntil && emo[s.emote]) {
        var bob = 3 * Math.sin(0.007 * now);
        ctx.drawImage(emo[s.emote], Math.round(s.x - EMOTE / 2), Math.round(s.y - DOG_H - EMOTE + 6 - hop + bob), EMOTE, EMOTE);
      }

      raf = requestAnimationFrame(step);
    }

    function start() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
    function stop() {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function speak() {
      if (!say) return;
      var t = TIPS[tip % TIPS.length];
      tip += 1;
      say.textContent = '';
      say.appendChild(document.createTextNode(t[0] + ' '));
      var a = document.createElement('a');
      a.href = t[2];
      a.textContent = t[1];
      say.appendChild(a);
      say.classList.add('is-on');
      window.clearTimeout(sayTimer);
      sayTimer = window.setTimeout(function () { say.classList.remove('is-on'); }, 5600);
    }

    function react() {
      var now = performance.now();
      s.lastActivityAt = now;
      s.mood = 'bellyRoll'; s.moodElapsed = 0; s.moodDuration = 2.4;
      s.emote = 'heart'; s.emoteUntil = now + 2600;
      speak();
    }

    hit.addEventListener('click', function () {
      if (reduce.matches) { react(); place(); return; }
      react();
      start();
    });

    var onPointerMove = function (e) {
      s.lastActivityAt = performance.now();
      if (reduce.matches) return;
      var dist = Math.hypot(e.clientX - s.x, e.clientY - s.y);
      if (dist < 130 && dist > 34 && s.mood !== 'bellyRoll' && s.mood !== 'hop') {
        s.facingRight = e.clientX >= s.x;
        if (s.mood === 'nap') {
          s.mood = 'sitEar'; s.moodElapsed = 0; s.moodDuration = 2;
          s.emote = 'alert'; s.emoteUntil = performance.now() + 1400;
        }
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    var onResize = function () { size(); place(); };
    window.addEventListener('resize', onResize, { passive: true });
    var onVis = function () {
      if (document.hidden) stop(); else if (!reduce.matches) start();
    };
    document.addEventListener('visibilitychange', onVis);

    place();
    if (reduce.matches) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(right.sit0, Math.round(s.x - DOG_W / 2), Math.round(s.y - DOG_H + 8), DOG_W, DOG_H);
    } else {
      start();
    }

    return function destroy() {
      stop();
      window.clearTimeout(sayTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }


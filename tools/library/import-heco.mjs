// Makes the screws and concrete screws of HECO-Schrauben: chipboard and timber construction screws, screws
// for floors, decking, facades and fittings, double threaded screws, dowels and threaded rods for timber, and
// screw anchors for concrete. Articles and main sizes come from the public product pages; the drawings are ours.
//   node tools/library/import-heco.mjs
// A screw lies along x: the top of its head is x = 0 and its point is at the far end.
import { T, tidy } from './climate.mjs';
import { madeOf } from './import-cladding.mjs';
import { IFC, NLSFB, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { bar } from './shapes.mjs';

const READ = '2026-12-26';
const comma = (v) => String(v).replace('.', ',');
const round = (v) => Math.round(v * 100) / 100;

// --- Articles ------------------------------------------------------------------------------------------------
// Groups of: diameter, bit or wrench, finish, pieces in a box, then length:article for each size.
const DATA = {
  SP: '2.5 PZ1 A3K 1000 10:60002 12:60006, 2.5 PZ1 A3L 1000 16:60017 20:60025 25:60029, 3 PZ1 A3K 1000 10:60031 12:60036 15:60051, 3 PZ1 A3L 1000 16:60060, 3 PZ1 A2 200 20:61617 25:61622 30:61624 35:61628, 3 PZ1 A3L 500 40:60150, 3 PZ1 A3K 500 45:60160, 3 PZ1 A3K 200 16:60057, 3.5 PZ2 A3K 1000 12:60172 15:60184 16:60191 20:60210 35:60275, 3.5 PZ2 A2 200 16:61630 20:61631 25:61634 30:61636 35:61640 40:61646, 3.5 PZ2 A3L 500 45:60319 50:60335, 3.5 PZ2 A3K 200 25:60226 30:60251 45:60316, 3.5 PZ2 A3K 500 40:60299 50:60333, 4 PZ2 A3K 1000 12:60351 15:60362, 4 PZ2 A3L 1000 16:60371, 4 PZ2 A2 200 20:61656 25:61661 30:61665 35:61671 40:61676 45:61680 50:61684 60:61688, 4 PZ2 A3K 200 35:60448 55:60545 70:60567, 4 PZ2 A3L 200 70:60569, 4.5 PZ2 A3L 1000 16:60584 20:60597, 4.5 PZ2 A2 200 25:61691 30:61693 35:61695 40:61697 45:61702 50:61708 60:61713, 4.5 PZ2 A3K 200 16:60581 45:60698 50:60723 55:60740 60:60753 70:60770 80:60782, 4.5 PZ2 A3L 200 70:60771, 4.5 PZ2 A3K 1000 20:60594, 4.5 PZ2 A3K 500 25:60612 30:60630 35:60652 40:60675, 5 PZ2 A3L 500 20:60805, 5 PZ2 A2 200 25:61727 30:61730 35:61735 40:61745 45:61751 50:61761 60:61774 70:61785 80:61795, 5 PZ2 A3K 200 70:60938 80:60952 90:60963, 5 PZ2 A3K 100 100:60971 120:60983, 5 PZ2 A3K 500 30:60829, 6 PZ3 A3L 200 30:60995 35:61001 40:61005 45:61019 50:61027 70:61071, 6 PZ3 A2 200 60:61807, 6 PZ3 A2 100 80:61817, 6 PZ3 A3K 100 80:61083 90:61097 100:61106 110:61120 120:61127, 6 PZ3 A3K 200 40:61004 60:61049 70:61070',
  KS: '3 PZ1 A3K 200 12:60046 16:60070 20:60091 25:60109',
  SV: '3 TX10 A3K 200 12:62685, 3 TX10 A3K 1000 16:60062 20:60082 25:60100 30:60117 35:60139, 3 TX10 A2 200 20:62013 25:62014 30:62015 35:62016, 3 TX10 A3K 500 40:60152 45:60163, 3.5 TX20 A3K 500 12:62686 40:60303 50:60337, 3.5 TX20 A3K 1000 15:60187 30:60256 35:60279, 3.5 TX20 A2 200 16:62017 20:62018 25:62019 30:62020 35:62021 40:62022, 3.5 TX20 A3L 500 45:60323 50:60339, 3.5 TX20 A3K 200 16:60194 20:60213 25:60230 45:60320, 4 TX20 A3K 1000 15:60365, 4 TX20 A3T 200 16:63514 25:63515, 4 TX20 A2 200 20:62023 30:62025 35:62026 40:62027 45:62028 50:62029, 4 TX20 A3K 200 16:60372 30:60428 55:60547 70:60570, 4 TX20 A3L 200 60:60557 70:60571, 4 TX20 A3K 500 35:60453, 4.5 TX20 A3L 1000 20:60601, 4.5 TX20 A2 200 25:62030, 4.5 TX25 A2 200 30:62457 35:62458 40:62459 45:62460 50:62461, 4.5 TX20 A3K 200 30:60633 50:60725 55:60742 70:60772 80:60783, 4.5 TX25 A3K 200 60:62294 70:62295 80:62296, 4.5 TX20 A3K 1000 20:60599, 4.5 TX25 A3K 500 35:62290 40:62291, 4.5 TX20 A3K 500 45:60703, 5 TX20 A3L 500 20:60808, 5 TX20 A2 200 25:62036, 5 TX25 A2 200 30:62462 35:62463 40:62464 45:62465 50:62466 60:62467 70:62468 80:62469, 5 TX20 A3K 200 80:60953 90:60964, 5 TX25 A3K 100 100:62305, 5 TX20 A3K 100 100:60972 120:60984, 5 TX25 A3K 200 45:62300 60:62302 70:62303, 5 TX20 A3K 500 20:60807, 5 TX25 A3K 500 35:62298 40:62299, 6 TX30 A3L 200 30:60997 40:61007 45:61021 50:61030 70:61073, 6 TX30 A3K 200 35:61002 50:61028 60:61051, 6 TX30 A2 200 60:62045, 6 TX30 A2 100 80:62046, 6 TX30 A3K 100 80:61084 90:61098 100:61107 110:61121 120:61128 140:61144 160:61160, 8 TX40 A3K 100 60:61956 80:61957 100:61958 120:61266 140:63890 160:61289 180:61301 200:61314, 8 TX40 A3K 50 220:61326 240:61337 260:61348 280:61361 300:61374 340:61396 380:61418 400:63352 450:62067, 8 TX40 A3K 25 500:62068 550:62069 600:62070, 10 TX40 A3K 50 120:61488 160:61506 200:61523 220:61532 240:61540 260:61548 280:61557 300:61568 340:61585 380:61596 400:63353, 10 TX50 A3K 50 450:62084, 10 TX50 A3K 25 500:62085 550:62086 600:62087 700:62088 800:62089',
  RU: '3 PZ1 A3K 1000 12:60043 15:60054 16:60067 25:60106, 3 TX10 A2 200 20:61978 30:61979, 3.5 TX20 A3K 1000 12:60180 16:60203 20:60223 30:60268 35:60292, 3.5 PZ2 A3K 1000 15:60189 16:60200, 3.5 TX20 A3K 200 20:62664 25:62665 30:62666 35:62667, 3.5 PZ2 A3K 500 40:60314, 4 TX20 A3K 1000 12:60359 16:60380, 4 PZ2 A3K 1000 15:60367, 4 TX20 A3K 200 20:62668 25:62669 30:62670 35:62671 40:62672 45:62673 50:62674, 4 PZ2 A3K 200 60:60563, 4 PZ2 A3K 500 50:60541, 4.5 TX20 A3K 500 16:60589 35:60669 45:60716, 4.5 TX20 A3K 200 20:62675 25:62676 30:62677 35:62678 40:62679 45:62680 50:60739, 4.5 PZ2 A3K 200 60:60763, 5 TX20 A3K 500 16:60799, 5 TX20 A3K 200 20:62681 25:62682 30:62683 35:62684 60:60934, 5 TX20 A2 200 40:61991 50:61992, 5 PZ2 A3K 200 40:60880 70:60949 80:60962, 5 PZ2 A3K 500 25:60824, 6 PZ3 A3K 200 30:60998 35:61003 70:61079, 6 TX30 A3K 200 40:61011 50:61037 60:61060, 6 TX30 A3K 100 80:61093, 6 PZ3 A3K 100 80:61092',
  RW: '3 TX10 A3K 1000 20:61959 25:61960 30:61961, 3 TX10 A3K 500 35:61962, 3.5 TX20 A3K 1000 20:61963 25:61964, 3.5 TX20 A3K 500 30:61965 35:61966, 3.5 PZ2 A3K 1000 25:60224, 3.5 PZ2 A3K 500 35:60269, 4 TX20 A3K 500 25:61967 30:61968 35:61969 40:61970, 4.5 TX20 A3K 1000 25:61971, 4.5 TX20 A3K 500 30:61972 35:61973, 4.5 TX20 A3K 200 40:61974 45:61975 50:61976, 4.5 PZ2 A3K 1000 25:60608, 4.5 PZ2 A3K 200 40:60670, 5 TX20 A3K 200 60:61977',
  ST: '3 TX10 A3K 1000 30:60123 35:60144, 3 TX10 A3K 500 40:60158, 3 TX10 A3K 200 45:63518, 3.5 TX20 A3L 1000 25:60238, 3.5 TX20 A2 200 30:61637 35:61642 40:61647 45:61650 50:61653, 3.5 TX20 A3K 1000 25:60236 30:60261 35:60284, 3.5 TX20 A3K 500 40:60309 45:60326 50:60343, 4 TX20 A2 200 25:61662 30:61667 35:61672 45:61681 50:61685 60:61689 70:61690, 4 TX20 A3T 200 40:63516, 4 TX20 A3K 200 55:60551 60:60560, 4 TX20 A3K 500 50:60534, 4.5 TX20 A2 200 30:61694, 4.5 TX25 A2 200 35:62470 50:62473 60:62474 80:62476, 4.5 TX20 A3T 200 40:63517, 4.5 TX20 A3K 200 45:62689 50:60731 70:60776, 4.5 TX20 A3K 100 70:62690, 4.5 TX20 A3K 500 30:60640 35:60661 40:60685 45:60708, 4.5 TX25 A3K 200 60:62248 80:62250, 5 TX20 A2 200 30:61731, 5 TX25 A2 200 35:62477 40:62478 45:62479 50:62480 60:62481, 5 TX20 A3K 100 70:62692 80:62693 90:62694, 5 TX25 A2 100 100:62485, 5 TX25 A3K 100 100:62258 120:62259, 5 TX20 A3K 500 35:60857, 5 TX25 A3K 200 60:62254 90:62257, 5 TX25 A3K 500 40:62251, 5 TX20 A3K 200 60:60929, 6 TX30 A2 200 40:61801, 6 TX25 A2 200 50:62486 60:62487 70:62488, 6 TX25 A2 100 80:62489 90:62490 100:62492 120:62493 140:62494 160:62495, 6 TX25 A3K 100 110:62265 130:62267 150:62269 180:62271 200:62272 220:62273 240:62274 260:62275 280:62276 300:62277, 6 TX25 A3K 200 70:62261, 6 TX30 A3K 100 80:61088 100:61111 140:61147 160:61163, 6 TX30 A3K 200 50:61033 60:61056, 8 TX40 A2 100 80:61847 100:61851 120:61857 140:61862 160:61866 180:61870 200:61874, 8 TX40 A2 50 220:61879 240:61885 260:61889 280:61894 300:61900 320:61904 340:61905 360:61908 380:61909 400:61910, 8 TX40 A3K 50 220:61327 240:61338 260:61349 280:61362 300:61375 320:61385 340:61397 360:61409 380:61419 400:61428 420:61435 460:61440 500:61445, 8 TX40 A3K 100 100:61257 160:61291 180:61303 200:61315, 10 TX40 A3K 50 80:61473 100:61481 120:61490 140:61499 160:61508 180:61516 200:61524 220:61533 240:61541 260:61549 280:61559 300:61569 320:61577 340:61586 360:61590 380:61597 400:61600, 10 TX40 A3K 25 420:61607 460:61611 500:61614',
  SQ: '3 PZ1 A3K 1000 30:60121 35:60142, 3 PZ1 A3K 500 40:60155 45:60167, 3.5 PZ2 A3L 1000 25:60235 30:60260 35:60283, 3.5 PZ2 A3L 500 40:60307 45:60325 50:60341, 3.5 PZ2 A3K 1000 25:60234 30:60259 35:60282, 3.5 PZ2 A3K 500 40:60306 45:60324 50:60340, 4 PZ2 A3L 1000 30:60433, 4 PZ2 A3L 500 35:60457 40:60483 45:60507 50:60532, 4 PZ2 A3L 200 60:60559 70:60573, 4 PZ2 A3K 1000 30:60432, 4 PZ2 A3K 500 35:60456, 4 PZ2 A3K 200 70:60572, 4.5 PZ2 A3L 500 30:60639 35:60660 40:60683 45:60707, 4.5 PZ2 A3L 200 50:60730 60:60758 70:60775 80:60785, 4.5 PZ2 A3K 500 30:60638 35:60659 40:60682 45:60706, 4.5 PZ2 A3K 200 50:60729 60:60757 70:60774 80:60784, 5 PZ2 A3K 500 30:60837, 5 PZ2 A3L 500 35:60856 40:60874, 5 PZ2 A3L 200 45:60890 60:60928 70:60944 80:60956 90:60966, 5 PZ2 A3L 100 100:60977 120:60987, 5 PZ2 A3K 200 50:60903 60:60927 70:60943 80:60955, 5 PZ2 A3K 100 100:60974, 6 PZ3 A3K 200 40:61008 50:61031 70:61074, 6 PZ3 A3L 200 45:61023 50:61032 60:61055 70:61075, 6 PZ3 A3L 100 80:61087 90:61101, 6 PZ3 A2 100 100:61825 120:61832, 6 PZ3 A3K 100 80:61086 90:61100 110:61122 120:61130 130:61140 140:61145 150:61154 160:61161 180:61170 200:61178',
  BE: '3.5 TX15 A3K 1000 12:62236 16:62237 20:62238 25:62239 30:62240 35:62244, 3.5 TX15 A3K 500 40:62241 50:62242, 4.5 PZ2 A2 500 40:62051, 4.5 TX20 A3K 500 40:60694, 4.5 PZ2 A3K 500 40:62050',
  LI: '3.5 TX20 A2 200 20:61997 25:61998 30:61999 35:62000 40:62001, 4 TX20 A2 200 20:62002 25:62003 30:62004 35:62005 40:62006 50:62007, 4.5 TX20 A2 200 40:62008 50:62010, 5 TX20 A2 200 50:62011 60:62012',
  GL: '3.5 TX10 A3L 1000 30:60250 35:60273, 3.5 TX10 A2 200 40:61645 50:61652 60:61655, 3.5 TX10 A3K 1000 30:60249 35:60272, 3.5 TX10 A3K 500 40:60296 50:60331',
  DC: '3.5 TX10 A2 200 40:64655',
  DI: '3.5 TX10 A2 200 40:61644 50:61651 60:61654, 3.5 TX10 A3K 200 40:60293, 3.5 TX10 A3K 500 50:60329, 4 TX15 A2 200 40:64599 50:64600 60:64601, 4 TX15 A3K 500 50:64597 60:64598 70:60565, 4.5 TX20 A3K 500 50:60721 60:60751 70:60768 80:60780',
  UF: '3.5 TX20 A2K 200 40:47970 45:47972 50:47974, 4 TX20 A2K 200 40:47976 45:47978 50:47980 60:47982, 4.5 TX20 A2K 200 45:47984 50:47986',
  KB: '4 PZ2 A3K 200 25:60399 30:60422 35:60446 40:60467 45:60496 50:60518 60:60553, 4.5 PZ2 A3K 200 20:60592 25:60609 30:60627 35:60649 40:60672 45:60696 50:60718 60:60749 70:60765, 5 PZ2 A3K 200 60:60921 70:60937 80:60951',
  WT: '4.5 TX20 DUR 200 40:59274 60:59275 70:59276, 5 TX20 A2 200 45:59279 60:59280 70:59281, 6.5 TX30 A3K 100 65:53392 160:53396 190:53397 220:53398, 6.5 TX30 A2 100 90:50662 130:50663, 8.2 TX40 A3K 100 160:53399 190:53400, 8.2 TX40 A3K 50 220:53401 245:53402 275:53403 300:53404 330:53405',
  VE: '4.5 TX20 A3K 500 40:62107, 4.5 TX20 A3K 200 50:60722 60:60752 70:60769 80:60781',
  FA: '4.5 TX20 A2S 200 50:65390 60:65391 70:65393 80:65394, 4.5 TX20 A2 200 60:61711, 5 TX20 A2 200 40:61743 50:61759 60:61772 70:61783 80:61793',
  TT: '5 TX30 A3K 500 40:62091, 5 TX30 A3K 200 50:62092 60:62093 80:62094, 5 TX30 A3K 100 100:62095 120:62096',
  TV: '5 TX30 A3K 500 40:62097, 5 TX30 A3K 200 50:62098 60:62099 80:62100, 5 TX30 A3K 100 100:62101 120:62102',
  TU: '5 TX20 A2 200 40:61741 60:61769 80:61790, 5 TX20 A4 200 60:61920 70:61923, 5 TX20 A2 500 50:61758',
  TB: '5 TX20 A2 200 40:61739 45:61749 60:61766, 5 TX20 A4 200 50:61916 60:61919 70:61922 80:61925, 5 TX20 A2 500 50:61755',
  PF: '6 TX30 HP 200 40:61016 50:61041, 6 TX30 HP 100 60:61067, 8 TX40 HP 100 40:61228 50:61230 60:61234',
  KV: '6 TX30 A2 200 40:61802 50:61805, 6 TX30 A2 100 60:61810 70:61815 80:61820, 6 TX30 A3K 200 40:61013 50:61039, 6 TX30 A3K 100 60:61063 70:61080 80:61094, 8 TX40 A2 50 40:61844 50:61845 60:61846 80:61849 100:61853 120:61860, 8 TX40 A3K 50 80:61245 120:61270 160:62349, 10 TX40 A3K 50 80:61475 100:61483 120:61492',
  KT: '6 TX25 A3K 100 100:62278 120:62279 140:62280 160:62281 180:62282 200:62283 220:62284 240:62285 260:62286 280:62287 300:62288, 6 TX30 A3K 100 100:61117, 8 TX40 A3K 50 120:61272 160:61294 180:61306 200:61319 220:61330 240:61341 260:61353 280:61367 300:61379 320:61391 340:61403 360:61413 380:61423 400:61432 420:61438 460:61443 500:61447, 8 TX40 A2 50 140:61863 160:61868 180:61872 200:61876 220:61880 240:61887 260:61891 280:61896 300:61902, 10 TX40 A3K 50 140:61501 160:61512 180:61518 200:61527 220:61535 240:61543 260:61552 280:61562 300:61572 320:61580 340:61588 360:61592 380:61598 400:61603',
  ZY: '6 TX30 A3K 100 120:61953 140:61952 160:61951 180:61950 200:61949, 8 TX40 A3K 100 120:61928 140:64595 160:61929 180:61930 200:61931, 8 TX40 A3K 50 220:61932 240:61933 260:61934 280:61935 300:61936 340:61937 380:61938 400:63649 450:62079, 8 TX40 A3K 25 500:62080 550:62081 600:62082, 10 TX40 A3K 50 120:61939 160:61940 200:61941 220:61942 240:61943 260:61944 280:61945 300:61946 340:61947 380:61948 400:63650, 10 TX50 A3K 50 450:62072, 10 TX50 A3K 25 500:62073 550:62074 600:62075 700:62076 800:62077',
  SX: '8 SW13 A3K 100 50:61232 60:61237, 8 SW13 A3K 50 70:61240 80:61248 100:61262, 10 SW15 A3K 50 60:61470 70:61471 80:61478 100:61486',
  SY: '8 SW13 A3K 50 120:61273 140:61284, 10 SW15 A3K 50 120:61497 140:61504',
  XL: '8 TX40 A3K 50 160:61293 180:61305 200:61317 220:61329 240:61340 260:61351 280:61365 300:61378 320:61389 340:61402 360:61412 380:61422 400:61431',
  TH: '8 TX40 A3K 50 160:61286 200:61310 240:61333 280:61357 300:61370 330:61394 360:61406 400:61427 450:61439 500:61444 550:61954 600:61955, 10 TX40 A3K 50 380:61595, 10 TX40 A3K 25 420:61606 460:61610',
  SO: '8 TX40 A2 50 180:63374 240:61882 300:61897 360:61907',
  VB: '10 TX40 A3K 50 120:61495 160:61510',
  CC: '6.5 TX30 A3K 100 100:61222 130:61224 150:61225 190:61226 215:61227, 8.5 TX40 A3K 100 100:61448 150:61449 190:61452, 8.5 TX40 A3K 50 215:61455 250:61457 270:61459 300:61461 350:61463 400:61466',
  R: '5 TX20 A2K 200 30:54268 50:54269, 6 TX30 A2K 200 30:54278, 6 TX30 A2K 100 35:49850 40:48483 50:48485 60:48487, 7.5 TX30 A2K 100 35:49852 50:48491, 7.5 TX30 A4 50 40:53133 45:52808 55:52809 65:52810 75:52782 85:52783 95:52784 115:56635, 7.5 TX30 A2K 50 60:48493, 10 TX40 A2K 25 60:49823 70:49825',
  F: '5 TX25 A2K 200 30:54264 40:54265 50:54266 60:54267, 6 TX30 A2K 100 40:49860 50:48495 60:48497 70:48499, 6 TX30 A2K 50 80:48501 100:48503 120:48505 140:48507, 7.5 TX30 A4 50 40:56623 45:52785 55:56624 65:56625 75:52788 85:52789 95:53130 105:52790 125:52791, 7.5 TX40 A2K 100 50:48509, 7.5 TX40 A2K 50 60:48511 70:48513 80:48515 100:48517 120:48519 140:48521 160:48523, 10 TX45 A2K 25 60:48525 70:48527, 10 TX40 A4 25 65:56626 80:56627 90:56628 100:56629, 12 TX50 A2K 25 90:48531 100:48533, 12 TX50 A4 25 105:56631 120:56632 130:56633',
  SS: '6 SW8 A2K 100 40:48381 50:48383 60:48385 70:48387, 6 SW8 A2K 50 80:49816, 7.5 SW10 A2K 100 35:49846, 7.5 SW10 A4 50 40:56612 45:52805 55:56613 65:56616 75:52792 85:52793 105:52794, 7.5 SW10 A2K 50 50:48391 60:48393 70:48395 80:48397 100:49817 120:49819 140:49821, 10 SW13 A2K 25 60:48399 70:48401 80:48403 90:48405 100:48453 120:48455 140:48457 160:48459, 10 SW13 A4 25 65:56617 75:56618 85:56619 95:56620 105:56621, 12 SW15 A2K 25 60:54277 80:48407 90:48409 100:48411 120:48413 140:48415 160:48461, 12 SW15 A4 25 105:52801 135:50252, 14 SW17 A2K 25 110:54271 130:54272, 16 SW21 A2K 10 120:49848 130:48417 140:48419 160:48421, 20 SW24 A2K 6 160:48423 200:48427',
  V: '7.5 SW5.5 A2K 50 80:48668 100:48670, 10 SW7 A2K 25 90:48672 110:48674 130:48676, 12 SW8 A2K 25 110:48678 120:48680 140:48682, 16 SW12 A2K 10 150:48684, 20 SW15 A2K 6 220:48690',
  I: '6 SW10 A2K 100 40:48692, 7.5 SW13 A2K 40 40:49833 60:49834, 10 SW13 A2K 25 60:48700 75:48702',
  WR: '9 TX40 DUR 50 250:58835 300:58836 350:58837 400:58838 450:58839 500:58840, 13 TX50 DUR 25 400:53334 500:53336 600:53337 700:53338 800:53339 900:53340 1000:53341',
  WS: '7 TX40 A2K 100 73:53342 93:53344 113:53346 133:53347, 7 TX40 A2K 50 153:53348 173:53349 193:53350 213:53351 233:53352',
  HB: '7.5 E8 A2K 100 100:58841 165:58842',
  WB: '16 - A2K 1 800:64607 1000:64302 2200:59138, 20 - A2K 1 450:65006 1000:59140 1500:59141 2200:59139',
  MS: '7.5 TX30 A2K 100 35:49827 50:49856, 7.5 TX30 A4 50 40:64681 45:64683 55:63668, 7.5 TX30 A2K 50 60:52374',
  SA: '6 SW10 A2K 100 55:48654, 7.5 SW10 A2K 50 50:57262 60:48658 70:48660 80:48662 100:48664 120:49831 140:65464 160:65053, 10 SW13 A2K 25 75:49858 85:48666',
  MT: '7.5 TX40 A2K 50 180:64059 200:64060 220:64061 240:64062 260:64063 280:64064 300:64065 320:64066 340:64067',
  TC: '7.5 TX30 A2K 50 100:48308, 10 TX45 A2K 25 130:48310, 12 TX50 A2K 25 160:48312',
  SSK: '16 SW24 A2K 10 90:57286 130:53794',
  SW: '12 SW19 A2K 25 180:48463 200:48465 240:48467 280:48469 320:48471',
  SL: '16 SW24 A2K 25 80:54274',
  KM: '5 TX20 A2K 200 40:54270',
  RI: '6 - A2K 200 40:54280',};
/** The rows of a line: one for each size and finish, with every box it is sold in. */
function read(key) {
  const rows = new Map();
  for (const group of DATA[key].split(', ')) {
    const [d, bit, finish, box, ...items] = group.split(' ');
    for (const item of items) {
      const [l, article] = item.split(':');
      const at = `${d}|${l}|${bit}|${finish}`;
      const row = rows.get(at) ?? { d: Number(d), l: Number(l), bit, finish, boxes: [], articles: [] };
      if (!row.boxes.includes(Number(box))) row.boxes.push(Number(box));
      row.articles.push(article);
      rows.set(at, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.d - b.d || a.l - b.l || a.finish.localeCompare(b.finish));
}

const [ZINC, RVS] = ['staal-thermisch-verzinkt', 'staal-rvs'];
/** Name in Dutch and English, short name for the id, material and colour of a finish. */
const FINISH = {
  A3K: ['blauw verzinkt', 'zinc plated blue', ZINC, [0.68, 0.72, 0.78, 0.3]], A2K: ['blauw verzinkt', 'zinc plated blue', ZINC, [0.68, 0.72, 0.78, 0.3]],
  A3L: ['geel verzinkt', 'zinc plated yellow', ZINC, [0.8, 0.66, 0.32, 0.35]], A3T: ['zwart verzinkt', 'zinc plated black', ZINC, [0.1, 0.1, 0.11, 0.4]],
  A2: ['RVS A2', 'stainless steel A2', RVS, [0.8, 0.8, 0.79, 0.2]], A2S: ['RVS A2 zwart', 'stainless steel A2, black', RVS, [0.16, 0.16, 0.17, 0.5]], A4: ['RVS A4', 'stainless steel A4', RVS, [0.76, 0.77, 0.77, 0.25]],
  HP: ['HP-coating', 'HP coating', ZINC, [0.5, 0.52, 0.53, 0.5]], DUR: ['Durocoat', 'Durocoat', ZINC, [0.36, 0.38, 0.4, 0.5]],
};
const label = (finish) => (/^A\d$/.test(finish) || !/^A/.test(finish) ? FINISH[finish][0] : finish === 'A2S' ? FINISH.A2S[0] : `${FINISH[finish][0]} (${finish})`);
const DARK = [0.03, 0.03, 0.035, 0.7];

// The largest size of the recess for each bit, as in the other screws of the library.
const RECESS = { TX10: 2.8, TX15: 3.35, TX20: 3.95, TX25: 4.5, TX30: 5.6, TX40: 6.75, TX45: 7.9, TX50: 8.95, PZ1: 3, PZ2: 4.6, PZ3: 6.6 };

const SITE = 'https://www.heco-schrauben.de/';
const page = (name, slug, use) => ({ name: `HECO-Schrauben, ${name}`, url: `${SITE}pdp/${slug}`, consulted: READ, use });
const SEARCH = { name: 'HECO-Schrauben, zoeken in het assortiment', url: `${SITE}search`, consulted: READ, use: 'De maten die er zijn, met artikelnummer, bit, uitvoering en aantal per doos' };
const SIZES = 'Kopdiameter, draadlengte, bit en uitvoering';

const choice = (name, nl, en, choices) => ({ name, kind: 'choice', unit: '1', role: 'fixed', choices, names: T(nl, en) });
const mm = (name, symbol, nl, en, more) => size(name, symbol, nl, en, more);
const [LD2, P2] = [mm('ld2', 'l_d2', 'Lengte van de tweede draad', 'Length of the second thread'), mm('p2', 'p_2', 'Spoed van de tweede draad', 'Pitch of the second thread')];
const D0 = mm('d0', 'd_0', 'Boorgat', 'Drill hole');
const METRIC = [mm('dm', 'd_m', 'Metrische draad', 'Metric thread'), mm('lm', 'l_m', 'Lengte van de metrische draad', 'Length of the metric thread')];
const BASE = [
  mm('d', 'd', 'Diameter', 'Diameter', { ifc: 'NominalDiameter' }), mm('l', 'l', 'Lengte', 'Length', { ifc: 'NominalLength' }), mm('ld', 'l_d', 'Draadlengte', 'Thread length'),
  mm('dk', 'd_k', 'Kopdiameter', 'Head diameter'), mm('k', 'k', 'Kophoogte', 'Head height'), mm('di', 'd_1', 'Kerndiameter', 'Core diameter'), mm('ds', 'd_s', 'Schachtdiameter', 'Shank diameter'), mm('p', 'p', 'Spoed', 'Pitch'),
  mm('a', 'a', 'Grootste maat uitsparing of sleutelwijdte', 'Largest size of the recess or width across flats'),
];
const PIECES = { name: 'doos', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: T('Aantal per doos', 'Pieces in a box') };

// --- Parts of a screw ------------------------------------------------------------------------------------------
const M = '=material';
const texts = (n) => ({ ...n, inputs: n.inputs.map((i) => (i.text?.startsWith('=') ? { name: i.name, expression: i.text.slice(1) } : i)) });
const screw = (head, drive, more = {}, id = 'schroef') => {
  const { blunt, ...values } = more;
  const made = node(id, 'screw', { d: 'd', core: 'di', shank: 'ds', dk: 'dk', k: 'k', length: 'l', thread: 'ld', pitch: 'p', size: 'a', ...values }, { material: M, head, drive });
  return { ...made, inputs: [...made.inputs, ...(blunt ? [{ name: 'blunt', expression: 'true' }] : [])] };
};
/** A threaded body without a head of its own: other parts cover the small disc at its start. */
const body = (length, more = {}) => screw('cylinder', 'socket', { dk: 'd + 0.1', k: 0.5, length, thread: `min(ld, ${length} - 0.5)`, size: 1, blunt: true, ...more });
const turned = (id, section, more = {}) => node(id, 'turn', { section, ...more }, { material: M });
/** A second thread on the shank: at most n ridges, of which those beyond its length fold away to nothing. */
const second = (n, { from = 'k', d = 'd', length = 'ld2' } = {}) => {
  const [end, low] = [`${from} + ${length}`, 'ds / 2 + 0.03'];
  const at = (i, f) => `if(${from} + ${i + 1} * p2 <= ${end} + 0.01, ${from} + ${round(i + f)} * p2, ${end})`;
  const high = (i) => `if(${from} + ${i + 1} * p2 <= ${end} + 0.01, ${d} / 2, ${low})`;
  return turned('draad-2', [[from, 0], [end, 0], [end, low], ...Array.from({ length: n }, (_, i) => n - 1 - i).flatMap((i) => [[at(i, 0.9), low], [at(i, 0.55), high(i)], [at(i, 0.2), low]]), [from, low]]);
};
/** The low dome of a raised head, round the recess. */
const DOME = turned('bolling', [[0, 'a / 2 + 0.12'], [0, 'dk / 2 - 0.02'], ['-0.055 * dk', '0.36 * dk'], ['-0.09 * dk', 'a / 2 + 0.12']]);
/** The hole in the recess for a cover cap. */
const CAP = node('gat', 'turn', { section: [[-0.03, 0], ['0.6 * k', 0], ['0.6 * k', 'dg / 2'], [-0.03, 'dg / 2']] }, { material: M });
/** A shape across the screw, drawn out along it: as a part of the screw it keeps the drawing of the thread. */
const across = (id, corners, x0, length) => [node(`${id}-vorm`, 'outline', { loops: corners }), node(id, 'prism', { x0, length }, { profile: `${id}-vorm`, material: M, ifc: 'IfcMechanicalFastener' })];
/** The star of a bit, seen along the screw. */
const star = (id, a, x0, length) => across(id, Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24).map((t) => [`${(Math.cos(t) * (0.4325 + 0.0675 * Math.cos(6 * t))).toFixed(5)} * (${a})`, `${(Math.sin(t) * (0.4325 + 0.0675 * Math.cos(6 * t))).toFixed(5)} * (${a})`]), x0, length);
const hexagon = (id, x0, k, sw) => node(id, 'hexHead', { x0, k, sw }, { material: M, ifc: 'IfcMechanicalFastener' });
/** Metric thread before the start of the screw. */
const bolt = (x0) => turned('metrische-draad', [[x0, 0], [`${x0} + lm`, 0], [`${x0} + lm`, 'dm / 2'], [x0, 'dm / 2']], { thread: 'dm' });
const collar = (id, x0, t, r, bore = 0) => turned(id, [[x0, bore], [`${x0} + ${t}`, bore], [`${x0} + ${t}`, r], [x0, r]]);

// --- Sentences -------------------------------------------------------------------------------------------------
export const ENGLISH = {
  [SEARCH.use]: 'The sizes there are, with the article number, bit, finish and pieces in a box',
  [SIZES]: 'Head diameter, thread length, bit and finish',
};
const say = (nl, en) => { ENGLISH[nl] = en; return nl; };
const NOTE = {
  guess: say('De kophoogte, de kern, de schacht, de spoed en de uitsparing in de kop staan niet op de productpagina en zijn een voorbeeld.', 'The head height, the core, the shank, the pitch and the recess in the head are not on the product page and are an example.'),
  thread: say('De draadlengte is voor een deel van de maten opgegeven; de andere volgen dezelfde lijn.', 'The thread length is given for part of the sizes; the others follow the same line.'),
  head: say('De kopdiameter is per diameter bij een of enkele lengten gelezen.', 'The head diameter was read for each diameter at one or a few lengths.'),
  under: say('De lengte telt vanaf de onderkant van de kop; dat is afgeleid uit de draadlengte.', 'The length counts from the underside of the head; that is inferred from the thread length.'),
  underSure: say('De lengte telt vanaf de onderkant van de kop.', 'The length counts from the underside of the head.'),
  drive: say('HD is de aandrijving van de maker, die op een gewone TX-bit van dezelfde maat past.', 'HD is the drive of the maker, which takes a common TX bit of the same size.'),
  cross: say('De kruiskop is een PZ; de fijne extra groeven daarvan zijn niet getekend.', 'The cross recess is a PZ; its fine extra grooves are not drawn.'),
  varied: say('De maker noemt de draad variabel, met een spoed die verloopt; getekend is een vaste spoed.', 'The maker calls the thread variable, with a changing pitch; it is drawn with a fixed pitch.'),
  old: say('De naam HECO-FIX-plus staat als zoekwoord bij deze schroef; de site van de maker noemt nu alleen HECO-TOPIX-plus.', 'The name HECO-FIX-plus is a search word for this screw; the site of the maker now names HECO-TOPIX-plus only.'),
  second: say('De tweede draad is met losse ringen getekend, in plaats van een doorlopende spiraal.', 'The second thread is drawn as separate rings, instead of a continuous spiral.'),
  concrete: say('De scherpe tanden in de draad zijn niet getekend.', 'The sharp teeth in the thread are not drawn.'),
  drill: say('Het boorgat is dat van de productpagina.', 'The drill hole is that of the product page.'),
  star: say('De TX in de zeskantkop is als een donker vlak getekend.', 'The TX recess in the hexagon head is drawn as a dark face.'),
  pockets: say('De freesvakken onder de kop zijn niet getekend.', 'The milling pockets under the head are not drawn.'),
  shape: say('De vorm van de kop is een voorbeeld.', 'The shape of the head is an example.'),
};
const FASTENER = { folder: 'bevestigingsmiddelen', category: 'fasteners', classification: [IFC('IfcMechanicalFastener'), NLSFB('Hangt af van de plaats en de toepassing in het gebouw.')] };

/**
 * One product line. `of` gives the sizes of a row that the article does not name itself: ld, dk, k, di, ds, p
 * and more. `parts` are its nodes, `dark` those that show as a hole, `extra` the parameters beside the usual ones.
 */
function line(id, key, brand, [nl, en], [what, whatEn], pages, of, parts, notes, { words = [], extra = [], preview, dark = [] } = {}) {
  const rows = read(key);
  const [sources, ids] = [[...pages, SEARCH], new Map()];
  const nodes = parts.flat(9).map(texts);
  const drives = new Set(rows.map((r) => (r.bit.startsWith('PZ') ? 'phillips' : 'torx')));
  const mixed = drives.size > 1;
  const steels = [...new Set(rows.map((r) => FINISH[r.finish][2]))];
  const types = rows.map((r) => {
    const made = of(r);
    const { k } = made;
    const sw = /^SW/.test(r.bit) ? Number(r.bit.slice(2)) : r.bit === 'E8' ? 7.5 : RECESS[r.bit] ?? made.a;
    const values = { d: r.d, l: r.l, ...made, k: round(k), a: made.a ?? sw, ...(r.bit !== '-' ? { bit: made.bit ?? r.bit } : {}), uitvoering: label(r.finish), material: FINISH[r.finish][2], doos: Math.min(...r.boxes), ...(mixed ? { aandrijving: r.bit.startsWith('PZ') ? 'phillips' : 'torx' } : {}) };
    const plain = `${r.d}x${r.l}-${r.finish}`.toLowerCase().replaceAll('.', '-');
    const own = ids.has(plain) ? `${plain}-${r.bit.toLowerCase()}` : plain;
    ids.set(own, true);
    const bit = r.bit === '-' ? '' : `, ${values.bit}`;
    const colour = FINISH[r.finish][3];
    return {
      ...type(`${brand} ${comma(r.d)} x ${r.l}, ${nl}${bit}, ${FINISH[r.finish][0]}`, `${brand} ${r.d} x ${r.l}, ${en}${bit}, ${FINISH[r.finish][1]}`, values, [...new Set([`${r.d}x${r.l}`, `${comma(r.d)}x${r.l}`, ...(Number.isInteger(r.d) ? [`${r.d},0x${r.l}`] : []), ...r.articles, brand, 'HECO', ...words])], own),
      product: { manufacturer: 'HECO', article: r.articles.join(' / ') },
      packages: r.boxes.map((n) => ({ id: `doos-${n}`, unit: 'doos', quantity: n, source: SEARCH, name: [`Doos van ${n} stuks`, `Box of ${n}`] })),
      colours: Object.fromEntries(nodes.filter((n) => n.inputs.some((i) => i.name === 'material')).map((n) => [n.id, dark.includes(n.id) ? DARK : colour])),
    };
  });
  const bits = [...new Set(types.map((t) => t.values.bit).filter(Boolean))];
  const middle = types[Math.floor(types.length / 2)].id;
  return {
    id: `heco-${id}`, name: [`${brand}, ${nl}`, `${brand}, ${en}`], text: [what, whatEn], ...FASTENER, material: steels[0], lod: 400, preview: preview ?? middle,
    parameters: [...BASE, ...(bits.length ? [choice('bit', 'Bit of sleutel', 'Bit or wrench', bits)] : []), ...(mixed ? [choice('aandrijving', 'Aandrijving', 'Drive', ['torx', 'phillips'])] : []), choice('uitvoering', 'Uitvoering', 'Finish', [...new Set(types.map((t) => t.values.uitvoering))]), madeOf(steels), PIECES, ...extra],
    nodes, types, sources,
    note: [NOTE.guess, ...notes].join(' '),
  };
}

// --- Sizes of the wood screws --------------------------------------------------------------------------------------
// The core, the shank and the pitch follow the diameter in one ratio, as other screws of this kind do.
const wood = (d) => ({ di: round(0.64 * d), ds: round(0.74 * d), p: round(0.56 * d) });
const TOPIX = 'HECO-TOPIX-plus';
const SINK = { 2.5: 4.9, 3: 5.9, 3.5: 7.3, 4: 7.9, 4.5: 8.9, 5: 9.6, 6: 11.7, 8: 14.8, 10: 18.5 };
/** The height of a countersunk head of 90 degrees with a small straight rim. */
const sunk = (d, dk, ds = 0.74 * d) => (dk - ds) / 2 + 0.25;
/** How much of the length has no thread on a full thread: the read sizes, longer screws more. */
const FREE = { 2.5: 3, 3: 4, 3.5: 4, 4: 5, 4.5: 5, 5: 6, 6: 6, 8: 10, 10: 12 };
const full = (d, l) => l - (d >= 8 && l >= 450 ? (d === 8 ? 35 : 40) : d === 8 && l >= 340 ? 30 : d >= 8 && l >= 220 ? 20 : FREE[d]);
/** A partial thread is 0.6 times the length, up to a longest one for each diameter. */
const MOST = { 5: 60, 6: 72, 8: 100, 10: 100 };
const partial = (d, l) => (d >= 8 && l >= 160 ? 100 : Math.min(round(0.6 * l), MOST[d] ?? 1000));
const least = (l, k, ld) => round(Math.min(ld, l - k - 0.05));
const headed = (dkOf, kOf, ldOf, more = () => ({})) => (r) => {
  const dk = dkOf(r);
  const k = kOf(r, dk);
  return { dk, k, ...wood(r.d), ld: least(r.l, k, ldOf(r)), ...more(r) };
};
const flat = (dkOf, ldOf) => headed(dkOf, (r, dk) => sunk(r.d, dk), ldOf);
const sink = (r) => (r.d === 10 && r.l >= 450 ? 16.5 : SINK[r.d]);
const isHead = (h) => [screw(h, 'torx')];
const mixedHead = (h, more = {}) => [screw(h, '=aandrijving', more)];
const cross = (h) => [screw(h, 'phillips')];
const chip = ['spaanplaatschroef', 'houtschroef'];
const OLD = [...chip, 'HECO-FIX-plus'];

const WOOD = [
  line('topix-verzonken-voldraad', 'SV', TOPIX, ['verzonken kop, voldraad', 'countersunk head, full thread'], ['Schroef voor hout en plaatmateriaal met verzonken kop, draad tot onder de kop en een TX-aandrijving.', 'Screw for timber and boards with a countersunk head, a thread up to the head and a TX drive.'],
    [page('HECO-TOPIX-plus verzonken kop voldraad', 'heco-topix-plus-senkkopf-vollgewinde-heco-drive-tx_4019787623025_62302', SIZES), page('HECO-TOPIX-plus 10 x 800', 'heco-topix-plus-senkkopf-vollgewinde-heco-drive-tx_4019787620895_62089', SIZES)],
    flat(sink, (r) => full(r.d, r.l)), isHead('countersunk'), [NOTE.head, NOTE.thread, NOTE.varied, NOTE.pockets, NOTE.drive, NOTE.old], { words: [...OLD, 'volle draad'], preview: '5x60-a3k' }),
  line('topix-verzonken-voldraad-pz', 'SP', TOPIX, ['verzonken kop, voldraad, kruiskop', 'countersunk head, full thread, cross recess'], ['Schroef voor hout en plaatmateriaal met verzonken kop, draad tot onder de kop en een kruiskop.', 'Screw for timber and boards with a countersunk head, a thread up to the head and a cross recess.'],
    [page('HECO-TOPIX-plus verzonken kop voldraad kruiskop', 'heco-topix-plus-senkkopf-vollgewinde-pozi-drive_4019787600019_60001', SIZES)], flat(sink, (r) => full(r.d, r.l)), cross('countersunk'), [NOTE.head, NOTE.thread, NOTE.varied, NOTE.pockets, NOTE.cross, NOTE.old], { words: [...OLD, 'pozidriv', 'volle draad'], preview: '4x40-a2' }),
  line('topix-verzonken-deeldraad', 'ST', TOPIX, ['verzonken kop, deeldraad', 'countersunk head, partial thread'], ['Schroef voor hout met verzonken kop en een gladde schacht, die twee delen naar elkaar toe trekt.', 'Screw for timber with a countersunk head and a plain shank, that pulls two parts together.'],
    [page('HECO-TOPIX-plus 8 x 200', 'heco-topix-plus-senkkopf-teilgewinde-heco-drive-tx_4019787613156_61315', SIZES), page('HECO-TOPIX-plus 6 x 300', 'heco-topix-plus-senkkopf-teilgewinde-heco-drive-tx_4019787622776_62277', SIZES), page('HECO-TOPIX-plus 10 x 500', 'heco-topix-plus-senkkopf-teilgewinde-heco-drive-tx_4019787616140_61614', SIZES)],
    flat(sink, (r) => partial(r.d, r.l)), isHead('countersunk'), [NOTE.head, NOTE.thread, NOTE.pockets, NOTE.drive, NOTE.old], { words: [...OLD, 'constructieschroef', 'houtbouwschroef'], preview: '8x200-a3k' }),
  line('topix-verzonken-deeldraad-pz', 'SQ', TOPIX, ['verzonken kop, deeldraad, kruiskop', 'countersunk head, partial thread, cross recess'], ['Schroef voor hout met verzonken kop, een gladde schacht en een kruiskop.', 'Screw for timber with a countersunk head, a plain shank and a cross recess.'],
    [page('HECO-TOPIX-plus verzonken kop deeldraad kruiskop', 'heco-topix-plus-senkkopf-teilgewinde-pozi-drive_4019787601214_60121', SIZES)], flat(sink, (r) => partial(r.d, r.l)), cross('countersunk'), [NOTE.head, NOTE.thread, NOTE.cross, NOTE.old], { words: [...OLD, 'pozidriv'], preview: '5x80-a3k' }),
  line('topix-kleine-verzonken-kop', 'KS', TOPIX, ['kleine verzonken kop', 'small countersunk head'], ['Dunne schroef met een extra kleine verzonken kop en volle draad, voor beslag en scharnieren.', 'Thin screw with an extra small countersunk head and a full thread, for fittings and hinges.'],
    [page('HECO-TOPIX-plus kleine verzonken kop', 'heco-topix-plus-kleiner-senkkopf-vollgewinde_4019787600460_60046', SIZES)], flat(() => 5, (r) => r.l - 3), cross('countersunk'), [NOTE.thread, NOTE.cross], { words: [...chip, 'scharnierschroef'] }),
  line('topix-verzonken-kopgat', 'KB', TOPIX, ['verzonken kop met gat voor afdekkap', 'countersunk head with a hole for a cover cap'], ['Schroef met een gat in de kruiskop, waar een afdekkapje in klemt.', 'Screw with a hole in the cross recess, in which a cover cap clamps.'],
    [page('HECO-TOPIX-plus met kopgat', 'heco-topix-plus-senkkopf-mit-kopflochbohrung-vollgewinde_4019787609210_60921', say('Kopdiameter, draadlengte, gat in de kop en bit', 'Head diameter, thread length, hole in the head and bit'))],
    headed(sink, (r, dk) => sunk(r.d, dk), (r) => r.l - (r.d >= 5 ? 10 : 8), () => ({ dg: 2.4 })), [cross('countersunk'), CAP], [NOTE.thread, NOTE.cross], { words: [...chip, 'afdekkapje', 'meubelschroef'], extra: [mm('dg', 'd_g', 'Gat voor de afdekkap', 'Hole for the cover cap')], dark: ['gat'] }),
  line('topix-lenskop', 'LI', TOPIX, ['bolverzonken kop, voldraad', 'raised countersunk head, full thread'], ['Roestvaste schroef met een verzonken kop die van boven licht bol is, voor werk dat in het zicht blijft.', 'Stainless steel screw with a countersunk head that is slightly domed on top, for work that stays in view.'],
    [page('HECO-TOPIX-plus bolverzonken kop', 'heco-topix-plus-linsensenkkopf-vollgewinde_4019787620123_62012', SIZES)], flat(sink, (r) => r.l - (r.d === 3.5 ? 4 : FREE[r.d])), [isHead('countersunk'), DOME], [NOTE.thread, NOTE.pockets, NOTE.drive], { words: [...chip, 'lenskop', 'lensverzonken'] }),
  line('topix-bolkop', 'RU', TOPIX, ['bolkop, voldraad', 'round head, full thread'], ['Schroef met een vlak aanliggende bolle kop en volle draad, voor plaatwerk en beslag op hout.', 'Screw with a domed head that bears flat and a full thread, for sheet metal and fittings on timber.'],
    [page('HECO-TOPIX-plus bolkop', 'heco-topix-plus-rundkopf-vollgewinde_4019787626835_62683', SIZES)], headed((r) => (r.d === 3.5 ? 6.9 : SINK[r.d]), (r, dk) => 0.32 * dk, (r) => r.l - ({ 3: 2, 3.5: 2, 4: 2, 4.5: 3, 5: 3, 6: 4 })[r.d]),
    mixedHead('pan', { length: 'l + k' }), [NOTE.thread, NOTE.under, NOTE.varied, NOTE.cross], { words: [...chip, 'panhead', 'rondkopschroef'], preview: '4x30-a3k' }),
  line('topix-achterwandschroef', 'RW', TOPIX, ['achterwandschroef', 'back panel screw'], ['Schroef met een brede platte kop voor dunne achterwanden van kasten.', 'Screw with a wide flat head for the thin back panels of cabinets.'],
    [page('HECO-TOPIX-plus achterwandschroef', 'heco-topix-plus-rueckwandschraube_4019787619776_61977', SIZES)], headed((r) => ({ 3: 8, 3.5: 8.2, 4: 9.2, 4.5: 10.3, 5: 11.8 })[r.d], (r) => ({ 3: 1.9, 3.5: 2.6, 4: 2.8, 4.5: 2.9, 5: 3.4 })[r.d], (r) => r.l - ({ 3: 2, 3.5: 3, 4: 3, 4.5: 3, 5: 4 })[r.d]),
    mixedHead('washer'), [NOTE.thread, NOTE.varied], { words: ['achterwand kast', 'meubelschroef'] }),
  line('topix-glaslatschroef', 'GL', TOPIX, ['glaslatschroef', 'glazing bead screw'], ['Dunne schroef met een kleine bolle kop en deeldraad voor glaslatten.', 'Thin screw with a small domed head and a partial thread for glazing beads.'],
    [page('HECO-TOPIX-plus glaslatschroef', 'heco-topix-plus-glasleistenschraube_4019787616553_61655', SIZES)], flat(() => 5.3, (r) => Math.min(27, round(0.6 * r.l))), [isHead('countersunk'), DOME], [NOTE.thread], { words: ['glaslat', 'glaslatten'] }),
  line('topix-vloerdeelschroef', 'DI', TOPIX, ['vloerdelenschroef, kleine bolle kop', 'floorboard screw, small domed head'], ['Schroef met een kleine kop en volle draad, om houten vloerdelen schuin door de messing vast te zetten.', 'Screw with a small head and a full thread, to fix wooden floorboards at an angle through the tongue.'],
    [page('HECO-TOPIX-plus vloerdelenschroef', 'heco-topix-plus-dielenschraube_4019787607216_60721', SIZES)], flat((r) => ({ 3.5: 5.3, 4: 6.1, 4.5: 6.8 })[r.d], (r) => r.l - (r.d === 3.5 ? 3 : 4)), [isHead('countersunk'), DOME],
    [say('Van 4,5 mm noemt de maker twee kopdiameters, 6,8 en 8,9 mm; getekend is de kleinste.', 'For 4.5 mm the maker names two head diameters, 6.8 and 8.9 mm; the smaller one is drawn.'), NOTE.thread, NOTE.varied], { words: ['vloerdelen', 'plankenvloer', 'dielenschroef'] }),
  line('topix-vloerdeelschroef-cilinderkop', 'DC', TOPIX, ['vloerdelenschroef, cilinderkop', 'floorboard screw, cylindrical head'], ['Roestvaste schroef met een heel kleine cilinderkop voor houten vloerdelen en schroten.', 'Stainless steel screw with a very small cylindrical head for floorboards and matchboarding.'],
    [page('HECO-TOPIX-plus vloerdelenschroef met cilinderkop', 'heco-topix-plus-dielenschraube-zylinderkopf_4019787646550_64655', SIZES)], headed(() => 4.3, () => 3, (r) => r.l - 4), isHead('cylinder'), [NOTE.varied], { words: ['vloerdelen', 'plankenvloer', 'dielenschroef', 'minikop'] }),
  line('topix-beslagschroef', 'BE', TOPIX, ['beslagschroef', 'fittings screw'], ['Schroef met een bolle kop en volle draad tot onder de kop, voor meubel- en raambeslag.', 'Screw with a domed head and a full thread up to the head, for furniture and window fittings.'],
    [page('HECO-TOPIX-plus beslagschroef', 'heco-topix-plus-beschlagschraube_4019787622400_62240', SIZES)], headed((r) => (r.d === 3.5 ? 6.9 : 7.9), (r, dk) => 0.3 * dk, (r) => r.l - (r.d === 3.5 ? 4 : 5)), mixedHead('pan', { length: 'l + k' }), [NOTE.shape, NOTE.thread, NOTE.under], { words: ['hang- en sluitwerk', 'scharnierschroef'] }),
  line('topix-vloerplaatschroef', 'VE', TOPIX, ['vloerplaatschroef', 'floor panel screw'], ['Schroef met verzonken kop voor vloerplaten van spaanplaat of OSB op balken.', 'Screw with a countersunk head for floor panels of chipboard or OSB on joists.'],
    [page('HECO-TOPIX-plus vloerplaatschroef', 'heco-topix-plus-verlegeschraube_4019787607223_60722', SIZES)], flat(sink, (r) => r.l - 5), isHead('countersunk'), [NOTE.thread, NOTE.varied, NOTE.pockets], { words: ['OSB', 'vloerplaat', 'underlayment', 'spaanplaatschroef'] }),
  line('topix-gevelschroef', 'FA', TOPIX, ['gevelschroef', 'facade screw'], ['Roestvaste schroef met een kleine bolverzonken kop voor gevelhout, blank of zwart.', 'Stainless steel screw with a small raised countersunk head for timber cladding, plain or black.'],
    [page('HECO-TOPIX-plus gevelschroef', 'heco-topix-plus-fassadenschraube_4019787617727_61772', SIZES)], flat(() => 7.2, (r) => r.l - (r.d === 5 ? 6 : 5)), [isHead('countersunk'), DOME], [NOTE.thread, NOTE.varied], { words: ['gevelbekleding', 'rabatdelen', 'gevelhout', 'rvs schroef'], preview: '5x60-a2' }),
  line('topix-tcs-voldraad', 'TV', `${TOPIX} TCS`, ['steile kop, voldraad', 'steep head, full thread'], ['Schroef met een spitse verzonken kop van 60 graden, die zonder voorboren in hard plaatmateriaal wegzakt.', 'Screw with a sharp countersunk head of 60 degrees, that sinks into hard boards without pre-drilling.'],
    [page('HECO-TOPIX-plus TCS voldraad', 'heco-topix-plus-tcs-vollgewinde_4019787620970_62097', SIZES)], headed(() => 9.6, () => 5.4, (r) => r.l - 8.5), isHead('countersunk'), [NOTE.thread, NOTE.varied], { words: [...chip, '60 graden kop'], preview: '5x60-a3k' }),
  line('topix-tcs-deeldraad', 'TT', `${TOPIX} TCS`, ['steile kop, deeldraad', 'steep head, partial thread'], ['Schroef met een spitse verzonken kop van 60 graden en een gladde schacht.', 'Screw with a sharp countersunk head of 60 degrees and a plain shank.'],
    [page('HECO-TOPIX-plus TCS deeldraad', 'heco-topix-plus-tcs-teilgewinde_4019787620918_62091', SIZES)], headed(() => 9.6, () => 5.4, (r) => partial(5, r.l)), isHead('countersunk'), [NOTE.thread], { words: [...chip, '60 graden kop'], preview: '5x80-a3k' }),
  line('topix-terrasschroef', 'TB', TOPIX, ['terrasschroef, deeldraad', 'decking screw, partial thread'], ['Roestvaste schroef met verzonken kop en deeldraad voor vlonders en terrasplanken.', 'Stainless steel screw with a countersunk head and a partial thread for decking boards.'],
    [page('HECO-TOPIX-plus terrasschroef deeldraad', 'heco-topix-plus-terrassenbelagschraube-teilgewinde_4019787617550_61755', SIZES)], flat(() => 8.5, (r) => round(0.6 * r.l)), isHead('countersunk'), [NOTE.thread, NOTE.drive], { words: ['vlonderschroef', 'terrasplank', 'rvs schroef'] }),
  line('topix-terrasschroef-kopdraad', 'TU', TOPIX, ['terrasschroef, draad onder de kop', 'decking screw, thread under the head'], ['Roestvaste terrasschroef met een kleine bolle kop en een tweede draad onder de kop, die de plank vasthoudt.', 'Stainless steel decking screw with a small domed head and a second thread under the head, that holds the board.'],
    [page('HECO-TOPIX-plus terrasschroef met kopdraad', 'heco-topix-plus-terrassenbelagschraube-uk-gewinde_4019787617581_61758', say('Kopdiameter en de lengten van beide draden', 'Head diameter and the lengths of both threads'))],
    headed(() => 7, () => 2.6, (r) => (r.l === 40 ? 16 : 0.5 * r.l), (r) => ({ ld2: r.l === 40 ? 9 : 10, p2: 1.8 })), [isHead('countersunk'), DOME, second(6)], [NOTE.thread, NOTE.second], { words: ['vlonderschroef', 'terrasplank', 'rvs schroef', 'fixeerdraad'], extra: [LD2, P2], preview: '5x60-a2' }),
  line('topix-tellerkop-voldraad', 'KV', TOPIX, ['tellerkop, voldraad', 'flange head, full thread'], ['Schroef met een brede tellerkop en volle draad, voor plaat en beslag op constructiehout.', 'Screw with a wide flange head and a full thread, for boards and fittings on structural timber.'],
    [page('HECO-TOPIX-plus tellerkop voldraad 6 mm', 'heco-topix-plus-tellerkopf-vollgewinde_4019787610131_61013', SIZES), page('HECO-TOPIX-plus tellerkop voldraad 10 mm', 'heco-topix-plus-tellerkopf-vollgewinde_4019787614757_61475', SIZES)],
    headed((r) => ({ 6: 14, 8: 18, 10: 22.5 })[r.d], (r) => ({ 6: 3.9, 8: 5.2, 10: 6.5 })[r.d], (r) => r.l - ({ 6: 4, 8: 6, 10: 7 })[r.d]), isHead('washer'), [NOTE.thread, NOTE.varied], { words: ['tellerkopschroef', 'constructieschroef'], preview: '8x100-a2' }),
  line('topix-tellerkop-deeldraad', 'KT', TOPIX, ['tellerkop, deeldraad', 'flange head, partial thread'], ['Constructieschroef met een brede tellerkop en een gladde schacht, die geen volgring nodig heeft.', 'Structural screw with a wide flange head and a plain shank, that needs no washer.'],
    [page('HECO-TOPIX-plus tellerkop 6 x 300', 'heco-topix-plus-tellerkopf-teilgewinde_4019787622882_62288', SIZES), page('HECO-TOPIX-plus tellerkop 10 x 200', 'heco-topix-plus-tellerkopf-teilgewinde_4019787615273_61527', SIZES)],
    headed((r) => ({ 6: 14, 8: 18, 10: 22.5 })[r.d], (r) => ({ 6: 3.9, 8: 5.2, 10: 6.5 })[r.d], (r) => partial(r.d, r.l)), isHead('washer'), [NOTE.thread], { words: ['tellerkopschroef', 'constructieschroef', 'houtbouwschroef'], preview: '8x200-a3k' }),
  line('topix-tellerkop-xl', 'XL', TOPIX, ['extra brede tellerkop', 'extra wide flange head'], ['Constructieschroef met een extra brede tellerkop, die een groter deel van het hout aandrukt.', 'Structural screw with an extra wide flange head, that presses on a larger part of the timber.'],
    [page('HECO-TOPIX-plus tellerkop XL', 'heco-topix-plus-tellerkopf-xl-teilgewinde_4019787612937_61293', SIZES)], headed(() => 22.5, () => 5.6, (r) => partial(r.d, r.l)), isHead('washer'), [NOTE.thread], { words: ['tellerkopschroef', 'constructieschroef', 'XL'], preview: '8x200-a3k' }),
  line('topix-paalschroef', 'PF', TOPIX, ['schroef voor paalhouders', 'post base screw'], ['Korte schroef met tellerkop en een laag voor buiten, om paalhouders en hekwerk op hout vast te zetten.', 'Short flange head screw with a coating for outdoor use, to fix post bases and fences to timber.'],
    [page('HECO-TOPIX-plus paalschroef', 'heco-topix-plus-pfostenschraube_4019787610162_61016', SIZES)], headed((r) => ({ 6: 14, 8: 18 })[r.d], (r) => ({ 6: 3.9, 8: 5.2 })[r.d], (r) => r.l - ({ 6: 4, 8: 6 })[r.d]), isHead('washer'), [NOTE.thread, NOTE.varied], { words: ['paalhouder', 'paaldrager', 'schuttingpaal'] }),
  line('topix-verbinderschroef', 'VB', TOPIX, ['verbinderschroef, tellerkop', 'connector screw, flange head'], ['Zware schroef met tellerkop en volle draad voor stalen houtverbinders.', 'Heavy flange head screw with a full thread for steel timber connectors.'],
    [page('HECO-TOPIX-plus verbinderschroef', 'heco-topix-plus-verbinderschraube-tellerkopf_4019787614955_61495', SIZES)], headed(() => 22.5, () => 6.5, (r) => r.l - 10), isHead('washer'), [NOTE.thread], { words: ['houtverbinder', 'constructieschroef'] }),
];
const HEXED = [mm('a2', 'a_2', 'Grootste maat van de TX', 'Largest size of the TX recess')];
const hexed = (ldOf) => (r) => ({ dk: r.d === 8 ? 13 : 15, k: r.d === 8 ? 5.5 : 6.5, ...wood(r.d), ld: ldOf(r), a2: 6.75, bit: `${r.bit} / TX40` });
const DARK_STAR = star('uitsparing', 'a2', -0.06, 0.2);
WOOD.push(
  line('topix-zeskantkop-voldraad', 'SX', TOPIX, ['zeskantkop met TX, voldraad', 'hexagon head with TX, full thread'], ['Schroef met een zeskantkop waar ook een TX-bit in past, met volle draad.', 'Screw with a hexagon head that also takes a TX bit, with a full thread.'],
    [page('HECO-TOPIX-plus zeskantkop voldraad', 'heco-topix-plus-kombisechskantkopf-vollgewinde_4019787614863_61486', SIZES)], hexed((r) => r.l - (r.d === 8 ? 8 : 10)), [screw('hex', 'hexagon', { length: 'l + k' }), DARK_STAR], [NOTE.star, NOTE.thread, NOTE.under], { words: ['houtdraadbout', 'zeskantkop', 'combikop'], extra: HEXED, dark: ['uitsparing'] }),
  line('topix-zeskantkop-deeldraad', 'SY', TOPIX, ['zeskantkop met TX, deeldraad', 'hexagon head with TX, partial thread'], ['Schroef met een zeskantkop waar ook een TX-bit in past, met een gladde schacht.', 'Screw with a hexagon head that also takes a TX bit, with a plain shank.'],
    [page('HECO-TOPIX-plus zeskantkop deeldraad', 'heco-topix-plus-kombisechskantkopf-teilgewinde_4019787615044_61504', SIZES)], hexed((r) => round(0.6 * r.l)), [screw('hex', 'hexagon', { length: 'l + k' }), DARK_STAR], [NOTE.star, NOTE.thread, NOTE.under], { words: ['houtdraadbout', 'zeskantkop', 'combikop'], extra: HEXED, dark: ['uitsparing'] }),
  line('topix-cilinderkop-voldraad', 'ZY', TOPIX, ['cilinderkop, voldraad', 'cylindrical head, full thread'], ['Lange constructieschroef met volle draad en een kleine cilinderkop die in het hout verdwijnt, voor verbinden en versterken.', 'Long fully threaded structural screw with a small cylindrical head that sinks into the timber, for joining and reinforcing.'],
    [page('HECO-TOPIX-plus cilinderkop 8 x 600', 'heco-topix-plus-zylinderkopf-vollgewinde_4019787620826_62082', SIZES), page('HECO-TOPIX-plus cilinderkop 8 x 120', 'heco-topix-plus-zylinderkopf-vollgewinde_4019787619288_61928', SIZES), page('HECO-TOPIX-plus cilinderkop 10 x 500', 'heco-topix-plus-zylinderkopf-vollgewinde_4019787620734_62073', SIZES)],
    headed((r) => ({ 6: 9, 8: r.l >= 450 ? 10 : 12, 10: 14 })[r.d], (r) => ({ 6: 5.5, 8: 7, 10: 8.5 })[r.d], (r) => (r.d === 6 ? r.l - 6 : r.l >= 450 ? r.l - (r.d === 8 ? 35 : 40) : r.l - (r.d === 8 ? 8 : 10))), isHead('cylinder'), [NOTE.head, NOTE.thread], { words: ['voldraadschroef', 'constructieschroef', 'versterkingsschroef'], preview: '8x200-a3k' }),
  line('topix-combiconnect', 'CC', `${TOPIX} CombiConnect`, ['cilinderkop, twee draden', 'cylindrical head, two threads'], ['Constructieschroef met een kleine cilinderkop en twee draden met een verschillende spoed, die een balk aan een andere vasttrekt.', 'Structural screw with a small cylindrical head and two threads of different pitch, that pulls one beam to another.'],
    [page('CombiConnect 6,5 x 130', 'heco-topix-plus-combiconnect-cc_4019787612241_61224', SIZES), page('CombiConnect 8,5 x 400', 'heco-topix-plus-combiconnect-cc_4019787614665_61466', SIZES)],
    headed((r) => (r.d === 6.5 ? 9 : 12), (r) => (r.d === 6.5 ? 5 : 6), (r) => Math.min(182, (r.l - 10) / 2), (r) => ({ ld2: Math.min(182, (r.l - 10) / 2), p2: round(0.5 * r.d) })), [isHead('cylinder'), second(43)], [NOTE.thread, NOTE.second], { words: ['CC', 'dubbeldraadschroef', 'hoofd- en nevenligger'], extra: [LD2, P2], preview: '8-5x190-a3k' }),
  line('topix-therm', 'TH', `${TOPIX} Therm`, ['verzonken kop, voor dakisolatie', 'countersunk head, for roof insulation'], ['Lange schroef met een tweede draad onder de kop, die een tengel op afstand houdt boven een isolatielaag.', 'Long screw with a second thread under the head, that holds a batten clear above a layer of insulation.'],
    [page('HECO-TOPIX-plus Therm 8 x 300', 'heco-topix-plus-therm_4019787613705_61370', SIZES), page('HECO-TOPIX-plus Therm 8 x 200', 'heco-topix-plus-therm_4019787613101_61310', SIZES), page('HECO-TOPIX-plus Therm 10 x 380', 'heco-topix-plus-therm_4019787615952_61595', SIZES)],
    headed(() => 14.8, (r, dk) => sunk(r.d, dk), (r) => (r.l <= 200 ? 70 : 100), (r) => ({ ld2: 60, p2: round(0.6 * r.d) })), [isHead('countersunk'), second(13)], [NOTE.thread, NOTE.pockets, NOTE.second], { words: ['isolatieschroef', 'tengelschroef', 'dakisolatie', 'sarking'], extra: [LD2, P2], preview: '8x280-a3k' }),
  line('topix-t-solar', 'SO', `${TOPIX} T-Solar`, ['tellerkop, voor zonnepanelen', 'flange head, for solar panels'], ['Roestvaste schroef met tellerkop en een draad onder de kop, die een dakhaak door isolatie heen vastzet.', 'Stainless steel flange head screw with a thread under the head, that fixes a roof hook through insulation.'],
    [page('HECO-TOPIX-plus T-Solar', 'heco-topix-plus-t-solar_4019787633741_63374', SIZES)], headed(() => 18, () => 5.2, (r) => (r.l === 180 ? 72 : 100), () => ({ ld2: 60, p2: 4.8 })), [isHead('washer'), second(13)], [NOTE.thread, NOTE.second], { words: ['zonnepanelen', 'dakhaak', 'isolatieschroef', 'PV'], extra: [LD2, P2] }),
  line('ufix-mdf', 'UF', 'HECO-UFIX', ['mdf-schroef', 'MDF screw'], ['Schroef met een kleine verzonken kop en deeldraad voor mdf en harde platen, zonder dat de rand splijt.', 'Screw with a small countersunk head and a partial thread for MDF and hard boards, without splitting the edge.'],
    [page('HECO-UFIX mdf-schroef', 'heco-ufix-mdf-schraube_4019787479806_47980', SIZES)], flat(() => 7.3, (r) => round(0.7 * r.l)), isHead('countersunk'), [NOTE.thread, say('De kopdiameter van 4,5 mm is niet gelezen en gelijk gehouden aan die van 3,5 en 4 mm.', 'The head diameter of 4.5 mm was not read and is kept equal to that of 3.5 and 4 mm.')], { words: ['mdf', 'meubelplaat', 'spaanplaatschroef'] }),
  line('wt-dubbeldraad', 'WT', 'HECO WT', ['dubbeldraadschroef', 'double threaded screw'], ['Schroef met twee draden met een glad stuk ertussen, voor houtverbindingen onder een hoek.', 'Screw with two threads and a plain part between them, for timber joints at an angle.'],
    [page('WT 6,5 x 90', 'wt-doppelgewindeschraube_4019787506625_50662', SIZES), page('WT 8,2 x 330', 'wt-doppelgewindeschraube_4019787534055_53405', SIZES), page('WT 5 x 60', 'wt-doppelgewindeschraube_4019787592802_59280', SIZES)],
    headed((r) => ({ 4.5: 7, 5: 7, 6.5: 8, 8.2: 10 })[r.d], (r) => ({ 4.5: 3.4, 5: 3.4, 6.5: 3.6, 8.2: 4.8 })[r.d], (r) => (r.d <= 5 ? 17 : r.d === 6.5 ? (r.l === 65 ? 34 : r.l === 160 ? 70 : round(41 + ((r.l - 90) * 59) / 130)) : round(70 + ((r.l - 160) * 70) / 170)),
      (r) => ({ ld2: r.d <= 5 ? 17 : r.d === 6.5 ? (r.l === 65 ? 27 : r.l === 160 ? 65 : round(39 + ((r.l - 90) * 56) / 130)) : round(65 + ((r.l - 160) * 70) / 170), p2: round(0.5 * r.d) })), [isHead('cylinder'), second(33)], [NOTE.thread, NOTE.second], { words: ['WT-T', 'dubbeldraadschroef', 'hoofd- en nevenligger'], extra: [LD2, P2], preview: '8-2x190-a3k' }),
  line('wr-voldraad', 'WR', 'HECO WR', ['voldraadschroef, verzonken kop', 'fully threaded screw, countersunk head'], ['Zware, lange voldraadschroef voor het versterken van gelamineerde liggers en CLT.', 'Heavy, long fully threaded screw for reinforcing glued laminated beams and CLT.'],
    [page('HECO WR 9 x 250', 'heco-wr-spezial-vollgewindeschraube_4019787588355_58835', SIZES), page('HECO WR 13 x 400', 'heco-wr-spezial-vollgewindeschraube_4019787533348_53334', SIZES)], flat((r) => (r.d === 9 ? 14 : 22), (r) => r.l - 20), isHead('countersunk'), [NOTE.thread], { words: ['WR-T', 'voldraadschroef', 'versterkingsschroef', 'CLT', 'glulam'], preview: '9x250-dur' }),
);

// --- Dowel, rod and studs for timber ---------------------------------------------------------------------------------
/** Two cutting lips round the axis: a disc that is narrow one way. */
const lips = (r) => Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).map((t) => [Math.cos(t), Math.sin(t), 0.52 + 0.48 * Math.abs(Math.cos(t)) ** 3]).map(([c, s, f]) => [`${(c * f).toFixed(5)} * (${r})`, `${(s * f).toFixed(5)} * (${r})`]);
WOOD.push(
  line('ws-stabduevel', 'WS', 'HECO WS', ['zelfborende stiftdeuvel', 'self-drilling dowel'], ['Stiftdeuvel met een boorpunt, die in een keer door hout en ingesloten staalplaten boort.', 'Dowel with a drill point, that drills through timber and the steel plates inside it in one go.'],
    [page('HECO WS 7 x 73', 'heco-ws-selbstbohrender-stabduebel_4019787533423_53342', say('Diameters, beide draadlengten, vorm van de kop en de boorpunt', 'Diameters, both thread lengths, shape of the head and the drill point'))],
    () => ({ dk: 10.7, k: 5, di: 5.6, ds: 6.98, p: 2.2, ld: 14, ld2: 20, p2: 2.6, d2: 8.2, lb: 9 }),
    [screw('cylinder', 'torx', { length: 'l - lb', blunt: true }), second(8, { d: 'd2' }), across('boorpunt', lips('0.47 * d'), 'l - lb - 0.5', 'lb - 2'), turned('boortip', [['l - 2.6', 0], ['l', 0], ['l', 0.15], ['l - 2.6', '0.26 * d']])],
    [say('De buitendiameter van de draad onder de kop en de vorm van de boorpunt zijn een voorbeeld.', 'The outer diameter of the thread under the head and the shape of the drill point are an example.'), say('Welke van de twee draden onder de kop zit is niet opgegeven; aangenomen is die van 20 mm.', 'Which of the two threads sits under the head is not given; the one of 20 mm is assumed.'), NOTE.second],
    { words: ['stiftdeuvel', 'staafdeuvel', 'stabdübel', 'WS-T-7'], extra: [LD2, P2, mm('d2', 'd_2', 'Diameter van de draad onder de kop', 'Diameter of the thread under the head'), mm('lb', 'l_b', 'Lengte van de boorpunt', 'Length of the drill point')], preview: '7x133-a2k' }),
  line('vb-hout-beton', 'HB', 'HECO-VB', ['hout-betonschroef', 'timber-concrete screw'], ['Schroef voor vloeren van hout en beton: de draad zit in de balk en de kop steekt in de betonlaag.', 'Screw for floors of timber and concrete: the thread is in the joist and the head stands in the concrete layer.'],
    [page('HECO-VB 7,5 x 100', 'heco-vb-holz-beton-verbundschraube_4019787588416_58841', SIZES), page('HECO-VB 7,5 x 165', 'heco-vb-holz-beton-verbundschraube_4019787588423_58842', SIZES)],
    (r) => ({ dk: 12, k: 2.5, ...wood(7.5), ld: r.l === 100 ? 95 : 135, hs: 4 }), [body('l - hs', { dk: 'dk', k: 'k', thread: 'min(ld, l - hs - k)' }), star('kop', 'a', '-hs', 'hs + 0.2')], [NOTE.shape, say('De kop heeft een buiten-TX van maat E8.', 'The head has an external TX of size E8.')], { words: ['verbundschraube', 'hout-betonvloer', 'verbindingsschroef', 'E8'], extra: [mm('hs', 'h_s', 'Hoogte van de ster op de kop', 'Height of the star on the head')] }),
  line('wb-draadstang', 'WB', 'HECO WB', ['draadstang met houtdraad', 'threaded rod with a wood thread'], ['Stang met houtdraad over bijna de hele lengte en aan het eind een metrische draad, voor versterken en ophangen in dik hout.', 'Rod with a wood thread over almost its whole length and a metric thread at the end, for reinforcing and hanging in thick timber.'],
    [page('HECO WB 16 x 1000', 'heco-wb-gewindestange_4019787643023_64302', say('Draadlengte, metrische draad en boorgat', 'Thread length, metric thread and drill hole')), page('HECO WB 20 x 1000', 'heco-wb-gewindestange_4019787591409_59140', 'Draadlengte, metrische draad en boorgat')],
    (r) => { const [dm, lm, d0] = r.d === 16 ? [12, 80, 12] : [16, 100, 15]; return { dm, lm, d0, ld: r.l - lm, dk: round(r.d + 0.1), k: 0.5, di: d0 - 0.2, ds: d0, p: r.d === 16 ? 7 : 8, a: 1 }; }, [body('l - lm'), bolt('-lm')],
    [NOTE.thread, NOTE.drill, say('De site noemt ook 16 x 450, 16 x 1500 en 20 x 800; daarvan is geen artikel gevonden.', 'The site also names 16 x 450, 16 x 1500 and 20 x 800; no article was found for these.')], { words: ['schroefdraadstang', 'draadeind hout', 'WB-T-20'], extra: [...METRIC, D0], preview: '16x800-a2k' }),
);
ENGLISH['Draadlengte, metrische draad en boorgat'] = 'Thread length, metric thread and drill hole';

// --- Screw anchors for concrete ---------------------------------------------------------------------------------------
const MMS = 'MULTI-MONTI-plus';
const HOLES = { 5: 4, 6: 5, 7.5: 6, 10: 8, 12: 10, 14: 12, 16: 14, 20: 18 };
const LONGEST = { 5: 60, 6: 75, 7.5: 78, 10: 95, 12: 115, 14: 128, 16: 135, 20: 155 };
const anchor = (d) => ({ d0: HOLES[d], di: round(0.95 * HOLES[d]), ds: round(0.99 * HOLES[d]), p: round(0.62 * d) });
const cast = (dk, k, ld, more = {}) => (r) => ({ dk: dk(r), k: k(r), ...anchor(r.d), ld: Math.min(ld(r), LONGEST[r.d]), ...(typeof more === 'function' ? more(r) : more) });
const ANCHOR = [NOTE.concrete, NOTE.thread, NOTE.drill];
const CONCRETE = say('Kopdiameter, draadlengte, boorgat en sleutel', 'Head diameter, thread length, drill hole and wrench');
const under = { length: 'l + k', blunt: true };
const bolted = ['betonschroef', 'schroefanker', 'MMS', 'MMS-plus'];
const CONNECT = say('Draadlengten, metrische draad, boorgat en sleutel', 'Thread lengths, metric thread, drill hole and wrench');
const HEX = (sw) => ({ 8: 5.2, 10: 6.4, 13: 8.2, 15: 9.5, 17: 11, 19: 12, 21: 13.5, 24: 15.5 })[sw];
const wrench = (r) => Number(r.bit.slice(2));
const BLUNT = { blunt: true };
const ANCHORS = [
  line('mms-ss-zeskantkop', 'SS', `${MMS} SS`, ['zeskantkop met flens', 'hexagon head with flange'], ['Betonschroef met zeskantkop en vaste ring, die zonder plug in een geboord gat draait.', 'Concrete screw with a hexagon head and a fixed washer, that turns into a drilled hole without a plug.'],
    [page('MULTI-MONTI-plus SS 7,5 x 60', 'multi-monti-plus-ss-sechskantkopf-mit-angepresster-scheibe_4019787483933_48393', CONCRETE), page('MULTI-MONTI-plus SS 12 x 120', 'multi-monti-plus-ss-sechskantkopf-mit-angepresster-scheibe_4019787484138_48413', CONCRETE), page('MULTI-MONTI-plus SS 20 x 160', 'multi-monti-plus-ss-sechskantkopf-mit-angepresster-scheibe_4019787484237_48423', CONCRETE)],
    cast((r) => ({ 6: 11, 7.5: 14, 10: 19, 12: 22, 14: 26, 16: 30, 20: 38 })[r.d], (r) => HEX(wrench(r)), (r) => r.l - ({ 6: 3, 7.5: 3, 10: 4, 12: 5, 14: 2, 16: 5, 20: 5 })[r.d]), [screw('hex', 'hexagon', under)], [NOTE.underSure, ...ANCHOR], { words: [...bolted, 'zeskantbetonschroef'], extra: [D0], preview: '10x100-a2k' }),
  line('mms-f-verzonken-kop', 'F', `${MMS} F`, ['verzonken kop', 'countersunk head'], ['Betonschroef met verzonken kop, voor delen die vlak moeten blijven.', 'Concrete screw with a countersunk head, for parts that have to stay flush.'],
    [page('MULTI-MONTI-plus F 7,5 x 100', 'multi-monti-plus-f-senkkopf_4019787485173_48517', CONCRETE), page('MULTI-MONTI-plus F 12 x 100', 'multi-monti-plus-f-senkkopf_4019787485333_48533', CONCRETE)],
    cast((r) => ({ 5: 8.7, 6: 11.5, 7.5: 15.5, 10: 19.5, 12: 24 })[r.d], (r) => ({ 5: 2.6, 6: 3.5, 7.5: 5, 10: 6, 12: 7.3 })[r.d], (r) => r.l - ({ 5: 5, 6: 6, 7.5: 8, 10: 9, 12: 11 })[r.d]), [screw('countersunk', 'torx', BLUNT)], ANCHOR, { words: [...bolted, 'kozijnschroef beton'], extra: [D0], preview: '7-5x100-a2k' }),
  line('mms-p-bolkop', 'R', `${MMS} P`, ['bolkop', 'pan head'], ['Betonschroef met een lage bolle kop voor rails, beugels en plaat.', 'Concrete screw with a low domed head for rails, brackets and sheet.'],
    [page('MULTI-MONTI-plus P 6 x 50', 'multi-monti-plus-p-rundkopf_4019787484855_48485', CONCRETE), page('MULTI-MONTI-plus P 7,5 x 50', 'multi-monti-plus-p-rundkopf_4019787484916_48491', CONCRETE)],
    cast((r) => ({ 5: 7.9, 6: 11, 7.5: r.finish === 'A4' ? 13.6 : 14.5, 10: 19.5 })[r.d], (r) => ({ 5: 2.6, 6: 3.4, 7.5: 4.4, 10: 5.8 })[r.d], (r) => (r.d === 7.5 && r.l === 115 ? 78 : r.l - ({ 5: 5, 6: 3, 7.5: 3, 10: 4 })[r.d])), [screw('pan', 'torx', under)], [NOTE.underSure, ...ANCHOR], { words: [...bolted, 'rondkop', 'panhead'], extra: [D0], preview: '7-5x60-a2k' }),
  line('mms-ms-railanker', 'MS', `${MMS} MS`, ['railanker', 'rail anchor'], ['Betonschroef met een extra brede, platte bolle kop die een sleuf in een montagerail overdekt.', 'Concrete screw with an extra wide, low domed head that covers the slot in a mounting rail.'],
    [page('MULTI-MONTI-plus MS', 'multi-monti-plus-ms-montageschienenanker_4019787498272_49827', CONCRETE)], cast(() => 17, () => 3.6, (r) => r.l - 3), [screw('pan', 'torx', under)], [NOTE.underSure, ...ANCHOR], { words: [...bolted, 'montagerail', 'C-rail'], extra: [D0] }),
  line('mms-ks-kabelbeugelschroef', 'KM', `${MMS} KS`, ['kabelbeugelschroef', 'cable clip screw'], ['Kleine betonschroef voor kabelbeugels en zadels.', 'Small concrete screw for cable clips and saddles.'],
    [page('MULTI-MONTI-plus KS', 'multi-monti-plus-ks-kabelschellenschraube_4019787542708_54270', CONCRETE)], cast(() => 7.8, () => 2.8, (r) => r.l - 5), [screw('pan', 'torx', under)], [NOTE.shape, NOTE.under, ...ANCHOR], { words: [...bolted, 'kabelzadel', 'kabelbeugel'], extra: [D0] }),
  line('mms-s-zwaarlastanker', 'SL', `${MMS} S`, ['zwaarlastanker, zeskantkop', 'heavy duty anchor, hexagon head'], ['Korte, dikke betonschroef met zeskantkop zonder flens, voor zware en tijdelijke bevestigingen.', 'Short, thick concrete screw with a hexagon head without flange, for heavy and temporary fixings.'],
    [page('MULTI-MONTI-plus S 16 x 80', 'multi-monti-plus-s-schwerlastanker-sechskantkopf_4019787542746_54274', CONCRETE)], cast(() => 24, () => 12, (r) => r.l - 10), [screw('hex', 'hexagon', under)], [NOTE.under, ...ANCHOR], { words: [...bolted, 'schoorsteun'], extra: [D0] }),
  line('mms-s-muurplaatanker', 'SW', `${MMS} S`, ['muurplaatanker met volgring', 'sill plate anchor with washer'], ['Lange betonschroef met zeskantkop en een losse volgring, die een houten onderregel of muurplaat op beton vastzet.', 'Long concrete screw with a hexagon head and a loose washer, that fixes a timber sole plate or wall plate to concrete.'],
    [page('MULTI-MONTI-plus S 12 x 180', 'multi-monti-plus-s-schwellenanker_4019787484633_48463', CONCRETE)], cast(() => 19, () => 7.5, () => 115, { dr: 44, tr: 4 }), [screw('hex', 'hexagon', under), collar('volgring', 'k', 'tr', 'dr / 2', 'd / 2 + 0.8')],
    [NOTE.under, say('De ring is 44 mm breed, volgens DIN 440; de dikte van 4 mm is een voorbeeld.', 'The washer is 44 mm wide, to DIN 440; its thickness of 4 mm is an example.'), ...ANCHOR], { words: [...bolted, 'onderregel', 'muurplaat', 'stelregel', 'hsb'], extra: [D0, mm('dr', 'd_r', 'Diameter van de volgring', 'Diameter of the washer'), mm('tr', 't_r', 'Dikte van de volgring', 'Thickness of the washer')] }),
  line('mms-ssk-schooranker', 'SSK', `${MMS} SSK`, ['schooranker, zeskantkop met conus', 'prop anchor, hexagon head with cone'], ['Betonschroef met een vaste ring en een conus onder de kop, die de voet van een stelschoor centreert.', 'Concrete screw with a fixed washer and a cone under the head, that centres the foot of a push-pull prop.'],
    [page('MULTI-MONTI-plus SSK 16 x 90', 'multi-monti-plus-ssk-richtstuetzenanker_4019787572866_57286', CONCRETE)], cast(() => 30, () => 15.5, (r) => r.l - 15, { hc: 13, dc: 23 }), [screw('hex', 'hexagon', under), turned('conus', [['k - 0.1', 0], ['k + hc', 0], ['k + hc', 'ds / 2 + 0.4'], ['k - 0.1', 'dc / 2']])],
    [NOTE.under, say('De maten van de conus zijn een voorbeeld.', 'The sizes of the cone are an example.'), ...ANCHOR], { words: [...bolted, 'schoor', 'stelschoor', 'prefab wand'], extra: [D0, mm('hc', 'h_c', 'Hoogte van de conus', 'Height of the cone'), mm('dc', 'd_c', 'Grootste diameter van de conus', 'Largest diameter of the cone')] }),
];
/** Thread in concrete, metric size and metric length of the anchors with a stud. */
const V = { '7.5x80': [55, 8, 20], '7.5x100': [55, 8, 40], '10x90': [65, 10, 20], '10x110': [65, 10, 40], '10x130': [65, 10, 60], '12x110': [75, 12, 30], '12x120': [90, 12, 25], '12x140': [90, 12, 45], '16x150': [100, 16, 40], '20x220': [140, 20, 70] };
ANCHORS.push(
  line('mms-v-draadeindanker', 'V', `${MMS} V`, ['anker met draadeind', 'anchor with threaded end'], ['Betonschroef zonder kop met een metrische draad die uit het beton steekt; daarop komt een moer.', 'Concrete screw without a head, with a metric thread that stands out of the concrete; it takes a nut.'],
    [page('MULTI-MONTI-plus V 10 x 110', 'multi-monti-plus-v-vorsteckanker_4019787486743_48674', CONNECT), page('MULTI-MONTI-plus V 20 x 220', 'multi-monti-plus-v-vorsteckanker_4019787486903_48690', CONNECT)],
    (r) => { const [ld, dm, lm] = V[`${r.d}x${r.l}`]; return { dk: round(r.d + 0.1), k: 0.5, ...anchor(r.d), ld, dm, lm, hs: r.l - ld - lm }; }, [body('l - lm - hs'), bolt('-lm'), hexagon('zeskant', '-lm - hs', 'hs', 'a')], [NOTE.concrete, NOTE.drill, say('Het zeskant aan het eind is even hoog getekend als er van de lengte overblijft.', 'The hexagon at the end is drawn as high as what is left of the length.')],
    { words: [...bolted, 'draadeind', 'doorsteekanker', 'keilbout'], extra: [...METRIC, D0, mm('hs', 'h_s', 'Hoogte van het zeskant', 'Height of the hexagon')], preview: '12x120-a2k' }),
  line('mms-st-stokanker', 'SA', `${MMS} ST`, ['stokanker', 'hanger bolt anchor'], ['Betonschroef met een zeskant kraag en daarboven een korte metrische draad, voor beugels en hangende leidingen.', 'Concrete screw with a hexagon collar and a short metric thread above it, for brackets and suspended pipes.'],
    [page('MULTI-MONTI-plus ST 7,5 x 60', 'multi-monti-plus-st-stockanker_4019787486583_48658', CONNECT), page('MULTI-MONTI-plus ST 7,5 x 160', 'multi-monti-plus-st-stockanker_4019787650533_65053', CONNECT), page('MULTI-MONTI-plus ST 10 x 85', 'multi-monti-plus-st-stockanker_4019787486668_48666', CONNECT)],
    (r) => { const [dm, lm, hs] = { 6: [6, 5, 8], 7.5: [8, 14, 3], 10: [10, 11, 4] }[r.d]; const ld = r.d === 6 ? 35 : r.d === 10 ? r.l - 22 : ({ 50: 30, 60: 37, 70: 47, 80: 57 })[r.l] ?? 67; return { dk: round(r.d + 0.1), k: 0.5, ...anchor(r.d), ld, dm, lm, hs }; },
    [body('l - lm - hs'), hexagon('kraag', '-hs', 'hs + 0.1', 'a'), bolt('-hs - lm')], [...ANCHOR, say('De hoogte van de kraag is een voorbeeld.', 'The height of the collar is an example.')], { words: [...bolted, 'stokschroef', 'leidingbeugel', 'beugelanker'], extra: [...METRIC, D0, mm('hs', 'h_s', 'Hoogte van de kraag', 'Height of the collar')], preview: '7-5x80-a2k' }),
  line('mms-i-binnendraadanker', 'I', `${MMS} I`, ['anker met binnendraad', 'anchor with internal thread'], ['Betonschroef met een zeskante bus als kop, waar een draadstang voor leidingen of plafonds in draait.', 'Concrete screw with a hexagon sleeve as its head, that takes a threaded rod for pipes or ceilings.'],
    [page('MULTI-MONTI-plus I 7,5 x 40', 'multi-monti-plus-i-innengewindeanker_4019787498333_49833', CONNECT), page('MULTI-MONTI-plus I 10 x 60', 'multi-monti-plus-i-innengewindeanker_4019787487009_48700', CONNECT)],
    (r) => { const [dm, d2, lm, dk] = { 6: [6, 6, 15, 11], 7.5: [8, 10, 23, 14.5], 10: [10, 10, 13, 19.5] }[r.d]; return { dk, k: 1.6, ...anchor(r.d), ld: r.l - (r.d === 10 ? 7 : 6), dm, d2, lm }; },
    [body('l'), collar('flens', '-k', 'k + 0.1', 'dk / 2'), turned('bus', [['-k - lm', '0.43 * d2'], ['-k - lm + 0.45 * lm', '0.43 * d2'], ['-k - lm + 0.45 * lm', '0.43 * dm'], ['-k', '0.43 * dm'], ['-k', 0], [0, 0], [0, '0.6 * a'], ['-k - lm', '0.6 * a']], { across: 'a' })],
    [...ANCHOR, say('De lengte telt vanaf de flens; de bus steekt daar bovenuit.', 'The length counts from the flange; the sleeve stands above it.'), say('In de bus van 7,5 mm passen M10 en, dieper, M8; de overgang halverwege is een voorbeeld.', 'The sleeve of 7.5 mm takes M10 and, deeper, M8; the change halfway is an example.')],
    { words: [...bolted, 'draadstang', 'plafondanker', 'inwendige draad'], extra: [...METRIC, mm('d2', 'd_2', 'Metrische draad aan de voorkant', 'Metric thread at the front'), D0], preview: '7-5x40-a2k' }),
  line('mms-r-ringanker', 'RI', `${MMS} R`, ['ringanker', 'ring anchor'], ['Betonschroef met een vaste ring als kop, om iets lichts aan op te hangen.', 'Concrete screw with a fixed ring as its head, to hang something light from.'],
    [page('MULTI-MONTI-plus R', 'multi-monti-plus-r-ringanker_4019787542807_54280', CONCRETE)], () => ({ dk: 14, k: 2.5, ...anchor(6), ld: 35, a: 1 }),
    [body('l'), bar('ring', Array.from({ length: 33 }, (_, i) => ((i % 32) * Math.PI) / 16).map((t) => [`${Math.cos(t).toFixed(5)} * (dk - k) / 2 - dk / 2 + 0.5`, `${Math.sin(t).toFixed(5)} * (dk - k) / 2`]), 'k', M)], [NOTE.under, ...ANCHOR, say('De dikte van de ring is een voorbeeld.', 'The thickness of the ring is an example.')], { words: [...bolted, 'schroefoog', 'plafondhaak'], extra: [D0] }),
  line('mms-therm', 'MT', `${MMS} Therm`, ['betonschroef voor isolatie', 'concrete screw for insulation'], ['Lange betonschroef met een tweede draad onder de kop, die een regel op afstand houdt voor gevelisolatie.', 'Long concrete screw with a second thread under the head, that holds a batten clear in front of wall insulation.'],
    [page('MULTI-MONTI-plus Therm 7,5 x 180', 'multi-monti-plus-therm_4019787640596_64059', CONCRETE), page('MULTI-MONTI-plus Therm 7,5 x 340', 'multi-monti-plus-therm_4019787640671_64067', CONCRETE)],
    cast(() => 12, () => 7, () => 78, { ld2: 60, p2: 4 }), [screw('cylinder', 'torx', BLUNT), second(15)], [NOTE.concrete, NOTE.drill, NOTE.second], { words: [...bolted, 'gevelisolatie', 'stelregel', 'isolatieschroef'], extra: [D0, LD2, P2], preview: '7-5x200-a2k' }),
  line('mms-timberconnect', 'TC', 'MULTI-MONTI TimberConnect', ['hout-betonverbinder', 'timber-concrete connector'], ['Schroef met een draad voor beton en onder de kop een draad voor hout, die een balk of CLT aan beton koppelt.', 'Screw with a thread for concrete and under its head a thread for timber, that ties a beam or CLT to concrete.'],
    [page('TimberConnect 7,5 x 100', 'multi-monti-timberconnect-holz-beton-verbinder_4019787483087_48308', CONCRETE), page('TimberConnect 10 x 130', 'multi-monti-timberconnect-holz-beton-verbinder_4019787483100_48310', CONCRETE), page('TimberConnect 12 x 160', 'multi-monti-timberconnect-holz-beton-verbinder_4019787483124_48312', CONCRETE)],
    (r) => { const [dk, k, ld, ld2] = { 7.5: [10, 6, 55, 36], 10: [16, 8, 65, 55], 12: [17.5, 9, 79, 70] }[r.d]; return { dk, k, ...anchor(r.d), ld, ld2, p2: round(0.5 * r.d) }; }, [screw('cylinder', 'torx', BLUNT), second(15)], [NOTE.shape, NOTE.concrete, NOTE.drill, NOTE.second], { words: ['CLT', 'hout-beton', 'onderregel', 'MMS-TC'], extra: [D0, LD2, P2] }),
);

export const FAMILIES = tidy([...WOOD, ...ANCHORS]);
// Screws that join structural timber have a place in the building; the others go wherever they are used.
const TIMBER = /^heco-(topix-(verzonken-deeldraad$|tellerkop|paal|verbinder|zeskant|cilinderkop|combiconnect|therm)|wt|wr|ws|wb|vb)/;
export const CODES = Object.fromEntries(FAMILIES.map(({ id }) => [id, TIMBER.test(id) ? '28.11.11' : null]));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-heco.mjs')) writeFamilies(FAMILIES);

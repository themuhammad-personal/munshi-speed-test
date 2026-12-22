'use strict';
/* মুনশি speed-test v5 worker: সব ভারী কাজ (dequantize, session, prefix,
   generation) এখানে চলে, যাতে মূল পেজের মেসেজ বাক্স কখনো আটকে না থাকে। */
const ORT_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const TOOLS = `TOOLS
add_expense amount cat wallet date qty unit paid :: title | note
add_income amount cat wallet date :: title | note
add_due dir amount cat due paid wallet date :: party | title | note
add_items mode wallet date total due :: party
  item name|qty|unit|price|basis|cat
pay_due tx amount wallet date
edit_tx tx amount date cat wallet due :: title | party | note
delete_tx tx
restore_tx tx
cancel_payment tx amount which
cancel_transfer amount from:W to:W which
transfer from:W to:W amount date :: note
budget_manage action month cat limit from
report kind month from to cat wallet tx limit :: party
search_tx kind cat wallet scope month :: query
shopping_add cat qty unit estimate priority :: title
shopping_manage action todo amount wallet paid date
wallet_manage action wallet type opening balance :: name
category_manage action cat kind :: name
due_manage action tx due
navigate page month kind cat wallet scope
open_form form kind dir tx wallet cat todo month
settings_manage theme digits lang action
backup_manage action
reset_app
clarify slot options :: question
chat kind expr :: reply
refuse reason :: reply
draft_response action`;
function stateBlock() {
  const d = new Date(), iso = d.toISOString().slice(0, 10);
  return `STATE today=${iso} page=/ lang=bn
CAT C1=কাঁচাবাজার C2=বাজার সদাই C3=যাতায়াত C4=বাসা ভাড়া C5=ওষুধ C6=বাইরে খাওয়া C7=পোশাক C8=দান সদকা C9=বেতন(income) C10=অন্যান্য
WALLET W1=নগদ টাকা(default) W2=বিকাশ W3=ব্যাংক হিসাব W4=মানিব্যাগ
TX T1=রিকশা ভাড়া 60 yesterday C3 T2=চাল 350 -2d C2 T3=ওষুধ 240 -3d C5
BUDGET month_total=30000
LAST_TX T1`;
}
const SENTENCES = [
  'আজ সকালে রিকশা ভাড়া ৭০ টাকা দিলাম',
  'gotokal bazar theke mach kinlam 450 taka diye',
  'বেতন পেলাম ২৫০০০ টাকা, ব্যাংকে ঢুকেছে',
  'বাজার করে আনলাম: চাল ৫ কেজি ৩৫০ টাকা, ডাল ১ কেজি ১৪০ টাকা, তেল ১ লিটার ১৯০ টাকা, পেঁয়াজ ২ কেজি ১২০ টাকা, ডিম ১ ডজন ১৫০ টাকা',
  'ajke haat theke anlam: alu 2 kg 90 taka, begun 1 kg 60 taka, morich 250 gram 40 taka, dhone pata 20 taka',
  'এই মাসে মোট কত খরচ হলো?',
  'গত মাসে কোন খাতে সবচেয়ে বেশি খরচ গেছে?',
  'সবশেষে লেখা ৫টা হিসাব দেখাও তো',
  'রহিমকে ২০০০ টাকা ধার দিলাম, আগামী মাসে ফেরত দেবে',
  'বিকাশে এখন কত টাকা আছে?',
  'ওষুধ কিনলাম আজ',
  'আজকের আবহাওয়া কেমন থাকবে?'
];
/* FAST_META: আগের cached INT4 ওজন থেকে দ্রুত graph-এর buffer সাজানোর মানচিত্র */
const FAST_META = {"totalBytes":231483904,"copies":[[0,2560,0],[2560,1024,2560],[3584,1024,3584],[4608,2560,4608],[7168,2560,7168],[9728,2560,9728],[12288,2560,12288],[14848,1024,14848],[15872,1024,15872],[16896,2560,16896],[19456,2560,19456],[22016,2560,22016],[24576,2560,24576],[27136,1024,27136],[28160,1024,28160],[29184,2560,29184],[31744,2560,31744],[34304,2560,34304],[36864,2560,36864],[39424,1024,39424],[40448,1024,40448],[41472,2560,41472],[44032,2560,44032],[46592,2560,46592],[49152,2560,49152],[51712,1024,51712],[52736,1024,52736],[53760,2560,53760],[56320,2560,56320],[58880,2560,58880],[61440,2560,61440],[64000,1024,64000],[65024,1024,65024],[66048,2560,66048],[68608,2560,68608],[71168,2560,71168],[73728,2560,73728],[76288,1024,76288],[77312,1024,77312],[78336,2560,78336],[80896,2560,80896],[83456,2560,83456],[86016,2560,86016],[88576,1024,88576],[89600,1024,89600],[90624,2560,90624],[93184,2560,93184],[95744,2560,95744],[98304,2560,98304],[100864,1024,100864],[101888,1024,101888],[102912,2560,102912],[105472,2560,105472],[108032,2560,108032],[110592,2560,110592],[113152,1024,113152],[114176,1024,114176],[115200,2560,115200],[117760,2560,117760],[120320,2560,120320],[122880,2560,122880],[125440,1024,125440],[126464,1024,126464],[127488,2560,127488],[130048,2560,130048],[132608,2560,132608],[135168,2560,135168],[137728,1024,137728],[138752,1024,138752],[139776,2560,139776],[142336,2560,142336],[144896,2560,144896],[147456,2560,147456],[150016,1024,150016],[151040,1024,151040],[152064,2560,152064],[154624,2560,154624],[157184,2560,157184],[159744,2560,159744],[162304,1024,162304],[163328,1024,163328],[164352,2560,164352],[166912,2560,166912],[169472,2560,169472],[172032,2560,172032],[174592,1024,174592],[175616,1024,175616],[176640,2560,176640],[179200,2560,179200],[181760,2560,181760],[184320,2560,184320],[186880,1024,186880],[187904,1024,187904],[188928,2560,188928],[191488,2560,191488],[194048,2560,194048],[196608,2560,196608],[199168,1024,199168],[200192,1024,200192],[201216,2560,201216],[203776,2560,203776],[206336,2560,206336],[208896,2560,208896],[211456,1024,211456],[212480,1024,212480],[213504,2560,213504],[216064,2560,216064],[218624,2560,218624],[221184,2560,221184],[57409024,30720000,223744]],"weights":[[223744,551424,592384,640,1024,30943744],[597504,679424,689664,640,256,32254464],[690944,772864,783104,640,256,32582144],[784384,1112064,1153024,1024,640,32909824],[1158144,1813504,1895424,640,2048,34220544],[1905664,2561024,2642944,640,2048,36841984],[2653184,3308544,3390464,2048,640,39463424],[3400704,3728384,3769344,640,1024,42084864],[3774464,3856384,3866624,640,256,43395584],[3867904,3949824,3960064,640,256,43723264],[3961344,4289024,4329984,1024,640,44050944],[4335104,4990464,5072384,640,2048,45361664],[5082624,5737984,5819904,640,2048,47983104],[5830144,6485504,6567424,2048,640,50604544],[6577664,6905344,6946304,640,1024,53225984],[6951424,7033344,7043584,640,256,54536704],[7044864,7126784,7137024,640,256,54864384],[7138304,7465984,7506944,1024,640,55192064],[7512064,8167424,8249344,640,2048,56502784],[8259584,8914944,8996864,640,2048,59124224],[9007104,9662464,9744384,2048,640,61745664],[9754624,10082304,10123264,640,1024,64367104],[10128384,10210304,10220544,640,256,65677824],[10221824,10303744,10313984,640,256,66005504],[10315264,10642944,10683904,1024,640,66333184],[10689024,11344384,11426304,640,2048,67643904],[11436544,12091904,12173824,640,2048,70265344],[12184064,12839424,12921344,2048,640,72886784],[12931584,13259264,13300224,640,1024,75508224],[13305344,13387264,13397504,640,256,76818944],[13398784,13480704,13490944,640,256,77146624],[13492224,13819904,13860864,1024,640,77474304],[13865984,14521344,14603264,640,2048,78785024],[14613504,15268864,15350784,640,2048,81406464],[15361024,16016384,16098304,2048,640,84027904],[16108544,16436224,16477184,640,1024,86649344],[16482304,16564224,16574464,640,256,87960064],[16575744,16657664,16667904,640,256,88287744],[16669184,16996864,17037824,1024,640,88615424],[17042944,17698304,17780224,640,2048,89926144],[17790464,18445824,18527744,640,2048,92547584],[18537984,19193344,19275264,2048,640,95169024],[19285504,19613184,19654144,640,1024,97790464],[19659264,19741184,19751424,640,256,99101184],[19752704,19834624,19844864,640,256,99428864],[19846144,20173824,20214784,1024,640,99756544],[20219904,20875264,20957184,640,2048,101067264],[20967424,21622784,21704704,640,2048,103688704],[21714944,22370304,22452224,2048,640,106310144],[22462464,22790144,22831104,640,1024,108931584],[22836224,22918144,22928384,640,256,110242304],[22929664,23011584,23021824,640,256,110569984],[23023104,23350784,23391744,1024,640,110897664],[23396864,24052224,24134144,640,2048,112208384],[24144384,24799744,24881664,640,2048,114829824],[24891904,25547264,25629184,2048,640,117451264],[25639424,25967104,26008064,640,1024,120072704],[26013184,26095104,26105344,640,256,121383424],[26106624,26188544,26198784,640,256,121711104],[26200064,26527744,26568704,1024,640,122038784],[26573824,27229184,27311104,640,2048,123349504],[27321344,27976704,28058624,640,2048,125970944],[28068864,28724224,28806144,2048,640,128592384],[28816384,29144064,29185024,640,1024,131213824],[29190144,29272064,29282304,640,256,132524544],[29283584,29365504,29375744,640,256,132852224],[29377024,29704704,29745664,1024,640,133179904],[29750784,30406144,30488064,640,2048,134490624],[30498304,31153664,31235584,640,2048,137112064],[31245824,31901184,31983104,2048,640,139733504],[31993344,32321024,32361984,640,1024,142354944],[32367104,32449024,32459264,640,256,143665664],[32460544,32542464,32552704,640,256,143993344],[32553984,32881664,32922624,1024,640,144321024],[32927744,33583104,33665024,640,2048,145631744],[33675264,34330624,34412544,640,2048,148253184],[34422784,35078144,35160064,2048,640,150874624],[35170304,35497984,35538944,640,1024,153496064],[35544064,35625984,35636224,640,256,154806784],[35637504,35719424,35729664,640,256,155134464],[35730944,36058624,36099584,1024,640,155462144],[36104704,36760064,36841984,640,2048,156772864],[36852224,37507584,37589504,640,2048,159394304],[37599744,38255104,38337024,2048,640,162015744],[38347264,38674944,38715904,640,1024,164637184],[38721024,38802944,38813184,640,256,165947904],[38814464,38896384,38906624,640,256,166275584],[38907904,39235584,39276544,1024,640,166603264],[39281664,39937024,40018944,640,2048,167913984],[40029184,40684544,40766464,640,2048,170535424],[40776704,41432064,41513984,2048,640,173156864],[41524224,41851904,41892864,640,1024,175778304],[41897984,41979904,41990144,640,256,177089024],[41991424,42073344,42083584,640,256,177416704],[42084864,42412544,42453504,1024,640,177744384],[42458624,43113984,43195904,640,2048,179055104],[43206144,43861504,43943424,640,2048,181676544],[43953664,44609024,44690944,2048,640,184297984],[44701184,45028864,45069824,640,1024,186919424],[45074944,45156864,45167104,640,256,188230144],[45168384,45250304,45260544,640,256,188557824],[45261824,45589504,45630464,1024,640,188885504],[45635584,46290944,46372864,640,2048,190196224],[46383104,47038464,47120384,640,2048,192817664],[47130624,47785984,47867904,2048,640,195439104],[47878144,48205824,48246784,640,1024,198060544],[48251904,48333824,48344064,640,256,199371264],[48345344,48427264,48437504,640,256,199698944],[48438784,48766464,48807424,1024,640,200026624],[48812544,49467904,49549824,640,2048,201337344],[49560064,50215424,50297344,640,2048,203958784],[50307584,50962944,51044864,2048,640,206580224],[51055104,51382784,51423744,640,1024,209201664],[51428864,51510784,51521024,640,256,210512384],[51522304,51604224,51614464,640,256,210840064],[51615744,51943424,51984384,1024,640,211167744],[51989504,52644864,52726784,640,2048,212478464],[52737024,53392384,53474304,640,2048,215099904],[53484544,54139904,54221824,2048,640,217721344],[54232064,54559744,54600704,640,1024,220342784],[54605824,54687744,54697984,640,256,221653504],[54699264,54781184,54791424,640,256,221981184],[54792704,55120384,55161344,1024,640,222308864],[55166464,55821824,55903744,640,2048,223619584],[55913984,56569344,56651264,640,2048,226241024],[56661504,57316864,57398784,2048,640,228862464]]};
const FAST_META2 = {"totalBytes": 231483904, "copies": [[0, 2560, 0], [2560, 1024, 2560], [3584, 1024, 3584], [4608, 2560, 4608], [7168, 2560, 7168], [9728, 2560, 9728], [12288, 2560, 12288], [14848, 1024, 14848], [15872, 1024, 15872], [16896, 2560, 16896], [19456, 2560, 19456], [22016, 2560, 22016], [24576, 2560, 24576], [27136, 1024, 27136], [28160, 1024, 28160], [29184, 2560, 29184], [31744, 2560, 31744], [34304, 2560, 34304], [36864, 2560, 36864], [39424, 1024, 39424], [40448, 1024, 40448], [41472, 2560, 41472], [44032, 2560, 44032], [46592, 2560, 46592], [49152, 2560, 49152], [51712, 1024, 51712], [52736, 1024, 52736], [53760, 2560, 53760], [56320, 2560, 56320], [58880, 2560, 58880], [61440, 2560, 61440], [64000, 1024, 64000], [65024, 1024, 65024], [66048, 2560, 66048], [68608, 2560, 68608], [71168, 2560, 71168], [73728, 2560, 73728], [76288, 1024, 76288], [77312, 1024, 77312], [78336, 2560, 78336], [80896, 2560, 80896], [83456, 2560, 83456], [86016, 2560, 86016], [88576, 1024, 88576], [89600, 1024, 89600], [90624, 2560, 90624], [93184, 2560, 93184], [95744, 2560, 95744], [98304, 2560, 98304], [100864, 1024, 100864], [101888, 1024, 101888], [102912, 2560, 102912], [105472, 2560, 105472], [108032, 2560, 108032], [110592, 2560, 110592], [113152, 1024, 113152], [114176, 1024, 114176], [115200, 2560, 115200], [117760, 2560, 117760], [120320, 2560, 120320], [122880, 2560, 122880], [125440, 1024, 125440], [126464, 1024, 126464], [127488, 2560, 127488], [130048, 2560, 130048], [132608, 2560, 132608], [135168, 2560, 135168], [137728, 1024, 137728], [138752, 1024, 138752], [139776, 2560, 139776], [142336, 2560, 142336], [144896, 2560, 144896], [147456, 2560, 147456], [150016, 1024, 150016], [151040, 1024, 151040], [152064, 2560, 152064], [154624, 2560, 154624], [157184, 2560, 157184], [159744, 2560, 159744], [162304, 1024, 162304], [163328, 1024, 163328], [164352, 2560, 164352], [166912, 2560, 166912], [169472, 2560, 169472], [172032, 2560, 172032], [174592, 1024, 174592], [175616, 1024, 175616], [176640, 2560, 176640], [179200, 2560, 179200], [181760, 2560, 181760], [184320, 2560, 184320], [186880, 1024, 186880], [187904, 1024, 187904], [188928, 2560, 188928], [191488, 2560, 191488], [194048, 2560, 194048], [196608, 2560, 196608], [199168, 1024, 199168], [200192, 1024, 200192], [201216, 2560, 201216], [203776, 2560, 203776], [206336, 2560, 206336], [208896, 2560, 208896], [211456, 1024, 211456], [212480, 1024, 212480], [213504, 2560, 213504], [216064, 2560, 216064], [218624, 2560, 218624], [221184, 2560, 221184], [57409024, 30720000, 223744]], "weights": [[223744, 551424, 592384, 640, 1024, 30943744, 1536, 0], [597504, 679424, 689664, 640, 256, 30943744, 1536, 1024], [690944, 772864, 783104, 640, 256, 30943744, 1536, 1280], [784384, 1112064, 1153024, 1024, 640, 32909824, 640, 0], [1158144, 1813504, 1895424, 640, 2048, 34220544, 4096, 0], [1905664, 2561024, 2642944, 640, 2048, 34220544, 4096, 2048], [2653184, 3308544, 3390464, 2048, 640, 39463424, 640, 0], [3400704, 3728384, 3769344, 640, 1024, 42084864, 1536, 0], [3774464, 3856384, 3866624, 640, 256, 42084864, 1536, 1024], [3867904, 3949824, 3960064, 640, 256, 42084864, 1536, 1280], [3961344, 4289024, 4329984, 1024, 640, 44050944, 640, 0], [4335104, 4990464, 5072384, 640, 2048, 45361664, 4096, 0], [5082624, 5737984, 5819904, 640, 2048, 45361664, 4096, 2048], [5830144, 6485504, 6567424, 2048, 640, 50604544, 640, 0], [6577664, 6905344, 6946304, 640, 1024, 53225984, 1536, 0], [6951424, 7033344, 7043584, 640, 256, 53225984, 1536, 1024], [7044864, 7126784, 7137024, 640, 256, 53225984, 1536, 1280], [7138304, 7465984, 7506944, 1024, 640, 55192064, 640, 0], [7512064, 8167424, 8249344, 640, 2048, 56502784, 4096, 0], [8259584, 8914944, 8996864, 640, 2048, 56502784, 4096, 2048], [9007104, 9662464, 9744384, 2048, 640, 61745664, 640, 0], [9754624, 10082304, 10123264, 640, 1024, 64367104, 1536, 0], [10128384, 10210304, 10220544, 640, 256, 64367104, 1536, 1024], [10221824, 10303744, 10313984, 640, 256, 64367104, 1536, 1280], [10315264, 10642944, 10683904, 1024, 640, 66333184, 640, 0], [10689024, 11344384, 11426304, 640, 2048, 67643904, 4096, 0], [11436544, 12091904, 12173824, 640, 2048, 67643904, 4096, 2048], [12184064, 12839424, 12921344, 2048, 640, 72886784, 640, 0], [12931584, 13259264, 13300224, 640, 1024, 75508224, 1536, 0], [13305344, 13387264, 13397504, 640, 256, 75508224, 1536, 1024], [13398784, 13480704, 13490944, 640, 256, 75508224, 1536, 1280], [13492224, 13819904, 13860864, 1024, 640, 77474304, 640, 0], [13865984, 14521344, 14603264, 640, 2048, 78785024, 4096, 0], [14613504, 15268864, 15350784, 640, 2048, 78785024, 4096, 2048], [15361024, 16016384, 16098304, 2048, 640, 84027904, 640, 0], [16108544, 16436224, 16477184, 640, 1024, 86649344, 1536, 0], [16482304, 16564224, 16574464, 640, 256, 86649344, 1536, 1024], [16575744, 16657664, 16667904, 640, 256, 86649344, 1536, 1280], [16669184, 16996864, 17037824, 1024, 640, 88615424, 640, 0], [17042944, 17698304, 17780224, 640, 2048, 89926144, 4096, 0], [17790464, 18445824, 18527744, 640, 2048, 89926144, 4096, 2048], [18537984, 19193344, 19275264, 2048, 640, 95169024, 640, 0], [19285504, 19613184, 19654144, 640, 1024, 97790464, 1536, 0], [19659264, 19741184, 19751424, 640, 256, 97790464, 1536, 1024], [19752704, 19834624, 19844864, 640, 256, 97790464, 1536, 1280], [19846144, 20173824, 20214784, 1024, 640, 99756544, 640, 0], [20219904, 20875264, 20957184, 640, 2048, 101067264, 4096, 0], [20967424, 21622784, 21704704, 640, 2048, 101067264, 4096, 2048], [21714944, 22370304, 22452224, 2048, 640, 106310144, 640, 0], [22462464, 22790144, 22831104, 640, 1024, 108931584, 1536, 0], [22836224, 22918144, 22928384, 640, 256, 108931584, 1536, 1024], [22929664, 23011584, 23021824, 640, 256, 108931584, 1536, 1280], [23023104, 23350784, 23391744, 1024, 640, 110897664, 640, 0], [23396864, 24052224, 24134144, 640, 2048, 112208384, 4096, 0], [24144384, 24799744, 24881664, 640, 2048, 112208384, 4096, 2048], [24891904, 25547264, 25629184, 2048, 640, 117451264, 640, 0], [25639424, 25967104, 26008064, 640, 1024, 120072704, 1536, 0], [26013184, 26095104, 26105344, 640, 256, 120072704, 1536, 1024], [26106624, 26188544, 26198784, 640, 256, 120072704, 1536, 1280], [26200064, 26527744, 26568704, 1024, 640, 122038784, 640, 0], [26573824, 27229184, 27311104, 640, 2048, 123349504, 4096, 0], [27321344, 27976704, 28058624, 640, 2048, 123349504, 4096, 2048], [28068864, 28724224, 28806144, 2048, 640, 128592384, 640, 0], [28816384, 29144064, 29185024, 640, 1024, 131213824, 1536, 0], [29190144, 29272064, 29282304, 640, 256, 131213824, 1536, 1024], [29283584, 29365504, 29375744, 640, 256, 131213824, 1536, 1280], [29377024, 29704704, 29745664, 1024, 640, 133179904, 640, 0], [29750784, 30406144, 30488064, 640, 2048, 134490624, 4096, 0], [30498304, 31153664, 31235584, 640, 2048, 134490624, 4096, 2048], [31245824, 31901184, 31983104, 2048, 640, 139733504, 640, 0], [31993344, 32321024, 32361984, 640, 1024, 142354944, 1536, 0], [32367104, 32449024, 32459264, 640, 256, 142354944, 1536, 1024], [32460544, 32542464, 32552704, 640, 256, 142354944, 1536, 1280], [32553984, 32881664, 32922624, 1024, 640, 144321024, 640, 0], [32927744, 33583104, 33665024, 640, 2048, 145631744, 4096, 0], [33675264, 34330624, 34412544, 640, 2048, 145631744, 4096, 2048], [34422784, 35078144, 35160064, 2048, 640, 150874624, 640, 0], [35170304, 35497984, 35538944, 640, 1024, 153496064, 1536, 0], [35544064, 35625984, 35636224, 640, 256, 153496064, 1536, 1024], [35637504, 35719424, 35729664, 640, 256, 153496064, 1536, 1280], [35730944, 36058624, 36099584, 1024, 640, 155462144, 640, 0], [36104704, 36760064, 36841984, 640, 2048, 156772864, 4096, 0], [36852224, 37507584, 37589504, 640, 2048, 156772864, 4096, 2048], [37599744, 38255104, 38337024, 2048, 640, 162015744, 640, 0], [38347264, 38674944, 38715904, 640, 1024, 164637184, 1536, 0], [38721024, 38802944, 38813184, 640, 256, 164637184, 1536, 1024], [38814464, 38896384, 38906624, 640, 256, 164637184, 1536, 1280], [38907904, 39235584, 39276544, 1024, 640, 166603264, 640, 0], [39281664, 39937024, 40018944, 640, 2048, 167913984, 4096, 0], [40029184, 40684544, 40766464, 640, 2048, 167913984, 4096, 2048], [40776704, 41432064, 41513984, 2048, 640, 173156864, 640, 0], [41524224, 41851904, 41892864, 640, 1024, 175778304, 1536, 0], [41897984, 41979904, 41990144, 640, 256, 175778304, 1536, 1024], [41991424, 42073344, 42083584, 640, 256, 175778304, 1536, 1280], [42084864, 42412544, 42453504, 1024, 640, 177744384, 640, 0], [42458624, 43113984, 43195904, 640, 2048, 179055104, 4096, 0], [43206144, 43861504, 43943424, 640, 2048, 179055104, 4096, 2048], [43953664, 44609024, 44690944, 2048, 640, 184297984, 640, 0], [44701184, 45028864, 45069824, 640, 1024, 186919424, 1536, 0], [45074944, 45156864, 45167104, 640, 256, 186919424, 1536, 1024], [45168384, 45250304, 45260544, 640, 256, 186919424, 1536, 1280], [45261824, 45589504, 45630464, 1024, 640, 188885504, 640, 0], [45635584, 46290944, 46372864, 640, 2048, 190196224, 4096, 0], [46383104, 47038464, 47120384, 640, 2048, 190196224, 4096, 2048], [47130624, 47785984, 47867904, 2048, 640, 195439104, 640, 0], [47878144, 48205824, 48246784, 640, 1024, 198060544, 1536, 0], [48251904, 48333824, 48344064, 640, 256, 198060544, 1536, 1024], [48345344, 48427264, 48437504, 640, 256, 198060544, 1536, 1280], [48438784, 48766464, 48807424, 1024, 640, 200026624, 640, 0], [48812544, 49467904, 49549824, 640, 2048, 201337344, 4096, 0], [49560064, 50215424, 50297344, 640, 2048, 201337344, 4096, 2048], [50307584, 50962944, 51044864, 2048, 640, 206580224, 640, 0], [51055104, 51382784, 51423744, 640, 1024, 209201664, 1536, 0], [51428864, 51510784, 51521024, 640, 256, 209201664, 1536, 1024], [51522304, 51604224, 51614464, 640, 256, 209201664, 1536, 1280], [51615744, 51943424, 51984384, 1024, 640, 211167744, 640, 0], [51989504, 52644864, 52726784, 640, 2048, 212478464, 4096, 0], [52737024, 53392384, 53474304, 640, 2048, 212478464, 4096, 2048], [53484544, 54139904, 54221824, 2048, 640, 217721344, 640, 0], [54232064, 54559744, 54600704, 640, 1024, 220342784, 1536, 0], [54605824, 54687744, 54697984, 640, 256, 220342784, 1536, 1024], [54699264, 54781184, 54791424, 640, 256, 220342784, 1536, 1280], [54792704, 55120384, 55161344, 1024, 640, 222308864, 640, 0], [55166464, 55821824, 55903744, 640, 2048, 223619584, 4096, 0], [55913984, 56569344, 56651264, 640, 2048, 223619584, 4096, 2048], [56661504, 57316864, 57398784, 2048, 640, 228862464, 640, 0]]};
const yieldUI = () => new Promise(r => setTimeout(r, 0));
function fmtS(ms) { return (ms / 1000).toFixed(1) + ' সেকেন্ড'; }
function median(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

const _f32 = new Float32Array(1), _u32 = new Uint32Array(_f32.buffer);
function f32tof16(v) {
  _f32[0] = v;
  const x = _u32[0], sign = (x >> 16) & 0x8000;
  let exp = ((x >> 23) & 0xff) - 112;
  let frac = x & 0x7fffff;
  if (exp >= 31) return sign | 0x7c00;
  if (exp <= 0) {
    if (exp < -10) return sign;
    frac |= 0x800000;
    const shift = 14 - exp;
    let half = frac >> shift;
    if ((frac >> (shift - 1)) & 1 && ((half & 1) || (frac & ((1 << (shift - 1)) - 1)))) half++;
    return sign | half;
  }
  let half = sign | (exp << 10) | (frac >> 13);
  if ((frac >> 12) & 1 && ((half & 1) || (frac & 0xfff))) half++;
  return half;
}

/* আগের cached INT4 ওজন থেকে দ্রুত graph-এর buffer বানাও (chunk ধরে,
   মাঝে মাঝে UI-কে ছেড়ে দিয়ে যাতে পেজ আটকে না থাকে)। */
async function buildFastBuffer(dataBuf, onProgress, meta) {
  meta = meta || FAST_META;
  const src = new Uint8Array(dataBuf);
  const out = new Uint8Array(meta.totalBytes);
  const out16 = new Uint16Array(out.buffer);
  for (const [s, len, d] of meta.copies) out.set(src.subarray(s, s + len), d);
  const W = meta.weights;
  for (let wi = 0; wi < W.length; wi++) {
    const [bOff, sOff, zOff, K, N, dstOff, stride, col] = W[wi];
    const st = stride || N, co = col || 0;
    const ng = K / 64;
    const scales = new Float32Array(dataBuf, sOff, N * ng);
    const dst16 = dstOff / 2;
    for (let n = 0; n < N; n++) {
      for (let g = 0; g < ng; g++) {
        const zpPacked = src[zOff + n * (ng / 2) + (g >> 1)];
        const zp = (g & 1) ? zpPacked >> 4 : zpPacked & 15;
        const scale = scales[n * ng + g];
        const bBase = bOff + (n * ng + g) * 32;
        const kBase = g * 64;
        for (let j = 0; j < 32; j++) {
          const byte = src[bBase + j], k = kBase + j * 2;
          out16[dst16 + k * st + co + n] = f32tof16(((byte & 15) - zp) * scale);
          out16[dst16 + (k + 1) * st + co + n] = f32tof16(((byte >> 4) - zp) * scale);
        }
      }
    }
    if (onProgress && wi % 4 === 3) { onProgress((wi + 1) / W.length); await yieldUI(); }
  }
  if (onProgress) onProgress(1);
  return out;
}

const SLIDING = i => (i % 6) !== 5;
function emptyPast() {
  const past = {};
  for (let i = 0; i < 18; i++) {
    past['past_key_' + i] = new ort.Tensor('float32', new Float32Array(0), [1, 1, 0, 256]);
    past['past_value_' + i] = new ort.Tensor('float32', new Float32Array(0), [1, 1, 0, 256]);
  }
  return past;
}
function cropPast(out) {
  /* copy ছাড়া reuse: present tensor সরাসরি পরের ধাপে যায়। Sliding layer
     511 ছাড়ালে একবারে 447-এ নামিয়ে আনি, যাতে প্রতি token-এ বড় copy
     না লাগে (window 447–511-এর মধ্যে থাকে)। */
  const nextPast = {};
  for (let i = 0; i < 18; i++) {
    for (const kind of ['key', 'value']) {
      let t = out['present_' + kind + '_' + i];
      if (SLIDING(i) && t.dims[2] > 511) {
        t = new ort.Tensor('float32', t.data.slice((t.dims[2] - 447) * 256), [1, 1, 447, 256]);
      }
      nextPast['past_' + kind + '_' + i] = t;
    }
  }
  return nextPast;
}

/* একবার তৈরি engine: session + prefix KV একবারই, সব বাক্যে reuse। */
class Engine {
  constructor(session, tokenizer, engineName) {
    this.session = session; this.tokenizer = tokenizer; this.engineName = engineName;
    this.prefixPast = null; this.prefixLen = 0;
  }
  async buildPrefix(cached) {
    if (this.prefixPast) return 0;
    if (cached) { this.prefixPast = cached.past; this.prefixLen = cached.prefixLen; return 0; }
    const t0 = performance.now();
    const ids = this.tokenizer.encode('<bos>' + TOOLS + '\n' + stateBlock() + '\nUSER ');
    const out = await this.session.run(Object.assign({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      position_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map((_, i) => BigInt(i))), [1, ids.length])
    }, emptyPast()));
    this.prefixPast = cropPast(out);
    this.prefixLen = ids.length;
    return performance.now() - t0;
  }
  async generate(userText, onProgress, shouldStop) {
    await this.buildPrefix();
    const ids = this.tokenizer.encode(userText + '\n');
    const past = this.prefixPast; /* copy নয় — ORT input বদলায় না */
    const t0 = performance.now();
    let out = await this.session.run(Object.assign({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      position_ids: new ort.Tensor('int64',
        BigInt64Array.from(ids.map((_, i) => BigInt(this.prefixLen + i))), [1, ids.length])
    }, past));
    const tPrefill = performance.now() - t0;
    const gen = [];
    let pos = this.prefixLen + ids.length;
    while (gen.length < 160) {
      const logits = out.logits.data;
      let best = 0;
      for (let i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i;
      if (best === 15 || best === 1) break;
      gen.push(best);
      if (onProgress) onProgress(gen.length, performance.now() - t0);
      if (shouldStop && shouldStop()) break;
      out = await this.session.run(Object.assign({
        input_ids: new ort.Tensor('int64', BigInt64Array.from([BigInt(best)]), [1, 1]),
        position_ids: new ort.Tensor('int64', BigInt64Array.from([BigInt(pos)]), [1, 1])
      }, cropPast(out)));
      pos++;
      if (gen.length % 4 === 0) await yieldUI();
    }
    return {text: this.tokenizer.decode(gen).trim(), outTokens: gen.length,
            prefillMs: tPrefill, totalMs: performance.now() - t0,
            stopped: !!(shouldStop && shouldStop())};
  }
}


/* ---------- prefix KV serialize (OPFS cache-এর জন্য) ---------- */
function serializeKV(past, prefixLen) {
  const names = Object.keys(past).sort();
  const header = {prefixLen, tensors: names.map(n => [n, past[n].dims])};
  const hb = new TextEncoder().encode(JSON.stringify(header));
  let total = 4 + hb.length;
  for (const n of names) total += past[n].data.byteLength;
  const buf = new ArrayBuffer(total);
  const u8 = new Uint8Array(buf);
  new DataView(buf).setUint32(0, hb.length);
  u8.set(hb, 4);
  let off = 4 + hb.length;
  for (const n of names) {
    const d = past[n].data;
    u8.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), off);
    off += d.byteLength;
  }
  return buf;
}
function deserializeKV(buf) {
  const hbLen = new DataView(buf).getUint32(0);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hbLen)));
  let off = 4 + hbLen;
  const past = {};
  for (const [name, dims] of header.tensors) {
    const n = dims.reduce((a, b) => a * b, 1);
    past[name] = new ort.Tensor('float32',
      new Float32Array(buf.slice(off, off + n * 4)), dims);
    off += n * 4;
  }
  if (off !== buf.byteLength) throw new Error('KV cache আকার মিলছে না');
  return {past, prefixLen: header.prefixLen};
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {buildFastBuffer, Engine, FAST_META, FAST_META2, TOOLS,
                    stateBlock, SENTENCES, f32tof16, serializeKV, deserializeKV};
}

/* ---------- worker runtime (browser-এই চলবে) ---------- */
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  let BASE = null, engine = null, loadPromise = null, stopFlag = false;
  const post = m => self.postMessage(m);
  const log = s => post({type: 'log', text: s});
  const phase = (text, pct) => post({type: 'phase', text, pct: pct == null ? null : pct});

  async function fetchCached(url, label) {
    const cache = await caches.open('munshi-gptq-v1');
    const hit = await cache.match(url);
    if (hit) { log(label + ': ফোনে জমা আছে, ডাউনলোড লাগল না'); return await hit.arrayBuffer(); }
    phase(label + ' ডাউনলোড হচ্ছে');
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(url + ' HTTP ' + resp.status);
    const total = +resp.headers.get('Content-Length') || 0;
    const reader = resp.body.getReader();
    const chunks = []; let got = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      phase(label + ' ডাউনলোড হচ্ছে — ' + (got / 1048576).toFixed(1) +
            (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' MB',
            total ? Math.round(got / total * 100) : null);
    }
    const buf = await new Blob(chunks).arrayBuffer();
    try { await cache.put(url, new Response(buf.slice(0))); } catch (e) {}
    log(label + ': ডাউনলোড শেষ (' + (buf.byteLength / 1048576).toFixed(1) + ' MB)');
    return buf;
  }

  /* OPFS cache: সাজানো ওজন (221 MB) + prefix KV (~16 MB)।
     জায়গা না থাকলে/ভুল হলে cache ছাড়াই চলবে, আটকাবে না। */
  async function opfsRead(name, expectBytes) {
    try {
      const root = await navigator.storage.getDirectory();
      const fh = await root.getFileHandle(name);
      const file = await fh.getFile();
      if (expectBytes && file.size !== expectBytes) return null;
      if (!file.size) return null;
      return await file.arrayBuffer();
    } catch (e) { return null; }
  }
  async function opfsWrite(name, buf) {
    try {
      const root = await navigator.storage.getDirectory();
      const fh = await root.getFileHandle(name, {create: true});
      const w = await fh.createWritable();
      await w.write(buf);
      await w.close();
      return true;
    } catch (e) {
      log('দ্রুত-শুরু cache জমা হলো না (' + (e && e.name ? e.name : e) +
          ') — পরের বার চালু হতে একটু বেশি সময় লাগতে পারে।');
      return false;
    }
  }

  let engineTokenizer = null;
  async function probe(sess) {
    const ids = engineTokenizer.encode('<bos>USER ');
    const out = await sess.run(Object.assign({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      position_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map((_, i) => BigInt(i))), [1, ids.length])
    }, emptyPast()));
    if (!out.logits || !isFinite(out.logits.data[0])) throw new Error('probe output ঠিক নেই');
  }

  async function loadOnce(msg) {
    if (engine) return engine;
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      const t0 = performance.now();
      phase('ইঞ্জিনের কোড পড়ছি');
      importScripts(new URL('tokenizer.js', BASE).href);
      try {
        importScripts(ORT_CDN + 'ort.wasm.min.js');
      } catch (e) {
        /* cross-origin importScripts আটকালে fetch করে চালাও */
        const code = await (await fetch(ORT_CDN + 'ort.wasm.min.js')).text();
        (0, eval)(code);
      }
      if (typeof ort === 'undefined') throw new Error('ইঞ্জিনের কোড চালু হলো না');
      ort.env.wasm.wasmPaths = {
        mjs: new URL('ort-wasm-simd-threaded.mjs', BASE).href,
        wasm: new URL('ort-wasm-simd-threaded.wasm', BASE).href
      };
      let nThreads = msg.isolated ? Math.min(4, msg.hw || 1) : 1;
      phase('ক্যাশ থেকে পড়ছি');
      const tokBuf = await fetchCached(new URL('tokenizer.json', BASE).href, 'Tokenizer');
      engineTokenizer = new MunshiTokenizer(JSON.parse(new TextDecoder().decode(tokBuf)));
      const today = new Date().toISOString().slice(0, 10);
      let sess = null, engineName = null, graphLabel = null, warmNote = '';
      for (const [graphName, meta, label] of [
          ['model-fast2.onnx', FAST_META2, 'fast2'],
          ['model-fast.onnx', FAST_META, 'fast']]) {
        if (sess) break;
        try {
          const fastGraph = await fetchCached(new URL(graphName, BASE).href,
                                              'দ্রুত graph (ছোট)');
          const bufName = 'munshi-fastbuf-v5-' + label + '.bin';
          let fastBuf = await opfsRead(bufName, meta.totalBytes);
          if (fastBuf) {
            warmNote = 'সাজানো ওজন cache থেকে এলো';
            log('সাজানো ওজন: cache থেকে পড়লাম, আবার সাজাতে হলো না');
          } else {
            const dataBuf = await fetchCached(new URL('model.onnx.data', BASE).href,
                                              'মডেলের ওজন');
            phase('ওজন দ্রুত আকারে সাজাচ্ছি', 0);
            fastBuf = await buildFastBuffer(dataBuf, f => {
              phase('ওজন দ্রুত আকারে সাজাচ্ছি — ' + Math.round(f * 100) + '%',
                    Math.round(f * 100));
            }, meta);
            /* পরের বারের জন্য জমা রাখো (ব্যর্থ হলে ক্ষতি নেই) */
            opfsWrite(bufName, fastBuf.slice(0)).then(ok => {
              if (ok) log('সাজানো ওজন জমা রাখলাম — পরের বার চালু দ্রুত হবে');
            });
          }
          for (let attempt = 0; attempt < 2 && !sess; attempt++) {
            try {
              ort.env.wasm.numThreads = nThreads;
              phase('মডেল চালু হচ্ছে (দ্রুত WASM, ' +
                    (nThreads > 1 ? nThreads + ' core' : '১ core') + ')');
              sess = await ort.InferenceSession.create(new Uint8Array(fastGraph), {
                executionProviders: ['wasm'],
                externalData: [{path: 'model-fast.onnx.data',
                                data: new Uint8Array(fastBuf)}],
                /* 'all' দিলে session তৈরি desktop-এ 7.8s, 'basic'-এ 1.2s,
                   উত্তর হুবহু এক — তাই basic */
                graphOptimizationLevel: 'basic'
              });
              await probe(sess);
            } catch (e) {
              sess = null;
              if (nThreads > 1) {
                log(nThreads + ' core-এ চালু হলো না (' +
                    (e && e.message ? e.message : e) + ') — ১ core-এ চেষ্টা করছি');
                nThreads = 1;
              } else throw e;
            }
          }
          fastBuf = null;
          graphLabel = label;
          engineName = 'দ্রুত WASM (CPU, ' +
            (nThreads > 1 ? nThreads + ' core' : '১ core') + ')';
        } catch (e) {
          log(label + ' graph দিয়ে চালু হলো না (' +
              (e && e.message ? e.message : e) + ')');
          sess = null;
        }
      }
      if (!sess) {
        log('দ্রুত পথে চালু হলো না — ধীর কিন্তু নিশ্চিত পথে যাচ্ছি। ' +
            'আবার ডাউনলোড লাগবে না, তবে প্রতি বাক্যে বেশি সময় লাগতে পারে।');
        const graph = await fetchCached(new URL('model.onnx', BASE).href, 'মডেল (graph)');
        const dataBuf = await fetchCached(new URL('model.onnx.data', BASE).href, 'মডেলের ওজন');
        ort.env.wasm.numThreads = nThreads;
        phase('মডেল চালু হচ্ছে (ধীর WASM)');
        sess = await ort.InferenceSession.create(new Uint8Array(graph), {
          executionProviders: ['wasm'],
          externalData: [{path: 'model.onnx.data', data: new Uint8Array(dataBuf)}],
          graphOptimizationLevel: 'basic'
        });
        await probe(sess);
        graphLabel = 'slow';
        engineName = 'ধীর WASM (CPU, fallback)';
      }
      engine = new Engine(sess, engineTokenizer, engineName);
      /* prefix KV: একই দিনে cache থেকে এলে স্থির অংশ আবার পড়তে হয় না */
      const kvName = 'munshi-prefix-v5-' + graphLabel + '-' + today + '.bin';
      let cachedKV = null;
      const kvBuf = await opfsRead(kvName, 0);
      if (kvBuf) {
        try { cachedKV = deserializeKV(kvBuf); }
        catch (e) { log('জমা স্থির অংশ পড়া গেল না, নতুন করে পড়ছি'); }
      }
      phase(cachedKV ? 'জমা স্থির অংশ বসাচ্ছি' : 'স্থির অংশ একবার পড়ছি');
      const prefixMs = await engine.buildPrefix(cachedKV);
      if (cachedKV) log('স্থির অংশ: cache থেকে এলো, আবার পড়তে হলো না');
      else {
        log('স্থির অংশ পড়া: ' + fmtS(prefixMs) + ' (প্রতি বাক্যে আর লাগবে না)');
        opfsWrite(kvName, serializeKV(engine.prefixPast, engine.prefixLen))
          .then(ok => { if (ok) log('স্থির অংশ জমা রাখলাম — আজ আবার ঢুকলে দ্রুত চালু হবে'); });
      }
      log('ইঞ্জিন: ' + engineName + (warmNote ? ' · ' + warmNote : ''));
      log('মোট চালু হতে: ' + fmtS(performance.now() - t0));
      post({type: 'ready', engineName, startupMs: performance.now() - t0});
      return engine;
    })();
    try { return await loadPromise; }
    catch (e) { loadPromise = null; throw e; }
  }

  self.onmessage = async ev => {
    const msg = ev.data || {};
    if (msg.type === 'stop') { stopFlag = true; return; }
    if (msg.type === 'init') {
      BASE = msg.base;
      try { await loadOnce(msg); }
      catch (e) { post({type: 'load-error', message: String(e && e.message ? e.message : e)}); }
      return;
    }
    if (msg.type === 'generate' || msg.type === 'test') {
      stopFlag = false;
      try {
        const eng = await loadOnce(msg);
        const list = msg.type === 'test' ? SENTENCES : [msg.text];
        const totals = [];
        for (let i = 0; i < list.length; i++) {
          if (stopFlag) break;
          const r = await eng.generate(list[i], (n, ms) => {
            post({type: 'progress', id: msg.id, index: i, tokens: n, ms});
          }, () => stopFlag);
          totals.push(r.totalMs);
          post({type: 'result', id: msg.id, index: i, sentence: list[i],
                text: r.text, outTokens: r.outTokens, prefillMs: r.prefillMs,
                totalMs: r.totalMs, stopped: r.stopped, engineName: eng.engineName});
        }
        post({type: 'done', id: msg.id, totals, stopped: stopFlag,
              engineName: eng.engineName});
      } catch (e) {
        post({type: 'error', id: msg.id,
              message: String(e && e.message ? e.message : e)});
      }
    }
  };
}
